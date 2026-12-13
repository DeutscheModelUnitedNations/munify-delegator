import {
	mayFollowAgendaItems,
	webhookUsable,
	type PaperChannel,
	type WebhookState
} from '#lib/helpers/agendaItemSubscriptions';

/**
 * Changes on the papers somebody reviewed (`reviewedPaperSetting`): who hears of them, on which
 * channels, and what counts as a change. Shared by the settings page, the API, the notices
 * (`#api/handlers/notification/reviewedPaperNotices.ts`) and the summary.
 *
 * A change is a new version of a paper they sent a review on (handed in by the authors or saved by
 * the team) or another reviewer's review of it, after their own first review, never their own
 * doing. One switch per person, the same in every conference, on by default.
 */

/** How changes reach somebody without a stored choice: right away by mail and in the summary. */
export const REVIEWED_PAPER_DEFAULTS = {
	email: true,
	slack: false,
	digest: true,
	webhookId: null
} as const;

/** A person's choice for the papers they reviewed. */
export interface ReviewedPaperChoice {
	email: boolean;
	slack: boolean;
	digest: boolean;
	webhookId: string | null;
}

/** The stored choice, or the defaults without one. */
export const reviewedPaperChoiceOf = (stored: ReviewedPaperChoice | undefined | null) =>
	stored ?? REVIEWED_PAPER_DEFAULTS;

/**
 * Whether a team role hears of changes on papers its holder reviewed: the roles reviewing papers
 * (`reviewPapers`), the same as following agenda items.
 */
export const hearsOfReviewedPapers = (role: string) => mayFollowAgendaItems(role);

/** The channels changes on reviewed papers reach a member on right now. */
export function reviewedPaperChannels({
	choice,
	role,
	slackAvailable,
	webhook,
	aiAllowed,
	now
}: {
	choice: ReviewedPaperChoice;
	role: string;
	slackAvailable: boolean;
	webhook: WebhookState | undefined;
	aiAllowed: boolean;
	now: Date;
}): PaperChannel[] {
	if (!hearsOfReviewedPapers(role)) return [];
	const channels: PaperChannel[] = [];
	if (choice.email) channels.push('EMAIL');
	if (choice.slack && slackAvailable) channels.push('SLACK');
	if (choice.webhookId && webhookUsable({ webhook, aiAllowed, now })) channels.push('WEBHOOK');
	return channels;
}

/** Paper statuses of a version the authors hand in. */
const HANDED_IN: readonly string[] = ['SUBMITTED', 'REVISED'];

/**
 * Whether a version counts as a change: handed in by the authors (submitted or revised), or any
 * version the team saved. A version the authors only saved keeps the paper's status and is no news.
 */
export const isNewsworthyVersion = (version: { status: string; editedByTeam: boolean }) =>
	version.editedByTeam || HANDED_IN.includes(version.status);

/** The anchor of "Papers you reviewed" in the paper hub's team view. */
export const REVIEWED_BY_ME_ANCHOR = 'reviewed-by-me';

/** Where "Papers you reviewed" opens: the paper hub's team view, scrolled to the section. */
export const reviewedPapersPath = (conferenceId: string) =>
	`/dashboard/${conferenceId}/paperhub?view=team#${REVIEWED_BY_ME_ANCHOR}`;
