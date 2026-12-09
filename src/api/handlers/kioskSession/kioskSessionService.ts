import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '#api/db/db';
import * as schema from '#api/db/schema/index';
import { kioskSessionPubsub } from '#api/pubsub';
import {
	heartbeatDue,
	KIOSK_CLAIM_MINUTES,
	KIOSK_PIN_ATTEMPTS,
	kioskStateOf,
	type KioskState
} from '#lib/kiosk/kiosk';
import { hashPin, kioskToken, pinMatches, sessionIdOfToken } from './kioskToken';

/**
 * Kiosk sessions (`docs/architecture/documents.md`, "Kiosk mode"): a device handed to a person to
 * finish their documents on. Who may start, end or use one is decided in
 * `kioskSessionPermissions.ts`; nothing here checks it.
 */

type EndReason = (typeof schema.kioskEndReason.enumValues)[number];

/**
 * Starts a session for the participant row, replacing an open one (which ends as `REPLACED`).
 * `pin` is set when the team member starts it on their own device: leaving kiosk mode there
 * takes it. Answers the new session's id and until when its link opens it.
 */
export async function startKioskSession({
	participantId,
	startedById,
	pin
}: {
	participantId: string;
	startedById: string;
	pin: string | undefined;
}) {
	const pinHash = pin ? await hashPin(pin) : null;
	const now = new Date();
	const claimExpiresAt = new Date(now.getTime() + KIOSK_CLAIM_MINUTES * 60_000);
	const { session, replaced } = await db.transaction(async (tx) => {
		const replaced = await tx
			.update(schema.kioskSession)
			.set({ endedAt: now, endedReason: 'REPLACED', endedById: startedById, updatedAt: now })
			.where(
				and(
					eq(schema.kioskSession.participantId, participantId),
					isNull(schema.kioskSession.endedAt)
				)
			)
			.returning({ id: schema.kioskSession.id });
		const [session] = await tx
			.insert(schema.kioskSession)
			.values({ participantId, startedById, pinHash, claimExpiresAt })
			.returning({
				id: schema.kioskSession.id,
				claimExpiresAt: schema.kioskSession.claimExpiresAt
			});
		if (!session) throw new Error('Starting the kiosk session failed');
		return { session, replaced };
	});
	if (replaced.length > 0) kioskSessionPubsub.updated(replaced.map(({ id }) => id));
	kioskSessionPubsub.created();
	return session;
}

/**
 * Opens the session on the device that followed its link: once, while the link works. Answers
 * whether it did, and whether leaving kiosk mode on that device takes a PIN.
 */
async function claimKioskSession(sessionId: string) {
	const now = new Date();
	const [claimed] = await db
		.update(schema.kioskSession)
		.set({ claimedAt: now, lastSeenAt: now, updatedAt: now })
		.where(
			and(
				eq(schema.kioskSession.id, sessionId),
				isNull(schema.kioskSession.claimedAt),
				isNull(schema.kioskSession.endedAt),
				sql`${schema.kioskSession.claimExpiresAt} > ${now}`
			)
		)
		.returning({ id: schema.kioskSession.id, pinHash: schema.kioskSession.pinHash });
	if (!claimed) return undefined;
	kioskSessionPubsub.updated(claimed.id);
	return { hasPin: claimed.pinHash !== null };
}

/** Ends an open session; answers whether there was one to end. */
export async function endKioskSession({
	sessionId,
	reason,
	endedById = null
}: {
	sessionId: string;
	reason: EndReason;
	endedById?: string | null;
}) {
	const now = new Date();
	const ended = await db
		.update(schema.kioskSession)
		.set({ endedAt: now, endedReason: reason, endedById, updatedAt: now })
		.where(and(eq(schema.kioskSession.id, sessionId), isNull(schema.kioskSession.endedAt)))
		.returning({ id: schema.kioskSession.id });
	if (ended.length === 0) return false;
	kioskSessionPubsub.updated(sessionId);
	return true;
}

/** What a device holding the session's cookie is: whose documents, and where the session stands. */
export interface KioskDevice {
	sessionId: string;
	state: KioskState;
	/** The person whose documents the device is for. */
	userId: string;
	conferenceId: string;
	participantId: string;
	/** Whether leaving kiosk mode on the device takes the PIN. */
	hasPin: boolean;
	lastSeenAt: Date | null;
}

/**
 * The session a device's cookie names, as it stands now. One that went quiet for too long is
 * ended here (`IDLE`), so the team sees it ended too; one that is running notes the device's sign
 * of life now and then. Undefined for a session that no longer exists.
 */
