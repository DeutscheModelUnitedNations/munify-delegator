import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	assertTeamPermission,
	hasTeamPermission,
	isParticipantOf,
	isSystemAdmin,
	isTeamMemberOf,
	linkedChase,
	MIRRORED_CONFERENCE,
	PROJECT_MANAGEMENT_ROLES,
	publicConference,
	systemAdmin
} from '#api/services/authHelper/rules';
import { liveRule, liveWhere } from '#api/services/authHelper/callerFacts';
import { assertAllowed } from '#api/services/authHelper/utils';
import { assertCanClaimFile } from '#api/handlers/storedFile/storedFilePermissions';
import type { FileField } from '#api/handlers/storedFile/fileSources';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';
import type { ConferenceUpdateArgs } from './conferenceService';

/** Columns only the conference's participants and team read: bank details, postal address, templates. */
const MEMBERS_ONLY = {
	bankAccountHolder: false,
	iban: false,
	bic: false,
	bankName: false,
	postalName: false,
	postalStreet: false,
	postalApartment: false,
	postalZip: false,
	postalCity: false,
	postalCountry: false,
	contractFileId: false,
	guardianConsentFileId: false,
	mediaConsentFileId: false,
	termsAndConditionsFileId: false,
	certificateFileId: false,
	documentLayouts: false
};
/** Columns only the conference's team reads: links to its internal tools, the mail pace. */
const TEAM_ONLY = { linkToTeamWiki: false, linkToServicesPage: false, emailsPerSecond: false };

export function registerConferenceAbilities() {
	// The linked CHASE mirrors it (`docs/plans/chase-link.md`), with only these columns.
	abilityBuilder.conference.allow('read').when(
		linkedChase({
			where: MIRRORED_CONFERENCE,
			columns: {
				id: true,
				title: true,
				location: true,
				startConference: true,
				endConference: true,
				state: true,
				assignmentReleased: true,
				language: true
			}
		})
	);

	// Anyone (signed in or not) reads the public conferences - open for registration or, from the
	// assignment on, for the waiting list - without the members-only and team-only columns. Any other
	// conference is read only by those who have a part in it (the rules below).
	abilityBuilder.conference.allow('read').when(() => ({
		where: publicConference,
		columns: { ...MEMBERS_ONLY, ...TEAM_ONLY }
	}));
	abilityBuilder.conference.allow('read').when(systemAdmin);

	// Its registered participants (delegates, single participants, supervisors) read their
	// conference with the members-only columns, without the team-only ones.
	abilityBuilder.conference.allow('read').when(
		liveRule((args) => {
			const participant = isParticipantOf(args);
			return participant ? { where: participant, columns: TEAM_ONLY } : undefined;
		})
	);

	// Every team member reads their conference in full.
	abilityBuilder.conference.allow('read').when(liveWhere(isTeamMemberOf));

	// Project management updates and deletes its conference. `updateConference` checks the team
	// permissions instead (`assertCanUpdateConference`), since content roles edit a part of it.
	abilityBuilder.conference
		.allow(['update', 'delete'])
		.when(liveWhere((args) => isTeamMemberOf({ ...args, roles: PROJECT_MANAGEMENT_ROLES })));
}

/**
 * The arguments of `updateConference` the content roles (`editConferenceContent`: project
 * management, participant care, content lead) may send: links, postal address, templates, the
 * participants' announcement, the conference status, the feature switches, the paper types
 * delegates may start and the payment deadline.
 */
const CONFERENCE_CONTENT_ARGS: readonly string[] = [
	'id',
	'linkToPreparationGuide',
	'linkToTeamWiki',
	'linkToServicesPage',
	'postalName',
	'postalStreet',
	'postalApartment',
	'postalZip',
	'postalCity',
	'postalCountry',
	'contractFileId',
	'guardianConsentFileId',
	'mediaConsentFileId',
	'termsAndConditionsFileId',
	'certificateFileId',
	'state',
	'unlockPayments',
	'paymentDeadline',
	'unlockPostals',
	'postalDeadline',
	'postalLostAfterDays',
	'isOpenPaperSubmission',
	'nsaIntroductionPapers',
	'nsaPositionPapers',
	'nsaWorkingPapers',
	'nationPositionPapers',
	'nationWorkingPapers',
	'reviewFeedbackSurvey',
	'showCalendar',
	'messagingEnabled',
	'groupChatsEnabled',
	'guidePublished'
];

