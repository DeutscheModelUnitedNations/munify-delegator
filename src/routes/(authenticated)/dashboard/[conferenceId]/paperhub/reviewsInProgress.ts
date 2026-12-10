import formatNames from '#lib/helpers/formatNames';
import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';

/**
 * Other reviewers' drafts of a paper (`reviewDraftsInProgress`), as the paper hub shows them: who
 * is working on a review and since when. The API answers times to the full hour only, and never
 * whether a draft was written by its reviewer or an AI assistant; nothing here may tell either.
 */

export interface DraftInProgress {
	reviewerGivenName: string;
	reviewerFamilyName: string;
	startedAt: Date | string;
	lastChangedAt: Date | string;
}

const HOUR = 60 * 60 * 1000;

/** How long ago a time (cut to the hour) was: within the last hour, in hours, then in days. */
export function hoursAgo({ time, now }: { time: Date | string; now: Date }) {
	const hours = Math.floor((now.getTime() - new Date(time).getTime()) / HOUR);
	if (hours < 1) return m.reviewDraftWithinTheLastHour();
	const format = new Intl.RelativeTimeFormat(getLocale(), { numeric: 'always' });
	return hours < 24 ? format.format(-hours, 'hour') : format.format(-Math.floor(hours / 24), 'day');
}

/** One line per draft: who is working on a review, since when and when they last changed it. */
export function inProgressLines({
	drafts,
	now
}: {
	drafts: readonly DraftInProgress[];
	now: Date;
}) {
	return drafts.map((draft) =>
		m.reviewDraftInProgressLine({
			name: formatNames({
				givenName: draft.reviewerGivenName,
				familyName: draft.reviewerFamilyName
			}),
			started: hoursAgo({ time: draft.startedAt, now }),
			changed: hoursAgo({ time: draft.lastChangedAt, now })
		})
	);
}

/** The drafts per paper, for the paper tables. */
export function draftsByPaper<D extends { paperId: string }>(drafts: readonly D[]) {
	return Map.groupBy(drafts, (draft) => draft.paperId);
}

/**
 * Whether the review editor first asks before the reviewer starts writing: somebody else is
 * working on the paper and the reviewer has no draft of their own yet (with one, they already
 * chose to) and has not chosen to write one anyway.
 */
export function asksBeforeWriting({
	othersWorking,
	hasOwnDraft,
	startedAnyway
}: {
	othersWorking: number;
	hasOwnDraft: boolean;
	startedAnyway: boolean;
}) {
	return othersWorking > 0 && !hasOwnDraft && !startedAnyway;
}

/**
 * Whether a review of the paper was sent after the reviewer began their draft. Sending one's own
 * review deletes one's draft, so while the draft is there such a review is somebody else's.
 */
export function overtakenByReview({
	draftStartedAt,
	reviewTimes
}: {
	draftStartedAt: Date | string | undefined;
	reviewTimes: readonly (Date | string)[];
}) {
	if (draftStartedAt === undefined) return false;
	const started = new Date(draftStartedAt).getTime();
	return reviewTimes.some((time) => new Date(time).getTime() > started);
}
