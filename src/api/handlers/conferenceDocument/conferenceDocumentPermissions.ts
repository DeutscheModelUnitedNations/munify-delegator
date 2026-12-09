import { db } from '#api/db/db';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import { liveRule, liveWhere } from '#api/services/authHelper/callerFacts';
import {
	assertTeamPermission,
	CONFERENCE_CONTENT_ROLES,
	hop,
	isParticipantOfConference,
	isTeamMemberOfConference,
	systemAdmin
} from '#api/services/authHelper/rules';
import { assertFindFirstExists } from '@m1212e/rumble';

/** What only the editors read of a document: the draft. */
const DRAFT = { draftContent: false, draftUpdatedById: false } as const;

/**
 * A conference's application documents (`docs/plans/digital-documents.md`). The content roles
 * (`editConferenceContent`: project management, participant care, content lead) write the drafts
 * and publish; the whole team and the conference's participants read what is published.
 */
export function registerConferenceDocumentAbilities() {
	abilityBuilder.conferenceDocument.allow(['read', 'update', 'delete']).when(systemAdmin);
	abilityBuilder.conferenceDocument
		.allow(['read', 'update', 'delete'])
		.when(
			liveWhere((args) => isTeamMemberOfConference({ ...args, roles: CONFERENCE_CONTENT_ROLES }))
		);
	abilityBuilder.conferenceDocument.allow('read').when(
		liveRule((args) => {
			const team = isTeamMemberOfConference(args);
			return team ? { where: team, columns: DRAFT } : undefined;
		})
	);
	abilityBuilder.conferenceDocument.allow('read').when(
		liveRule((args) => {
			const participant = isParticipantOfConference(args);
			return participant ? { where: participant, columns: DRAFT } : undefined;
		})
	);

	// Versions are frozen texts: read by whoever reads their document, written only by publishing.
	abilityBuilder.conferenceDocumentVersion.allow('read').when(systemAdmin);
	abilityBuilder.conferenceDocumentVersion
		.allow('read')
		.when(liveWhere((args) => hop(isTeamMemberOfConference(args), (document) => ({ document }))));
	abilityBuilder.conferenceDocumentVersion
		.allow('read')
		.when(liveWhere((args) => hop(isParticipantOfConference(args), (document) => ({ document }))));
}

/** Refuses unless the caller holds `editConferenceContent` in the conference (FORBIDDEN). */
export async function assertCanCreateConferenceDocument({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'editConferenceContent' });
}

/**
 * Refuses unless the document exists and the caller may edit it (the update ability: the content
 * roles, a system admin; NOT_FOUND otherwise). Answers its conference.
 */
export async function assertCanEditConferenceDocument({
	ctx,
	id
}: {
	ctx: ApiContext;
	id: string;
}) {
	return db.query.conferenceDocument
		.findFirst({
			...(await ctx.abilities.conferenceDocument.filter('update')).merge({ where: { id } }).query
				.single,
			columns: { id: true, conferenceId: true }
		})
		.then(assertFindFirstExists);
}

/** Refuses unless the document exists and the caller may delete it (NOT_FOUND otherwise). */
export async function assertCanDeleteConferenceDocument({
	ctx,
	id
}: {
	ctx: ApiContext;
	id: string;
}) {
	await db.query.conferenceDocument
		.findFirst({
			...(await ctx.abilities.conferenceDocument.filter('delete')).merge({ where: { id } }).query
				.single,
			columns: { id: true }
		})
		.then(assertFindFirstExists);
}
