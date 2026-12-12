import { and, eq } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import { notificationWebhookPubsub } from '#api/pubsub';
import { apiError, isUniqueViolationOn } from '#api/services/errors';
import { createSecretBox } from '#api/services/secretBox';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { MAIL_USER } from '#api/handlers/email/announcementEmails';
import { errorText, renderFixedEmail, sendingError } from '#api/handlers/email/emailDelivery';
import { mailTransport } from '#api/handlers/email/mailTransport';
import { callWebhook, type WebhookAnswer } from './webhookCall';
import {
	answerChangeOf,
	switchedOf,
	testResultOf,
	type WebhookOutcome,
	type AnyWebhookPayload,
	type WebhookTestResult
} from './webhookRules';
import { webhookChangeIssue, type WebhookKind } from '#lib/schemata/notificationWebhook';

/**
 * The webhooks somebody saved (`notificationWebhook`): keeping them, testing them, and what an
 * answer does to them. Who may touch which is `notificationWebhookPermissions.ts`'s; the papers
 * they are called about are `#api/handlers/notification/paperNotices.ts`'s.
 */

const tokenBox = createSecretBox('munify-webhook-token-1');

/** A webhook as its owner sees it: never with its token. */
export interface WebhookInfo {
	id: string;
	name: string;
	kind: WebhookKind;
	url: string;
	disabledAt: Date | null;
	disabledReason: string | null;
	retryAfter: Date | null;
	lastFiredAt: Date | null;
	lastStatus: number | null;
}

const INFO_COLUMNS = {
	id: true,
	name: true,
	kind: true,
	url: true,
	disabledAt: true,
	disabledReason: true,
	retryAfter: true,
	lastFiredAt: true,
	lastStatus: true
} as const;

/** The user's webhooks, by name. */
export async function webhooksOf(userId: string): Promise<WebhookInfo[]> {
	return db.query.notificationWebhook.findMany({
		where: { userId },
		columns: INFO_COLUMNS,
		orderBy: { name: 'asc' }
	});
}

/** One webhook by id, with its owner; undefined when there is none. */
export async function webhookById(id: string) {
	return db.query.notificationWebhook.findFirst({
		where: { id },
		columns: { ...INFO_COLUMNS, userId: true, tokenCiphertext: true }
	});
}

export type StoredWebhook = NonNullable<Awaited<ReturnType<typeof webhookById>>>;

/** Some webhooks by id, with their owners and tokens, for calling them. */
export async function webhooksByIds(ids: readonly string[]): Promise<Map<string, StoredWebhook>> {
	if (ids.length === 0) return new Map();
	const rows = await db.query.notificationWebhook.findMany({
		where: { id: { in: [...new Set(ids)] } },
		columns: { ...INFO_COLUMNS, userId: true, tokenCiphertext: true }
	});
	return new Map(rows.map((row) => [row.id, row]));
}

/** Runs a write, answering CONFLICT when it would give a second webhook of the owner a name. */
async function withUniqueName<T>(write: () => Promise<T>): Promise<T> {
	try {
		return await write();
	} catch (error) {
		if (isUniqueViolationOn({ error, column: 'name' })) {
			throw apiError({ code: 'CONFLICT', message: m.webhookNameTaken() });
		}
		throw error;
	}
}

/** The column a new token goes into; nothing when the token stays. */
const sealedToken = async (token: string | undefined) =>
	token === undefined ? {} : { tokenCiphertext: await tokenBox.seal(token) };

/** Saves a webhook (its input checked by `webhookInputSchema`); CONFLICT for a name already taken. */
export async function createWebhook({
	userId,
	name,
	kind,
	url,
	token
}: {
	userId: string;
	name: string;
	kind: WebhookKind;
	url: string;
	token: string;
}) {
	const tokenCiphertext = await tokenBox.seal(token);
	const [row] = await withUniqueName(() =>
		db
			.insert(schema.notificationWebhook)
			.values({ userId, name, kind, url, tokenCiphertext })
			.returning({ id: schema.notificationWebhook.id })
	);
	if (!row) throw new Error('createWebhook: the insert returned no row');
	notificationWebhookPubsub.created();
	return row.id;
}

/**
 * Changes a webhook; what is left out stays. A new URL or token has to fit its kind
 * (INVALID_INPUT). `enabled: true` switches it back on after it was switched off, and forgets a
 * wait the target asked for.
 */
export async function updateWebhook({
	webhook,
	name,
	url,
	token,
	enabled
}: {
	webhook: StoredWebhook;
	name?: string;
	url?: string;
	token?: string;
	enabled?: boolean;
}) {
	const issue = webhookChangeIssue({ kind: webhook.kind, url, token });
	if (issue) throw apiError({ code: 'INVALID_INPUT', message: issue });
	const set = {
		name,
		url,
		...(await sealedToken(token)),
		...switchedOf({ enabled, now: new Date() }),
		updatedAt: new Date()
	};
	await withUniqueName(() =>
		db
			.update(schema.notificationWebhook)
			.set(set)
			.where(eq(schema.notificationWebhook.id, webhook.id))
	);
	notificationWebhookPubsub.updated(webhook.id);
}

