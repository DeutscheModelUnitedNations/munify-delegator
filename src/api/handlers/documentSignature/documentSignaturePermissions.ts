import { abilityBuilder } from '#api/rumble';
import { callerFacts, liveRule, liveWhere } from '#api/services/authHelper/callerFacts';
import {
	assertTeamPermission,
	hasTeamPermission,
	hop,
	idIn,
	isTeamMemberOfConference,
	ownParticipantIds,
	PARTICIPANT_CARE_ROLES,
	systemAdmin,
	type RuleArgs
} from '#api/services/authHelper/rules';
import { callerAsThemselves, callerUserId } from '#api/services/authHelper/utils';
import { db } from '#api/db/db';
import type { ApiContext } from '#api/rumble';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';

/** Rows of the caller's own participant rows. */
export function ownRows(args: RuleArgs) {
	const ids = ownParticipantIds(args);
	return ids ? { participantId: idIn(ids) } : undefined;
}

/** Rows of the participants the caller supervises (in the conference they supervise them in). */
function supervisedRows({ ctx, facts }: RuleArgs) {
	if (!callerUserId(ctx)) return undefined;
	return { participantId: idIn(facts.supervised.map((person) => person.participantId)) };
}

/**
 * Participant care's rows (project management, participant care). Never an AI assistant: answers,
 * signatures and guardian names are personal data it gets only as statuses.
 */
export function caredForRows(args: RuleArgs) {
	if (args.ctx.mcp) return undefined;
	return hop(
		isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES }),
		(participant) => ({ participant })
	);
}

/** What a supervisor reads of a signature: that it exists and for which version, nothing it says. */
const SIGNATURE_STATUS_ONLY = {
	answers: false,
	signerName: false,
	signatureFileId: false,
	ip: false,
	userAgent: false,
	detailsSnapshot: false,
	pdfFileId: false,
	recordedById: false,
	invalidatedById: false
} as const;

/**
 * A person's documents (`docs/plans/digital-documents.md`): signatures, saved answers, guardian
 * sheets and the team's reviews. The person reads their own, participant care everything of its
 * conferences, supervisors the status of their students' (no answers, no names). Every write goes
 * through the services, never through these abilities.
 */
export function registerDocumentSignatureAbilities() {
	for (const table of [
		abilityBuilder.documentSignature,
		abilityBuilder.documentProgress,
		abilityBuilder.guardianSheet,
		abilityBuilder.participantDocumentReview
	]) {
		table.allow('read').when(systemAdmin);
		table.allow('read').when(liveWhere(caredForRows));
	}

	abilityBuilder.documentSignature.allow('read').when(liveWhere(ownRows));
	abilityBuilder.documentSignature.allow('read').when(
		liveRule((args) => {
			const where = supervisedRows(args);
			return where ? { where, columns: SIGNATURE_STATUS_ONLY } : undefined;
		})
	);
	abilityBuilder.documentProgress.allow('read').when(liveWhere(ownRows));
	abilityBuilder.guardianSheet.allow('read').when(liveWhere(ownRows));
	abilityBuilder.guardianSheet.allow('read').when(
		liveRule((args) => {
			const where = supervisedRows(args);
			return where ? { where, columns: { guardianNames: false } } : undefined;
		})
	);

	// What hangs off a signature or a sheet is read with it.
	for (const [table, via] of [
		[abilityBuilder.documentSignatureScan, 'signature'],
		[abilityBuilder.documentSignatureChange, 'signature'],
		[abilityBuilder.guardianSheetSignature, 'sheet'],
		[abilityBuilder.guardianSheetReading, 'sheet']
	] as const) {
		table.allow('read').when(systemAdmin);
		table
			.allow('read')
			.when(liveWhere((args) => hop(caredForRows(args), (row) => ({ [via]: row }))));
	}
	abilityBuilder.documentSignatureChange
		.allow('read')
		.when(liveWhere((args) => hop(ownRows(args), (signature) => ({ signature }))));
	abilityBuilder.guardianSheetReading
		.allow('read')
		.when(liveWhere((args) => hop(ownRows(args), (sheet) => ({ sheet }))));
}

/** The caller's own part in a conference (NOT_FOUND without one). Reading only: impersonating works. */
export async function assertOwnParticipant({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	const userId = ctx.mustBeLoggedIn().sub;
	const own = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId, userId },
		columns: { id: true }
	});
	if (!own) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	return own.id;
}

/**
 * Refuses unless the caller signs for themselves: never an AI assistant, never while
 * impersonating (FORBIDDEN), and only with a part in the document's conference (NOT_FOUND).
 * Answers the caller's participant row there.
 */
