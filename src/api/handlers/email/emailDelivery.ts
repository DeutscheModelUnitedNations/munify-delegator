import { sql } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import { assertFirstEntryExists } from '@m1212e/rumble';
import { mailTransport, type EmailAttachment } from './mailTransport';
import { localeOfUser, runWithLocale } from '#api/services/requestLocale';
import { getLocale, toLocale, type Locale } from '#lib/paraglide/runtime';
import { renderEmail, NotificationEmail } from './templates/index';
import { emailLogPubsub } from '#api/pubsub';
import { whereRows } from '#api/db/whereRows';
import {
	emailFooterParagraphs,
	fillEmailText,
	resolveEmailText,
	type EmailPlaceholderValues
} from './emailText';
import type { DueEmail, EmailKind, EmailSnapshot, SnapshotUser } from './dueEmails';
import { emailContent, recipientName, type ConferenceEmailText } from './emailContent';
import type { EmailBundle } from './emailBundles';

/**
 * How every mail goes out, whether the sweep sends it or the team does by hand: in the recipient's
 * language and the conference's own words, with its log row written first and settled after.
 */

/** What the conference wrote itself: its texts, every kind and language, and its footers. */
export interface ConferenceWording {
	texts: readonly ConferenceEmailText[];
	footers: readonly { locale: string; text: string }[];
}

export async function loadWording(conferenceId: string): Promise<ConferenceWording> {
	const [texts, footers] = await Promise.all([
		db.query.conferenceEmailText.findMany({
			where: { conferenceId },
			columns: { kind: true, locale: true, subject: true, heading: true, body: true }
		}),
		db.query.conferenceEmailFooter.findMany({
			where: { conferenceId },
			columns: { locale: true, text: true }
		})
	]);
	return { texts, footers };
}

/** The conference's own text of `kind` and its footer, in `locale`. */
export function wordingIn({
	wording,
	kind,
	locale
}: {
	wording: ConferenceWording;
	kind: EmailKind;
	locale: Locale;
}) {
	return {
		own: wording.texts.find((text) => text.kind === kind && toLocale(text.locale) === locale),
		footer: wording.footers.find((footer) => toLocale(footer.locale) === locale)?.text
	};
}

export interface RenderedEmail {
	subject: string;
	html: string;
	text: string;
	replyTo?: string;
	/** Files sent along (the signed documents' PDFs). */
	attachments?: EmailAttachment[];
}

/**
 * Renders one automatic mail in the recipient's language, in the conference's own words. A `bundle`
 * (`email` first) is rendered as one mail naming everything in it.
 */
export function renderAutomaticEmail({
	email,
	bundle,
	conference,
	origin,
	wording
}: {
	email: DueEmail;
	bundle?: EmailBundle;
	conference: EmailSnapshot['conference'];
	origin: string;
	wording: ConferenceWording;
}): Promise<RenderedEmail> {
	return runWithLocale({
		locale: localeOfUser(email.recipient.locale),
		fn: async () => {
			const content = emailContent({ email, bundle, conference, origin, texts: wording.texts });
			const { footer } = wordingIn({ wording, kind: email.kind, locale: getLocale() });
			const { html, text } = await renderEmail({
				component: NotificationEmail,
				props: {
					heading: content.heading,
					recipientName: recipientName(email.recipient),
					paragraphs: content.paragraphs,
					items: content.items,
					closing: content.closing,
					blocks: content.blocks,
					button: content.button,
					conferenceTitle: conference.title,
					conferenceFooter: emailFooterParagraphs({ footer, conferenceTitle: conference.title })
				}
			});
			return { subject: content.subject, html, text, replyTo: content.replyTo };
		}
	});
}

/**
 * The text of a mail sent where something happens, filled in for `recipient` in the conference's
 * own words and their language. Call it in that language: `values` are asked for in the locale it
 * runs in.
 */