export async function kioskDeviceOf(sessionId: string): Promise<KioskDevice | undefined> {
	const session = await db.query.kioskSession.findFirst({
		where: { id: sessionId },
		columns: {
			participantId: true,
			pinHash: true,
			claimExpiresAt: true,
			claimedAt: true,
			lastSeenAt: true,
			endedAt: true
		},
		with: { participant: { columns: { userId: true, conferenceId: true } } }
	});
	if (!session) return undefined;
	const now = new Date();
	let state = kioskStateOf({ session, now });
	if (state === 'ENDED' && !session.endedAt) {
		await endKioskSession({ sessionId, reason: 'IDLE' });
	}
	// a device only holds the cookie of a session it opened
	if (state === 'WAITING' || state === 'EXPIRED') state = 'ENDED';
	if (state === 'OPEN' && heartbeatDue({ lastSeenAt: session.lastSeenAt, now })) {
		await touchKioskSession({ sessionId, now });
	}
	return {
		sessionId,
		state,
		userId: session.participant.userId,
		conferenceId: session.participant.conferenceId,
		participantId: session.participantId,
		hasPin: session.pinHash !== null,
		lastSeenAt: session.lastSeenAt
	};
}

/** Notes that the device of an open session is in use. Seen by nobody live, so nothing is published. */
export async function touchKioskSession({
	sessionId,
	now = new Date()
}: {
	sessionId: string;
	now?: Date;
}) {
	await db
		.update(schema.kioskSession)
		.set({ lastSeenAt: now })
		.where(and(eq(schema.kioskSession.id, sessionId), isNull(schema.kioskSession.endedAt)));
}

/**
 * Checks the PIN of a session against the one it was started with. Too many wrong ones in a row
 * end the session; the device then leaves kiosk mode only by signing out. A session without a
 * PIN takes none.
 */
async function checkKioskPin({ sessionId, pin }: { sessionId: string; pin: string }) {
	const session = await db.query.kioskSession.findFirst({
		where: { id: sessionId },
		columns: { pinHash: true, pinAttempts: true }
	});
	if (!session) return { matches: false, attemptsLeft: 0 };
	if (!session.pinHash) return { matches: true, attemptsLeft: KIOSK_PIN_ATTEMPTS };
	if (session.pinAttempts >= KIOSK_PIN_ATTEMPTS) return { matches: false, attemptsLeft: 0 };
	const matches = await pinMatches({ pin, stored: session.pinHash });
	const [counted] = await db
		.update(schema.kioskSession)
		.set({
			pinAttempts: matches ? 0 : sql`${schema.kioskSession.pinAttempts} + 1`
		})
		.where(eq(schema.kioskSession.id, sessionId))
		.returning({ pinAttempts: schema.kioskSession.pinAttempts });
	const attemptsLeft = Math.max(
		0,
		KIOSK_PIN_ATTEMPTS - (counted?.pinAttempts ?? KIOSK_PIN_ATTEMPTS)
	);
	if (!matches && attemptsLeft === 0) await endKioskSession({ sessionId, reason: 'STAFF' });
	return { matches, attemptsLeft };
}

/**
 * Opens a session on the device following its link (`/kiosk/claim/<token>`): once, while the link
 * works. A device with an account signed in takes only a session started with a PIN, which is what
 * keeps the person from leaving kiosk mode into that account. The session the device held before
 * ends (`REPLACED`). Answers the cookie the device keeps from now on, or why it was refused.
 */
export async function claimOnDevice({
	claimToken,
	deviceHasAccount,
	previousSessionId
}: {
	claimToken: string;
	deviceHasAccount: boolean;
	/** The session whose cookie the device holds already, if any. */
	previousSessionId: string | undefined;
}): Promise<{ deviceToken: string } | { refused: 'INVALID' | 'NEEDS_PIN' }> {
	const sessionId = sessionIdOfToken({ kind: 'claim', token: claimToken });
	const session =
		sessionId &&
		(await db.query.kioskSession.findFirst({
			where: { id: sessionId },
			columns: { pinHash: true }
		}));
	if (!sessionId || !session) return { refused: 'INVALID' };
	if (deviceHasAccount && !session.pinHash) return { refused: 'NEEDS_PIN' };
	if (!(await claimKioskSession(sessionId))) return { refused: 'INVALID' };
	if (previousSessionId && previousSessionId !== sessionId)
		await endKioskSession({ sessionId: previousSessionId, reason: 'REPLACED' });
	return { deviceToken: kioskToken({ kind: 'device', sessionId }) };
}

/**
 * Leaves kiosk mode on a device: the session ends. One started with a PIN takes it (too many wrong
 * ones end the session for good), unless the device signs out of its account at the same time
 * (`signOut`, for a forgotten PIN), which leaves no account to fall back to.
 */
export async function leaveKiosk({
	device,
	pin,
	signOut
}: {
	device: Pick<KioskDevice, 'sessionId' | 'hasPin'>;
	pin?: string;
	signOut: boolean;
}) {
	if (!signOut && device.hasPin) {
		const { matches, attemptsLeft } = await checkKioskPin({
			sessionId: device.sessionId,
			pin: pin ?? ''
		});
		if (!matches) return { left: false, attemptsLeft };
	}
	await endKioskSession({ sessionId: device.sessionId, reason: 'STAFF' });
	return { left: true, attemptsLeft: KIOSK_PIN_ATTEMPTS };
}
