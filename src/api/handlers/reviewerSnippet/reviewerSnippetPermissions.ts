import { db } from '#api/db/db';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	isSystemAdmin,
	NOTHING,
	PAPER_ROLES,
	systemAdmin,
	teamConference,
	teamConferenceIds,
	type RuleArgs
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { apiError } from '#api/services/errors';
import {
	callerUserId,
	assertAllowed,
	actingUserId,
	actingUserIdIfAny
} from '#api/services/authHelper/utils';
import { m } from '#lib/paraglide/messages';

/**
 * The abilities of reviewer snippets, a reviewer's own text blocks. Creating one is for the paper
 * team (`assertCanCreateReviewerSnippet`).
 */
export function registerReviewerSnippetAbilities() {
	abilityBuilder.reviewerSnippet.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Everybody reads, updates and deletes their own snippets, and nobody else's.
	abilityBuilder.reviewerSnippet.allow(['read', 'update', 'delete']).when((ctx) => {
		const id = callerUserId(ctx);
		return id ? { where: { userId: id } } : undefined;
	});

	// An AI assistant reads and changes its person's snippets that they let it read, and only
	// while it works in a conference where they review papers. Never deletes one.
	abilityBuilder.reviewerSnippet.allow(['read', 'update']).when(liveWhere(assistantSnippets));
}

/**
 * For an AI assistant (`ctx.mcp`): its person's snippets they let AI assistants read
 * (`aiReadable`), while the conference of the tool call is one where they review papers
 * (`teamConferenceIds` confines it to that one). The session's user, not `callerUserId`, which an
 * assistant's request leaves empty. Undefined for everybody else.
 */
export function assistantSnippets({ ctx, facts }: RuleArgs) {
	const userId = actingUserIdIfAny(ctx);
	if (!ctx.mcp || !userId) return undefined;
	const reviewsHere = teamConferenceIds({ ctx, facts, roles: PAPER_ROLES });
	if (reviewsHere === undefined) return undefined;
	if (reviewsHere !== 'all' && reviewsHere.length === 0) return NOTHING;
	return { userId, aiReadable: true };
}

/** Refuses (NOT_FOUND) unless the snippet exists and is the caller's own (the update ability). */
export async function assertCanUpdateReviewerSnippet({ ctx, id }: { ctx: ApiContext; id: string }) {
	await assertAllowed({
		ctx,
		table: 'reviewerSnippet',
		action: 'update',
		id,
		options: { message: m.snippetNotFound }
	});
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `reviewPapers` (reviewer, project management,
 * participant care, team coordinator, content lead) in some conference, or is a system admin:
 * snippets are text blocks for paper reviews. Returns the caller's user id, the snippet's owner.
 */
export async function assertCanCreateReviewerSnippet(ctx: ApiContext) {
	const callerId = actingUserId(ctx);
	if (isSystemAdmin(ctx)) return { callerId };
	const reviewsSomewhere = await db.query.conference.findFirst({
		where: await teamConference({ ctx, permission: 'reviewPapers' }),
		columns: { id: true }
	});
	if (!reviewsSomewhere) {
		throw apiError({ code: 'FORBIDDEN', message: m.snippetsOnlyForReviewers() });
	}
	return { callerId };
}