export function fillNoticeText({
	kind,
	recipient,
	conferenceTitle,
	wording,
	values = () => ({})
}: {
	kind: EmailKind;
	recipient: SnapshotUser;
	conferenceTitle: string;
	wording: ConferenceWording;
	values?: () => EmailPlaceholderValues;
}) {
	const locale = localeOfUser(recipient.locale);
	const { own } = wordingIn({ wording, kind, locale });
	return fillEmailText({
		text: resolveEmailText({ kind, locale, override: own }),
		values: { name: recipientName(recipient), conference: conferenceTitle, ...values() }
	});
}

/**
 * Renders a mail sent where something happens (a found badge, a submitted paper) in the
 * recipient's language and the conference's own words. `values`, `items` (the list) and `button` are
 * asked for in that language.
 */
export function renderNoticeEmail({
	kind,
	recipient,
	conferenceTitle,
	wording,
	values = () => ({}),
	items,
	button
}: {
	kind: EmailKind;
	recipient: SnapshotUser;
	conferenceTitle: string;
	wording: ConferenceWording;
	values?: () => EmailPlaceholderValues;
	items?: () => string[];
	button?: () => { label: string; url: string };
}): Promise<RenderedEmail> {
	const locale = localeOfUser(recipient.locale);
	return runWithLocale({
		locale,
		fn: async () => {
			const { footer } = wordingIn({ wording, kind, locale });
			const filled = fillNoticeText({ kind, recipient, conferenceTitle, wording, values });
			const { html, text } = await renderEmail({
				component: NotificationEmail,
				props: {
					heading: filled.heading,
					recipientName: recipientName(recipient),
					paragraphs: filled.paragraphs,
					items: items?.(),
					closing: filled.closing,
					button: button?.(),
					conferenceTitle,
					conferenceFooter: emailFooterParagraphs({ footer, conferenceTitle })
				}
			});
			return { subject: filled.subject, html, text };
		}
	});
}

/** What a mail in the app's own words says, asked for in the recipient's language. */
export interface FixedEmailContent {
	subject: string;
	heading: string;
	paragraphs: string[];
	items?: string[];
	/** Paragraphs after the list; `[label](url)` is drawn as a link. */
	closing?: string[];
	button?: { label: string; url: string };
}

/**
 * Renders a mail whose text the conference does not change (several submitted papers at once,
 * the team's summary) in the recipient's language, under `conferenceTitle` and with the
 * conference's footer when `wording` is given.
 */
export function renderFixedEmail({
	recipient,
	conferenceTitle,
	wording,
	content
}: {
	recipient: SnapshotUser;
	conferenceTitle: string;
	wording?: ConferenceWording;
	content: () => FixedEmailContent;
}): Promise<RenderedEmail> {
	return runWithLocale({
		locale: localeOfUser(recipient.locale),
		fn: async () => {
			const { subject, heading, paragraphs, items, closing, button } = content();
			const footer = wording?.footers.find((one) => toLocale(one.locale) === getLocale())?.text;
			const { html, text } = await renderEmail({
				component: NotificationEmail,
				props: {
					heading,
					recipientName: recipientName(recipient),
					paragraphs,
					items,
					closing,
					button,
					conferenceTitle,
					conferenceFooter: wording ? emailFooterParagraphs({ footer, conferenceTitle }) : undefined
				}
			});
			return { subject, html, text };
		}
	});
}

/** Why the mail service did not send a mail; `undefined` when it did. */
export function sendingError(result: { success: boolean; error?: string }) {
	return result.success ? undefined : (result.error ?? 'unknown error');
}

