import { db, schema } from '#api/db/db';
import { reviewedPaperSettingPubsub } from '#api/pubsub';
import { hearsOfReviewedPapers, reviewedPaperChoiceOf } from '#lib/helpers/reviewedPapers';

/**
 * How changes on the papers somebody reviewed reach them (`reviewedPaperSetting`), one choice per
 * person for every conference. Telling them is `#api/handlers/notification/reviewedPaperNotices.ts`'s.
 */

/**
 * The user's choice (the defaults without one) and whether it reaches them anywhere now: they are on
 * the team of a conference that is not over with a role reviewing papers.
 */
export async function reviewedPaperSettingOf(userId: string) {
	const [stored, memberships] = await Promise.all([
		db.query.reviewedPaperSetting.findFirst({
			where: { userId },
			columns: { email: true, slack: true, digest: true, webhookId: true }
		}),
		db.query.teamMember.findMany({
			where: { userId, conference: { state: { ne: 'POST' } } },
			columns: { role: true }
		})
	]);
	return {
		userId,
		...reviewedPaperChoiceOf(stored),
		applies: memberships.some((member) => hearsOfReviewedPapers(member.role))
	};
}

/** Changes the user's choice; what is left out stays, `webhookId: null` removes the webhook. */
export async function updateReviewedPaperSetting({
	userId,
	change
}: {
	userId: string;
	change: { email?: boolean; slack?: boolean; digest?: boolean; webhookId?: string | null };
}) {
	const table = schema.reviewedPaperSetting;
	await db
		.insert(table)
		.values({ userId, ...change })
		.onConflictDoUpdate({ target: table.userId, set: { ...change, updatedAt: new Date() } });
	reviewedPaperSettingPubsub.updated();
}
