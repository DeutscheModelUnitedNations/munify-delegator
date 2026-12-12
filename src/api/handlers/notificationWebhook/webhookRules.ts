import { z } from 'zod';
import type { WebhookKind } from '#lib/schemata/notificationWebhook';

/**
 * What a webhook is and how it is called, the pure part: the
 * request it makes (what it takes is `#lib/schemata/notificationWebhook`), and what an answer means. `webhookCall.ts` sends it.
 */

/** The longest `text` a routine takes. */
export const ROUTINE_TEXT_LIMIT = 65_536;

export interface WebhookPaper {
	paperId: string;
	versionId: string;
	version: number;
	url: string;
}

/** What a webhook is told: an agenda item's papers waiting for a review. Never personal data. */
export interface WebhookPayload {
	conferenceId: string;
	conferenceTitle: string;
	agendaItemId: string;
	agendaItemTitle: string;
	committeeAbbreviation: string;
	papers: readonly WebhookPaper[];
	/** Set for the test from the settings page. */
	test?: boolean;
}

/** A change on a paper the webhook's owner reviewed: a new version, or another reviewer's review. */
export interface WebhookPaperChange {
	paperId: string;
	kind: 'VERSION' | 'REVIEW';
	/** The version handed in or saved, or the one reviewed. */
	versionId: string;
	version: number;
	/** `VERSION`: saved by the team rather than handed in by the authors. */
	byTeam: boolean;
	/** `REVIEW`: the status the review gave. Never who reviewed. */
	statusAfter: string | null;
	url: string;
}

/**
 * What a webhook is told about the papers its owner reviewed: what changed and the links. Never
 * personal data: no author, no reviewer's or editor's name.
 */
export interface ReviewedPapersPayload {
	event: 'reviewedPapersChanged';
	conferenceId: string;
	conferenceTitle: string;
	changes: readonly WebhookPaperChange[];
}

/** Whatever a webhook can be called about. */
export type AnyWebhookPayload = WebhookPayload | ReviewedPapersPayload;

/** One line of a routine's text naming a change on a reviewed paper. */
const changeLine = (change: WebhookPaperChange) =>
	change.kind === 'REVIEW'
		? `- ${change.url} (paperId: ${change.paperId}): another reviewer reviewed version ${change.version} (versionId: ${change.versionId}), status now ${change.statusAfter ?? 'unchanged'}`
		: `- ${change.url} (paperId: ${change.paperId}): version ${change.version} ${change.byTeam ? 'saved by the team' : 'handed in by the authors'} (versionId: ${change.versionId})`;

/** The routine's text about changes on reviewed papers. */
function reviewedRoutineLines(payload: ReviewedPapersPayload) {
	return [
		`MUNify DELEGATOR: ${payload.changes.length} change(s) on papers you reviewed in "${payload.conferenceTitle}".`,
		`conferenceId: ${payload.conferenceId}`,
		...payload.changes.map(changeLine)
	];
}

/**
 * The `text` a Claude Code routine gets: what waits and the links, one per line. The routine's own
 * prompt decides what to do with it (it arrives as `<routine-fire-payload>`).
 */
export function routineText(payload: AnyWebhookPayload) {
	if ('event' in payload) {
		const text = reviewedRoutineLines(payload).join('\n');
		return text.length > ROUTINE_TEXT_LIMIT ? text.slice(0, ROUTINE_TEXT_LIMIT) : text;
	}
	const lines = payload.test
		? [
				'MUNify DELEGATOR: test of this webhook, no papers. Do nothing but answer that the test arrived.'
			]
		: [
				`MUNify DELEGATOR: ${payload.papers.length} paper(s) waiting for a review on agenda item "${payload.agendaItemTitle}" (${payload.committeeAbbreviation}) of "${payload.conferenceTitle}".`,
				`conferenceId: ${payload.conferenceId}`,
				`agendaItemId: ${payload.agendaItemId}`,
				...payload.papers.map(
					(paper) =>
						`- ${paper.url} (paperId: ${paper.paperId}, version ${paper.version}, versionId: ${paper.versionId})`
				)
			];
	const text = lines.join('\n');
	return text.length > ROUTINE_TEXT_LIMIT ? text.slice(0, ROUTINE_TEXT_LIMIT) : text;
}

/** The HTTP request a webhook makes: a POST with the token as bearer. */
export function webhookRequest({
	kind,
	token,
	payload
}: {
	kind: WebhookKind;
	token: string;
	payload: AnyWebhookPayload;
}): { headers: Record<string, string>; body: string } {
	const headers: Record<string, string> = {
		authorization: `Bearer ${token}`,
		'content-type': 'application/json'
	};
	if (kind === 'CLAUDE_ROUTINE') {
		return {
			headers: {
				...headers,
				'anthropic-version': '2023-06-01',
				'anthropic-beta': 'experimental-cc-routine-2026-04-01'
			},
			body: JSON.stringify({ text: routineText(payload) })
		};
	}
	if ('event' in payload) {
		return {
			headers,
			body: JSON.stringify({
				source: 'munify-delegator',
				test: false,
				event: payload.event,
				conferenceId: payload.conferenceId,
				changes: payload.changes
			})
		};
	}
	return {
		headers,
		body: JSON.stringify({
			source: 'munify-delegator',
			test: payload.test ?? false,
			conferenceId: payload.conferenceId,
			agendaItemId: payload.agendaItemId,
			papers: payload.papers
		})
	};
}

/**
 * What an answer means: `SENT` (2xx), `WAIT` (429: try again after `Retry-After`), `DISABLE` (the
 * token or target is wrong for good: 400, 401, 403, 404, 410), `FAILED` (anything else, tried again
 * in a later run).
 */
