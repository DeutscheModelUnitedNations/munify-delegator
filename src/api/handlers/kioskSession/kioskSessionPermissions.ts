import { abilityBuilder, type ApiContext } from '#api/rumble';
import { db } from '#api/db/db';
import { liveRule } from '#api/services/authHelper/callerFacts';
import {
	assertTeamPermission,
	isSystemAdmin,
	participantIdsOf
} from '#api/services/authHelper/rules';
import { callerAsThemselves } from '#api/services/authHelper/utils';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import {
	caredForRows,
	ownRows
} from '#api/handlers/documentSignature/documentSignaturePermissions';

/** Nobody reads a session's PIN hash. */
const WITHOUT_PIN = { pinHash: false } as const;
/** Every session: what a system admin reads. */
const EVERY_SESSION = { id: { isNotNull: true } } as const;

/**
 * Kiosk sessions (`docs/architecture/documents.md`, "Kiosk mode"): participant care of the
 * conference and system admins read them (to see whether one runs and end it), the person whose
 * session it is reads their own (their device follows it live). Nobody reads the PIN hash. Every
 * write goes through the service.
 */
export function registerKioskSessionAbilities() {
	abilityBuilder.kioskSession
		.allow('read')
		.when(
			liveRule(({ ctx }) =>
				isSystemAdmin(ctx) ? { where: EVERY_SESSION, columns: WITHOUT_PIN } : undefined
			)
		);
	abilityBuilder.kioskSession.allow('read').when(
		liveRule((args) => {
			const where = caredForRows(args);
			return where ? { where, columns: WITHOUT_PIN } : undefined;
		})
	);
	abilityBuilder.kioskSession.allow('read').when(
		liveRule((args) => {
			const where = ownRows(args);
			return where ? { where, columns: WITHOUT_PIN } : undefined;
		})
	);
}

/**
 * Refuses unless the caller is participant care (`manageParticipants`) of the conference, acting
 * as themselves on their own account: never an AI assistant, never while impersonating or from a
 * device in kiosk mode (FORBIDDEN). Answers the caller's id and the person's participant row
 * (INVALID_INPUT when they take no part in the conference).
 */
export async function assertCanStartKiosk({
	ctx,
	conferenceId,
	userId
}: {
	ctx: ApiContext;
	conferenceId: string;
	userId: string;
}) {
	ctx.mustBeLoggedIn();
	const callerId = callerAsThemselves(ctx);
	if (!callerId || ctx.mcp || ctx.kiosk)
		throw apiError({ code: 'FORBIDDEN', message: m.kioskOnlyTeamOwnAccount() });
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
	const participants = await participantIdsOf({ conferenceId, userIds: [userId] });
	const participantId = participants.get(userId);
	if (!participantId) throw apiError({ code: 'INVALID_INPUT', message: m.usersNotInConference() });
	return { callerId, participantId };
}

/**
 * Refuses unless the caller may end the session from the team side: participant care of its
 * conference, as for starting one (NOT_FOUND for a session that does not exist or is not theirs
 * to see). Answers the caller's id.
 */
export async function assertCanEndKiosk({
	ctx,
	sessionId
}: {
	ctx: ApiContext;
	sessionId: string;
}) {
	ctx.mustBeLoggedIn();
	const callerId = callerAsThemselves(ctx);
	if (!callerId || ctx.mcp || ctx.kiosk)
		throw apiError({ code: 'FORBIDDEN', message: m.kioskOnlyTeamOwnAccount() });
	const session = await db.query.kioskSession.findFirst({
		where: { id: sessionId },
		columns: { id: true },
		with: { participant: { columns: { conferenceId: true } } }
	});
	if (!session) throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	await assertTeamPermission({
		ctx,
		conferenceId: session.participant.conferenceId,
		permission: 'manageParticipants'
	});
	return callerId;
}

/** The kiosk session of the device asking; FORBIDDEN for anything but a device in kiosk mode. */
export function assertKioskDevice(ctx: ApiContext) {
	if (!ctx.kiosk) throw apiError({ code: 'FORBIDDEN', message: m.kioskOnlyOnDevice() });
	return ctx.kiosk;
}

/** The kiosk session of the device asking while it runs; FORBIDDEN otherwise. */
export function assertOpenKioskDevice(ctx: ApiContext) {
	const device = assertKioskDevice(ctx);
	if (device.state !== 'OPEN')
		throw apiError({ code: 'FORBIDDEN', message: m.kioskSessionEnded() });
	return device;
}