/**
 * Refuses (FORBIDDEN) unless the caller may send these arguments to `updateConference`: anything
 * with `manageConference` (project management), otherwise only `CONFERENCE_CONTENT_ARGS` and only
 * with `editConferenceContent` (project management, participant care, content lead). Any other
 * argument is refused, not ignored.
 */
export async function assertCanUpdateConference({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: ConferenceUpdateArgs;
}) {
	ctx.mustBeLoggedIn();
	if (await hasTeamPermission({ ctx, conferenceId: args.id, permission: 'manageConference' })) {
		return;
	}

	await assertTeamPermission({ ctx, conferenceId: args.id, permission: 'editConferenceContent' });
	const forbidden = Object.entries(args).filter(
		([key, value]) => value !== undefined && !CONFERENCE_CONTENT_ARGS.includes(key)
	);
	if (forbidden.length > 0) {
		throw apiError({
			code: 'FORBIDDEN',
			message: m.conferenceChangeProjectManagementOnly({
				fields: forbidden.map(([key]) => key).join(', ')
			})
		});
	}
}

/**
 * Refuses unless the caller uploaded every file `updateConference` is asked to store, for that field
 * of this conference (`assertCanClaimFile`, which says what it throws).
 */
export async function assertCanClaimConferenceFiles({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: ConferenceUpdateArgs;
}) {
	const claim = ({
		field,
		fileId
	}: {
		field: FileField<'conference'>;
		fileId: string | null | undefined;
	}) =>
		assertCanClaimFile({
			ctx,
			fileId,
			target: { kind: 'conference', field, conferenceId: args.id }
		});
	await claim({ field: 'image', fileId: args.imageFileId });
	await claim({ field: 'emblem', fileId: args.emblemFileId });
	await claim({ field: 'logo', fileId: args.logoFileId });
	await claim({ field: 'contract', fileId: args.contractFileId });
	await claim({ field: 'guardianConsent', fileId: args.guardianConsentFileId });
	await claim({ field: 'mediaConsent', fileId: args.mediaConsentFileId });
	await claim({ field: 'termsAndConditions', fileId: args.termsAndConditionsFileId });
	await claim({ field: 'certificate', fileId: args.certificateFileId });
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `editConferenceContent` (project management,
 * participant care, content lead) in the conference: the layout goes with the templates it is
 * placed on.
 */
export async function assertCanSetDocumentLayout({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'editConferenceContent' });
}

/**
 * Refuses (FORBIDDEN) unless the caller is a system admin, the only one who creates a conference
 * from a seeding document.
 */
export function assertCanSeedConference(ctx: ApiContext) {
	ctx.mustBeLoggedIn();
	if (!isSystemAdmin(ctx)) {
		throw apiError({ code: 'FORBIDDEN', message: m.accessDeniedSystemAdmin() });
	}
}

/**
 * Refuses (NOT_FOUND) unless the caller's read ability reaches the conference: a public one, or one
 * they have a part in.
 */
export async function assertCanReadConference({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertAllowed({
		ctx,
		table: 'conference',
		action: 'read',
		id: conferenceId,
		options: { message: m.conferenceNotFound }
	});
}

/**
 * Refuses (FORBIDDEN) unless the caller keeps the conference's feature switches
 * (`editConferenceContent`): what the switches' requirements outside the conference row say.
 */
export async function assertCanReadFeatureContent({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	ctx.mustBeLoggedIn();
	await assertTeamPermission({ ctx, conferenceId, permission: 'editConferenceContent' });
}