export type WebhookOutcome = 'SENT' | 'WAIT' | 'DISABLE' | 'FAILED';

export function outcomeOf(status: number): WebhookOutcome {
	if (status >= 200 && status < 300) return 'SENT';
	if (status === 429) return 'WAIT';
	if ([400, 401, 403, 404, 410].includes(status)) return 'DISABLE';
	return 'FAILED';
}

const DEFAULT_WAIT_SECONDS = 60;
const MAX_WAIT_SECONDS = 6 * 3600;

/** Until when to wait after a 429: its `Retry-After` (seconds or a date), a minute without one. */
export function retryAfterOf({ header, now }: { header: string | null; now: Date }) {
	const value = header?.trim() ?? '';
	let wait = /^\d+$/.test(value) ? Number(value) : NaN;
	if (Number.isNaN(wait) && value) {
		const at = Date.parse(value);
		if (!Number.isNaN(at)) wait = Math.max(0, (at - now.getTime()) / 1000);
	}
	if (Number.isNaN(wait)) wait = DEFAULT_WAIT_SECONDS;
	return new Date(now.getTime() + Math.min(wait, MAX_WAIT_SECONDS) * 1000);
}

/** The session a routine started (an https link), from its answer; undefined for any other answer. */
export function sessionUrlOf(body: string) {
	try {
		const parsed: unknown = JSON.parse(body);
		const url = z
			.object({ claude_code_session_url: z.url({ protocol: /^https$/ }) })
			.safeParse(parsed);
		return url.success ? url.data.claude_code_session_url : undefined;
	} catch {
		return undefined;
	}
}

/** Why a webhook was switched off, as its owner reads it: the status and the answer, shortened. */
export function disabledReasonOf({ status, body }: { status: number; body: string }) {
	let message = body;
	try {
		const parsed = z
			.object({ error: z.object({ message: z.string() }) })
			.safeParse(JSON.parse(body));
		if (parsed.success) message = parsed.data.error.message;
	} catch {
		// not JSON: the answer as it is
	}
	const short = message.replace(/\s+/g, ' ').trim().slice(0, 200);
	return short ? `HTTP ${status}: ${short}` : `HTTP ${status}`;
}

/** An answer of a webhook (`webhookCall.ts`); status 0 when nobody answered. */
interface Answer {
	status: number;
	body: string;
	retryAfter: string | null;
}

/** What an answer means; nobody answering is a failure, tried again later. */
const answerOutcomeOf = (answer: Answer): WebhookOutcome =>
	answer.status === 0 ? 'FAILED' : outcomeOf(answer.status);

/**
 * What an answer does to the webhook: the columns to write (when it was called and how it went, a
 * wait after a 429, switched off with its reason when it is wrong for good), the outcome, why it
 * was switched off, and for a routine the session it started.
 */
export function answerChangeOf({ answer, now }: { answer: Answer; now: Date }) {
	const outcome = answerOutcomeOf(answer);
	const reason =
		outcome === 'DISABLE' ? disabledReasonOf({ status: answer.status, body: answer.body }) : null;
	return {
		outcome,
		reason,
		sessionUrl: outcome === 'SENT' ? sessionUrlOf(answer.body) : undefined,
		set: {
			lastFiredAt: now,
			lastStatus: answer.status,
			...(outcome === 'WAIT'
				? { retryAfter: retryAfterOf({ header: answer.retryAfter, now }) }
				: {}),
			...(reason ? { disabledAt: now, disabledReason: reason } : {}),
			updatedAt: now
		}
	};
}

/** How the test from the settings page went. */
export interface WebhookTestResult {
	status: number;
	outcome: WebhookOutcome;
	sessionUrl: string | null;
	/** What the target answered, shortened, unless it was taken. */
	message: string | null;
}

/** The test's answer as the settings page shows it. */
export function testResultOf(answer: Answer): WebhookTestResult {
	const outcome = answerOutcomeOf(answer);
	const sent = outcome === 'SENT';
	return {
		status: answer.status,
		outcome,
		sessionUrl: sent ? (sessionUrlOf(answer.body) ?? null) : null,
		message: sent ? null : disabledReasonOf({ status: answer.status, body: answer.body })
	};
}

/** How a paper call's log row (`webhookFire`) ends after an answer that was not a wait. */
export const fireLogOf = ({
	outcome,
	status,
	sessionUrl
}: {
	outcome: WebhookOutcome;
	status: number;
	sessionUrl: string | undefined;
}): { status: 'SENT' | 'FAILED'; httpStatus: number; sessionUrl: string | null } => ({
	status: outcome === 'SENT' ? 'SENT' : 'FAILED',
	httpStatus: status,
	sessionUrl: sessionUrl ?? null
});

/**
 * The columns switching a webhook on (forgetting why it was off and any wait) or off; none when
 * the change leaves it as it is.
 */
export function switchedOf({ enabled, now }: { enabled: boolean | undefined; now: Date }) {
	if (enabled === undefined) return {};
	return enabled
		? { disabledAt: null, disabledReason: null, retryAfter: null }
		: { disabledAt: now, disabledReason: null };
}

/** The arguments of `updateNotificationWebhook` as a change: left out what was not given, trimmed. */
export const webhookUpdateArgsOf = (args: {
	name?: string | null;
	url?: string | null;
	token?: string | null;
	enabled?: boolean | null;
}) => ({
	name: args.name ?? undefined,
	url: args.url?.trim(),
	token: args.token?.trim(),
	enabled: args.enabled ?? undefined
});