export async function assertCanSignDocument({
	ctx,
	documentId
}: {
	ctx: ApiContext;
	documentId: string;
}) {
	ctx.mustBeLoggedIn();
	const userId = callerAsThemselves(ctx);
	if (!userId || ctx.mcp) throw apiError({ code: 'FORBIDDEN', message: m.documentSignOnlyOwn() });
	const document = await db.query.conferenceDocument.findFirst({
		where: { id: documentId },
		columns: { conferenceId: true }
	});
	if (!document) throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	return assertOwnParticipant({ ctx, conferenceId: document.conferenceId });
}

/**
 * Refuses unless the caller acts on their own documents in the conference: never an AI assistant,
 * never while impersonating (FORBIDDEN). Answers the caller's participant row there.
 */
export async function assertCanActOnOwnDocuments({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	ctx.mustBeLoggedIn();
	if (!callerAsThemselves(ctx) || ctx.mcp)
		throw apiError({ code: 'FORBIDDEN', message: m.documentSignOnlyOwn() });
	return assertOwnParticipant({ ctx, conferenceId });
}

/** Participant care of the sheet's conference settles its readings; never an AI assistant. */
export async function assertCanSetGuardianReading({
	ctx,
	sheetId
}: {
	ctx: ApiContext;
	sheetId: string;
}) {
	const userId = ctx.mustBeLoggedIn().sub;
	const sheet = await db.query.guardianSheet.findFirst({
		where: { id: sheetId },
		columns: { id: true },
		with: { participant: { columns: { conferenceId: true } } }
	});
	if (!sheet || ctx.mcp)
		throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	await assertTeamPermission({
		ctx,
		conferenceId: sheet.participant.conferenceId,
		permission: 'manageParticipants'
	});
	return userId;
}

/**
 * Who downloads a guardian sheet of `conferenceId`: the person it is for (`OWN`) and their
 * supervisors (`SUPERVISOR`, who print it for them), whose first download fixes the person's
 * answers; participant care of the conference and whoever impersonates (`TEAM`, fixing nothing).
 * Never an AI assistant (NOT_FOUND otherwise).
 */
export async function assertCanDownloadGuardianSheet({
	ctx,
	conferenceId,
	sheetId
}: {
	ctx: ApiContext;
	conferenceId: string;
	sheetId: string;
}): Promise<'OWN' | 'SUPERVISOR' | 'TEAM'> {
	const userId = ctx.mustBeLoggedIn().sub;
	const sheet = await db.query.guardianSheet.findFirst({
		where: { id: sheetId },
		columns: { participantId: true },
		with: { participant: { columns: { conferenceId: true, userId: true } } }
	});
	if (!sheet || ctx.mcp || sheet.participant.conferenceId !== conferenceId)
		throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	const themselves = !!callerAsThemselves(ctx);
	if (sheet.participant.userId === userId) return themselves ? 'OWN' : 'TEAM';
	if (await hasTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' }))
		return 'TEAM';
	const facts = await callerFacts(ctx);
	if (facts.supervised.some((person) => person.participantId === sheet.participantId))
		return themselves ? 'SUPERVISOR' : 'TEAM';
	throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
}

/**
 * Whose document statuses the caller reads in a conference: everybody's for the team (`undefined`),
 * otherwise their own and those of the people they supervise there.
 */
export async function readableStatusParticipants({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}): Promise<string[] | undefined> {
	ctx.mustBeLoggedIn();
	if (await hasTeamPermission({ ctx, conferenceId, permission: 'useTeamTools' })) return undefined;
	const facts = await callerFacts(ctx);
	const own = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId, userId: ctx.mustBeLoggedIn().sub },
		columns: { id: true }
	});
	return [
		...(own ? [own.id] : []),
		...facts.supervised
			.filter((person) => person.conferenceId === conferenceId)
			.map((person) => person.participantId)
	];
}

/** Participant care of the person's conference acts on their documents; never an AI assistant. */
export async function assertCanManageDocumentsOf({
	ctx,
	participantId
}: {
	ctx: ApiContext;
	participantId: string;
}) {
	const userId = ctx.mustBeLoggedIn().sub;
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { id: participantId },
		columns: { conferenceId: true }
	});
	if (!participant || ctx.mcp)
		throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	await assertTeamPermission({
		ctx,
		conferenceId: participant.conferenceId,
		permission: 'manageParticipants'
	});
	return userId;
}

/** As `assertCanManageDocumentsOf`, for the person a signature belongs to. */
export async function assertCanManageSignature({
	ctx,
	signatureId
}: {
	ctx: ApiContext;
	signatureId: string;
}) {
	const signature = await db.query.documentSignature.findFirst({
		where: { id: signatureId },
		columns: { participantId: true }
	});
	if (!signature) throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	return assertCanManageDocumentsOf({ ctx, participantId: signature.participantId });
}
