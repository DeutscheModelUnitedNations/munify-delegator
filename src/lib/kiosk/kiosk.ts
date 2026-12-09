/**
 * Kiosk mode (`docs/architecture/documents.md`, "Kiosk mode"): participant care hands a device to
 * a person, who finishes their documents on it. What both the API and the pages need to know.
 */

/** How long the link (or QR code) opening a session on a device works. */
export const KIOSK_CLAIM_MINUTES = 10;
/** After this long without any sign of life from the device the session ends. */
export const KIOSK_IDLE_MINUTES = 10;
/** The device tells the server it is in use at most this often while someone touches it. */
export const KIOSK_HEARTBEAT_SECONDS = 60;
/** Wrong PINs in a row before the session ends and only signing out leaves kiosk mode. */
export const KIOSK_PIN_ATTEMPTS = 5;
/** The cookie the device keeps its session in. */
export const KIOSK_COOKIE = 'kiosk_session';
/** Where a device in kiosk mode is kept. */
export const KIOSK_PATH = '/kiosk';

/** A PIN: four to six digits. */
export const KIOSK_PIN_PATTERN = /^\d{4,6}$/;
export const isKioskPin = (pin: string) => KIOSK_PIN_PATTERN.test(pin);

export type KioskState =
	/** Started, the link not opened on a device yet. */
	| 'WAITING'
	/** The link was not opened in time. */
	| 'EXPIRED'
	/** Running on a device. */
	| 'OPEN'
	| 'ENDED';

const minutes = (count: number) => count * 60_000;

/**
 * Where a session stands at `now`. An open one whose device went quiet for `KIOSK_IDLE_MINUTES`
 * counts as ended, whether or not the server has noted that yet.
 */
export function kioskStateOf({
	session,
	now = new Date()
}: {
	session: {
		claimExpiresAt: Date | string;
		claimedAt: Date | string | null;
		lastSeenAt: Date | string | null;
		endedAt: Date | string | null;
	};
	now?: Date;
}): KioskState {
	if (session.endedAt) return 'ENDED';
	if (!session.claimedAt) return new Date(session.claimExpiresAt) > now ? 'WAITING' : 'EXPIRED';
	const lastSeen = new Date(session.lastSeenAt ?? session.claimedAt);
	return now.getTime() - lastSeen.getTime() >= minutes(KIOSK_IDLE_MINUTES) ? 'ENDED' : 'OPEN';
}

/** Whether a device that showed up at `lastSeenAt` should note it again at `now` (not on every request). */
export function heartbeatDue({
	lastSeenAt,
	now = new Date()
}: {
	lastSeenAt: Date | string | null;
	now?: Date;
}) {
	if (!lastSeenAt) return true;
	return now.getTime() - new Date(lastSeenAt).getTime() >= (KIOSK_HEARTBEAT_SECONDS * 1000) / 2;
}

/**
 * The paths a device in kiosk mode may open: the kiosk pages, the API and SvelteKit's own
 * (`/_app/`: remote functions, the version check). Everything else is sent to the kiosk page; static
 * files and the build's assets never reach the hooks. `path` is without the locale prefix (`routePath`).
 */
export function kioskAllowsPath(path: string) {
	return (
		path === KIOSK_PATH ||
		path.startsWith(`${KIOSK_PATH}/`) ||
		path === '/api/graphql' ||
		path.startsWith('/_app/')
	);
}