/** Removes a webhook; the agenda items that used it keep their other channels. */
export async function deleteWebhook(webhook: StoredWebhook) {
	await db.delete(schema.notificationWebhook).where(eq(schema.notificationWebhook.id, webhook.id));
	notificationWebhookPubsub.removed();
}

/** The mail telling the owner that their webhook was switched off, and why. */
async function mailDisabled({
	webhook,
	reason,
	conferenceTitle,
	origin
}: {
	webhook: StoredWebhook;
	reason: string;
	conferenceTitle: string;
	origin: string;
}) {
	try {
		const recipient = await db.query.user.findFirst({
			where: { id: webhook.userId },
			...MAIL_USER
		});
		if (!recipient) return;
		const { subject, html, text } = await renderFixedEmail({
			recipient,
			conferenceTitle,
			content: () => ({
				subject: m.webhookDisabledSubject({ name: webhook.name }),
				heading: m.webhookDisabledHeading({ name: webhook.name }),
				paragraphs: [m.webhookDisabledIntro({ name: webhook.name }), reason],
				items: [],
				button: { label: m.webhookDisabledButton(), url: `${origin}/my-account/notifications` }
			})
		});
		const error = sendingError(
			await mailTransport.sendEmail({ to: recipient.email, subject, html, text })
		);
		if (error) logger.warn('Telling about a switched off webhook failed', { error });
	} catch (error) {
		logger.warn('Telling about a switched off webhook failed', { error: errorText(error) });
	}
}

/**
 * What an answer does to the webhook: when it was last called and how it went; a 429 makes it
 * wait (`retryAfter`), a refused token or a target that is gone switches it off and tells its owner
 * by mail. An answer for an address or token changed since the call changes nothing. Answers the
 * outcome and, for a routine, the session it started.
 */
export async function recordWebhookAnswer({
	webhook,
	answer,
	now,
	conferenceTitle,
	origin
}: {
	webhook: StoredWebhook;
	answer: WebhookAnswer;
	now: Date;
	conferenceTitle: string;
	origin: string;
}): Promise<{ outcome: WebhookOutcome; sessionUrl: string | undefined }> {
	const { outcome, reason, sessionUrl, set } = answerChangeOf({ answer, now });
	const updated = await db
		.update(schema.notificationWebhook)
		.set(set)
		.where(
			and(
				eq(schema.notificationWebhook.id, webhook.id),
				// an address or token replaced meanwhile is not switched off for the old one's answer
				eq(schema.notificationWebhook.url, webhook.url),
				eq(schema.notificationWebhook.tokenCiphertext, webhook.tokenCiphertext)
			)
		)
		.returning({ id: schema.notificationWebhook.id });
	if (updated.length === 0) return { outcome, sessionUrl };
	notificationWebhookPubsub.updated(webhook.id);
	if (reason) {
		logger.warn('A webhook was switched off', { webhookId: webhook.id, status: answer.status });
		await mailDisabled({ webhook, reason, conferenceTitle, origin });
	}
	return { outcome, sessionUrl };
}

/** Calls the webhook about `payload` with its token. */
export async function fireWebhook({
	webhook,
	payload
}: {
	webhook: StoredWebhook;
	payload: AnyWebhookPayload;
}): Promise<WebhookAnswer> {
	let token: string;
	try {
		token = await tokenBox.open(webhook.tokenCiphertext);
	} catch {
		return { status: 0, body: 'The stored token cannot be read.', retryAfter: null };
	}
	return callWebhook({ kind: webhook.kind, url: webhook.url, token, payload });
}

/**
 * Calls the webhook with a test that names no papers, and answers how it went. It changes nothing
 * on the webhook but when it was last called: a test that fails does not switch it off.
 */
export async function testWebhook(webhook: StoredWebhook): Promise<WebhookTestResult> {
	const now = new Date();
	const answer = await fireWebhook({
		webhook,
		payload: {
			conferenceId: 'test',
			conferenceTitle: 'test',
			agendaItemId: 'test',
			agendaItemTitle: 'test',
			committeeAbbreviation: 'test',
			papers: [],
			test: true
		}
	});
	await db
		.update(schema.notificationWebhook)
		.set({ lastFiredAt: now, lastStatus: answer.status, updatedAt: now })
		.where(eq(schema.notificationWebhook.id, webhook.id));
	notificationWebhookPubsub.updated(webhook.id);
	return testResultOf(answer);
}
