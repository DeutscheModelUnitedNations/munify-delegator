import { apiError } from '#api/services/errors';
import { db } from '#api/db/db';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	assertTeamPermission,
	CONFERENCE_CONTENT_ROLES,
	handledScans,
	hasPartIn,
	hasPartInConference,
	hop,
	isTeamMemberOfConference,
	readableConference,
	systemAdmin
} from '#api/services/authHelper/rules';
import { liveRule } from '#api/services/authHelper/callerFacts';
import { callerUserId } from '#api/services/authHelper/utils';
import { calendarConference } from '#api/handlers/calendar/calendarDayPermissions';
import { m } from '#lib/paraglide/messages';
import type { TeamPermission } from '#lib/helpers/teamRoles';
import {
	caredForRows,
	ownRows
} from '#api/handlers/documentSignature/documentSignaturePermissions';
import { fileClaimable, findFileSource, type FileField, type FileKind } from './fileSources';

/** Masks who uploaded a file: only the uploader (and a system admin) reads it. */
const WITHOUT_UPLOADER = { uploadedById: false };

/**
 * Who may read a stored file - and so get its presigned URL, the only way to its bytes - follows
 * the row that holds it, through the relations from the file to its holders (`relations.ts`):
 * whoever may read that row's file reads the file. A file nothing holds is its uploader's alone.
 * These mirror the holding rows' rules; a new file field needs its relation and a rule here, or
 * nobody but its uploader can read the file.
 *
 * - a conference's image, emblem and logo: wherever the conference may be read (public while it
 *   takes registrations, otherwise to the people with a part in it);
 * - its templates (contract, consents, terms, certificate): to the people with a part in it, like
 *   the members-only columns that hold them;
 * - a place's site plan: to whoever reads the conference's calendar, like the place;
 * - a resolution's PDF: to the people with a part in its conference, like the resolution;
 * - a scan of somebody's application documents: to participant care, who reads the scan itself;
 * - an announcement's attachments: to its editors (readers get them through their feed);
 * - a signed document's PDF, drawn signature and guardian sheet: to the person and participant care.
 */
export function registerStoredFileAbilities() {
	abilityBuilder.storedFile.allow('read').when(systemAdmin);

	// The uploader reads their own files, held by a row or not, with every column.
	abilityBuilder.storedFile.allow('read').when((ctx) => {
		const id = callerUserId(ctx);
		return id ? { where: { uploadedById: id } } : undefined;
	});

	// Image, emblem and logo: whoever may read the conference.
	abilityBuilder.storedFile.allow('read').when(
		liveRule((args) => {
			const conference = readableConference(args);
			return {
				where: {
					OR: [{ imageOf: conference }, { emblemOf: conference }, { logoOf: conference }]
				},
				columns: WITHOUT_UPLOADER
			};
		})
	);

	// Templates: the conference's participants and team.
	abilityBuilder.storedFile.allow('read').when(
		liveRule((args) => {
			const where = hop(hasPartIn(args), (conference) => ({
				OR: [
					{ contractOf: conference },
					{ guardianConsentOf: conference },
					{ mediaConsentOf: conference },
					{ termsAndConditionsOf: conference },
					{ certificateOf: conference }
				]
			}));
			return where && { where, columns: WITHOUT_UPLOADER };
		})
	);

	// Site plans: whoever reads the conference's calendar.
	abilityBuilder.storedFile.allow('read').when(
		liveRule((args) => {
			const where = hop(calendarConference(args), (sitePlanOf) => ({ sitePlanOf }));
			return where && { where, columns: WITHOUT_UPLOADER };
		})
	);

	// An announcement's attachments: its editors. Its readers get the files with their feed
	// (`announcementFeed`), which hands out the URLs itself.
	abilityBuilder.storedFile.allow('read').when(
		liveRule((args) => {
			const where = hop(
				isTeamMemberOfConference({ ...args, roles: CONFERENCE_CONTENT_ROLES }),
				(announcement) => ({ announcementAttachmentOf: { announcement } })
			);
			return where && { where, columns: WITHOUT_UPLOADER };
		})
	);

	// Scans of the application documents: participant care of the person's conference.
	abilityBuilder.storedFile.allow('read').when(
		liveRule((args) => {
			const where = hop(handledScans(args), (postalScanOf) => ({ postalScanOf }));
			return where && { where, columns: WITHOUT_UPLOADER };
		})
	);

	// Signed documents, drawn signatures and guardian sheets: the person and participant care,
	// never an AI assistant (`documentSignaturePermissions`).
	abilityBuilder.storedFile.allow('read').when(
		liveRule((args) => {
			const rows = [ownRows(args), caredForRows(args)].filter((row) => row !== undefined);
			if (rows.length === 0) return undefined;
			return {
				where: {
					OR: rows.flatMap((row) => [
						{ signaturePdfOf: row },
						{ signatureImageOf: row },
						{ guardianSheetPdfOf: row }
					])
				},
				columns: WITHOUT_UPLOADER
			};
		})
	);

	// Resolution PDFs: the conference's participants and team.
	abilityBuilder.storedFile.allow('read').when(
		liveRule((args) => {
			const where = hop(hasPartInConference(args), (resolutionOf) => ({ resolutionOf }));
			return where && { where, columns: WITHOUT_UPLOADER };
		})
	);
}

// Who may upload a file is part of its entry in `FILE_SOURCES`, and who may use an uploaded one
// is checked here.

/**
 * Refuses (FORBIDDEN) unless the caller holds, in the conference, the team permission the field's
 * entry in `FILE_SOURCES` names for uploading it: `manageConference` (project management) for the
 * conference's pictures, `editConferenceContent` (project management, participant care, content
 * lead) for its templates and resolutions, `manageParticipants` (project management, participant
 * care) for site plans. Returns the caller's id, the file's uploader.
 */
export async function assertCanUploadFile({
	ctx,
	conferenceId,
	source
}: {
	ctx: ApiContext;
	conferenceId: string;
	source: { permission: TeamPermission };
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: source.permission });
	return { uploaderId: ctx.mustBeLoggedIn().sub };
}

/**
 * Refuses unless the caller may store `fileId` in `field` of a `kind` row of `conferenceId`: they
 * uploaded it themselves, for that field of that conference. A file names no conference, but the
 * key `requestFileUpload` gave it does (`objectKey`). Passes `null` (clear the field) and
 * `undefined` (leave it alone) through, so it wraps a mutation argument as it is.
 *
 * The caller's right to write the row itself is the mutation's business, as for any other column;
 * that the file arrived in full is `ensureUploadComplete`'s.
 */
export async function assertCanClaimFile<K extends FileKind>({
	ctx,
	fileId,
	target
}: {
	ctx: ApiContext;
	fileId: string | null | undefined;
	target: { kind: K; field: FileField<K>; conferenceId: string };
}) {
	if (!fileId) return;
	const user = ctx.mustBeLoggedIn();
	const source = findFileSource({ kind: target.kind, field: target.field });

	const file = await db.query.storedFile.findFirst({
		where: { id: fileId },
		columns: { key: true, purpose: true, uploadedById: true }
	});
	if (
		!fileClaimable({
			file,
			purpose: source?.purpose,
			userId: user.sub,
			conferenceId: target.conferenceId
		})
	)
		throw apiError({ code: 'INVALID_INPUT', message: m.fileUploadNotUsable() });
}