/** What the log says about something thrown while rendering or sending. */
export function errorText(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

/** Records how sending went: sent, or failed with why. */
async function settle({ logIds, error }: { logIds: string[]; error: string | undefined }) {
	await db
		.update(schema.emailLog)
		.set(
			error === undefined
				? { status: 'SENT', sentAt: new Date(), error: null }
				: { status: 'FAILED', error }
		)
		.where(whereRows({ table: schema.emailLog, filter: { id: { in: logIds } } }));
	return error;
}

/**
 * Records that a claimed mail does not go out because it reached its recipient on Slack, as they
 * chose (`TEAM_MAILS`): skipped, never sent again.
 */
export async function settleOnSlack(logIds: string[]) {
	await db
		.update(schema.emailLog)
		.set({ status: 'SKIPPED', error: null })
		.where(whereRows({ table: schema.emailLog, filter: { id: { in: logIds } } }));
}

/**
 * Renders and sends one mail whose log rows are written (several for a bundle), and settles them.
 * Whatever goes wrong is written there, never thrown: answers why it failed, `undefined` when it
 * went out.
 */
export async function deliver({
	logIds,
	to,
	render
}: {
	logIds: string[];
	to: string;
	render: () => Promise<RenderedEmail>;
}) {
	try {
		const { subject, html, text, replyTo, attachments } = await render();
		const result = await mailTransport.sendEmail({ to, subject, html, text, replyTo, attachments });
		return await settle({ logIds, error: sendingError(result) });
	} catch (error) {
		return settle({ logIds, error: errorText(error) });
	}
}

type ByHandMail = {
	conferenceId: string;
	kind: EmailKind;
	/** None for a team invitation, which goes to an address. */
	userId: string | null;
	subjectKey: string;
	to: string;
	/** None for a mail the app sends where something happens (a paper submitted). */
	sentById: string | null;
	render: () => Promise<RenderedEmail>;
};

/** The log row a mail sent by hand starts as, while it is being sent. */
const byHandRow = ({ conferenceId, kind, userId, subjectKey, to, sentById }: ByHandMail) => ({
	conferenceId,
	kind,
	userId,
	subjectKey,
	trigger: 'MANUAL' as const,
	sentById,
	status: 'SENDING' as const,
	attempts: 1,
	email: to
});

/** Sends the mail of a log row just written, and announces the row. */
async function deliverLogged({ id, mail }: { id: string; mail: ByHandMail }) {
	emailLogPubsub.created();
	const error = await deliver({ logIds: [id], to: mail.to, render: mail.render });
	emailLogPubsub.updated(id);
	return error;
}

/**
 * Sends one mail the team sends by hand, as a log row of its own: it is sent however often it was
 * before. Answers why it failed, `undefined` when it went out.
 */
export async function sendByHand(mail: ByHandMail) {
	const row = await db
		.insert(schema.emailLog)
		.values(byHandRow(mail))
		.returning({ id: schema.emailLog.id })
		.then(assertFirstEntryExists);
	return deliverLogged({ id: row.id, mail });
}

/**
 * Sends a mail the app sends where something happens, unless one of the same kind and subject went
 * (or is going) to the person already; a failed one is sent again. Decided under a lock on the
 * subject, so two triggers at the same moment send it once. Answers why it failed, `undefined`
 * when it went out or was sent before.
 */
export async function sendOnceByHand(mail: ByHandMail) {
	const { conferenceId, kind, userId, subjectKey } = mail;
	const row = await db.transaction(async (tx) => {
		await tx.execute(
			sql`select pg_advisory_xact_lock(hashtextextended(${`mail:${conferenceId}:${kind}:${userId}:${subjectKey}`}, 0))`
		);
		const sent = await tx.query.emailLog.findFirst({
			where: {
				conferenceId,
				kind,
				userId: userId ?? { isNull: true },
				subjectKey,
				status: { ne: 'FAILED' }
			},
			columns: { id: true }
		});
		if (sent) return undefined;
		const [inserted] = await tx
			.insert(schema.emailLog)
			.values(byHandRow(mail))
			.returning({ id: schema.emailLog.id });
		return inserted;
	});
	if (!row) return undefined;
	return deliverLogged({ id: row.id, mail });
}
