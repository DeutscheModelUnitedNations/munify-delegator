<script lang="ts">
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import { client } from '#lib/api/rumbleClient/client';
	import hotkeys from 'hotkeys-js';
	import { m } from '#lib/paraglide/messages';
	import { downloadJSON } from '#lib/utils/downloadHelpers';
	import { toast } from 'svelte-sonner';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';
	import { onDestroy, onMount, untrack } from 'svelte';
	import BarcodeScanner from '#lib/components/scanner/BarcodeScanner.svelte';
	import { openUserCard } from '#lib/components/userCard/userCardState.svelte.js';
	import { canWriteAccessCards } from '#lib/helpers/teamAccess';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import AttendanceQueueEntry from './AttendanceQueueEntry.svelte';
	import ScanCheckResult from './ScanCheckResult.svelte';
	import SessionTable from './SessionTable.svelte';
	import NewSessionForm from './NewSessionForm.svelte';
	import SessionPeople from './SessionPeople.svelte';
	import { sessionNamed } from './sessionRows';
	import { modeIcons, modeLabels, type SessionMode } from './sessionModes';
	import EditableIdentityField from './EditableIdentityField.svelte';
	import { genericPromiseToastMessages, markErrorShown } from '#lib/utils/toast';
	import {
		neverReachedServer,
		requeueFailed,
		retryDelay,
		type QueueEntry
	} from './attendanceQueue';
	import {
		findLogged,
		fullName,
		hasScanOf,
		hasUnsynced,
		isAlreadyScanned,
		isNameTaken,
		queueFromEntries,
		renameTargets,
		scanErrorText,
		scanIntake,
		personShown,
		scanStep,
		isShownPerson,
		type ScanLogEntry,
		type ScanSession,
		type Shown,
		type ShownPerson,
		type ServerMode
	} from './attendanceSession';
	import { warmUpSignedCodeKeys } from '#lib/api/signedCodeKeys';
	import {
		acceptScan,
		userIdOfCode,
		type ScanAcceptance
	} from '#lib/components/scanner/scanAcceptance';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { loadScannedPerson, type FoundPerson } from './scanLoad';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	// --- Props & Params ---

	const conferenceId: string = untrack(() => params.conferenceId ?? '');
	const access = $derived(await fetchTeamAccess(conferenceId));
	// Setting a session up is for participant care and project management; anyone on the team may
	// join one and work in it, whatever it does.
	const maySetUpSessions = $derived(canWriteAccessCards(access));

	// --- Session state ---

	/** The sessions anyone on the team has open, to continue in. */
	const openSessions = $derived(
		await client.liveQuery.attendanceSessions({
			__args: { where: { conferenceId: { eq: conferenceId }, endedAt: { isNull: true } } },
			id: true,
			occasion: true,
			startedAt: true,
			mode: true
		})
	);

	let occasion = $state('');
	let sessionActive = $state(false);
	/** The active session's name, as renamed on any device. */
	const activeOccasion = $derived(
		openSessions.find((open) => open.id === sessionStore.current?.id)?.occasion ?? occasion
	);

	// --- Kind of session ---

	/** What the active session does, fixed when it started; see `attendanceSessionMode`. */
	let sessionMode = $state<SessionMode>('RECORD');
	const checking = $derived(sessionMode !== 'RECORD');
	const badgeOn = $derived(sessionMode === 'BADGE');

	/** The form's choice; every new session starts out on the check. */
	let setupMode = $state<ServerMode>('CHECK');
	/** Whether the form for a new session is unfolded. */
	let creating = $state(false);
	/** The survey options the new session expects; a session that only records checks none. */
	let setupSurveyOptionIds = $state<string[]>([]);

	// --- localStorage backup ---

	// One saved session per conference, so the store follows the conference in the URL.
	const sessionStore = $derived(
		createPersistedState<ScanSession | null>({
			key: `attendanceSession-${conferenceId}`,
			initial: null
		})
	);

	// --- Queue ---

	let queue = $state<QueueEntry[]>([]);
	let processing = $state(false);

	// --- Scanner ---

	let scannedCode = $state<string | null>('');
	/** The digital nametag, and the barcode of a printed one. */
	const acceptance: ScanAcceptance = $derived({
		conferenceId,
		kinds: ['live'],
		printedNametags: true
	});
	let scannerRef = $state<BarcodeScanner>();
	/** The code being worked on; the scanner takes no other until it is released. */
	let heldCode: string | null = null;
	let shown = $state<Shown | null>(null);
	let busy = $state(false);
	// Until the open points are read or the card is stored, only the person is shown
	const awaitingAttention = $derived(
		(shown?.state === 'person' && shown.awaiting !== null) || shown?.state === 'notFound'
	);

	// --- Stats counters (independent of queue lifecycle) ---

	let totalScansCounter = $state(0);
	let syncedScansCounter = $state(0);
	let errorScans = $derived(queue.filter((e) => e.status === 'error').length);
	let pendingScans = $derived(
		queue.filter((e) => e.status === 'pending' || e.status === 'processing').length
	);

	// --- Session management ---

	function startSession() {
		if (!occasion.trim()) return;
		// Names are unique: a running session of that name is joined, not started again
		if (sessionNamed({ sessions: openSessions, name: occasion })) {
			toast.error(m.sessionNameTaken());
			return;
		}

		const session: ScanSession = {
			id: crypto.randomUUID(),
			occasion: occasion.trim(),
			conferenceId,
			startedAt: new Date().toISOString(),
			started: false,
			mode: setupMode,
			surveyOptionIds: setupMode === 'RECORD' ? [] : setupSurveyOptionIds,
			entries: []
		};
		setupSurveyOptionIds = [];
		creating = false;
		sessionStore.current = session;
		sessionMode = session.mode;
		sessionActive = true;
		queue = [];
		totalScansCounter = 0;
		syncedScansCounter = 0;
		// Offline this fails, and the first entry that is sent starts the session instead
		ensureSessionStarted().catch((err) => {
			markErrorShown(err);
			if (isNameTaken(err)) refuseTakenName(session);
		});
	}

	/**
	 * Gives up a session the server refused for its name, back to the form to choose another. One
	 * that holds scans already stays, to be renamed: its scans are sent once it is.
	 */
	function refuseTakenName(session: ScanSession) {
		toast.error(m.sessionNameTaken());
		if (sessionStore.current?.id !== session.id || session.entries.length > 0) return;
		sessionStore.current = null;
		sessionActive = false;
		creating = true;
	}

	/** Starts looking people up: no session, nothing is stored here or sent. */
	function startInfo() {
		infoScans = [];
		sessionMode = 'INFO';
		sessionActive = true;
	}

	/** Continues a session somebody started, here or on another device. */
	function joinSession(open: { id: string; occasion: string; startedAt: Date; mode: ServerMode }) {
		const session: ScanSession = {
			id: open.id,
			occasion: open.occasion,
			conferenceId,
			startedAt: open.startedAt.toISOString(),
			started: true,
			mode: open.mode,
			entries: []
		};
		sessionStore.current = session;
		sessionMode = session.mode;
		occasion = session.occasion;
		sessionActive = true;
		queue = [];
		totalScansCounter = 0;
		syncedScansCounter = 0;
	}

	/** Opens an ended session again and continues it here; its earlier scans stay. */
	async function reopenSession(session: {
		id: string;
		occasion: string;
		startedAt: Date;
		mode: ServerMode;
	}) {
		const promise = Promise.resolve(
			client.mutate.reopenAttendanceSession({ __args: { id: session.id } })
		);
		toast.promise(promise, genericPromiseToastMessages);
		await promise;
		joinSession(session);
	}

	/** Tells the server about the session, once; starting is safe to repeat. */
	async function ensureSessionStarted() {
		const session = sessionStore.current;
		if (!session || session.started) return session;
		await client.mutate.startAttendanceSession({
			__args: {
				id: session.id,
				conferenceId,
				occasion: session.occasion,
				mode: session.mode,
				surveyOptionIds: session.surveyOptionIds
			},
			id: true
		});
		session.started = true;
		sessionStore.current = session;
		return session;
	}

	/** The people looked up in the info mode, newest last; in memory only. */
	let infoScans = $state<ScanLogEntry[]>([]);

	/** The stored session this device works in; the info mode has none. */
	function activeSession() {
		return sessionMode === 'INFO' ? null : sessionStore.current;
	}

	/**
	 * Renames a session. One that has not reached the server yet starts under the new name; the
	 * active one is renamed here as well.
	 */
	async function renameSession(id: string, newOccasion: string) {
		const trimmed = newOccasion.trim();
		if (!trimmed) {
			toast.error(m.attendanceOccasionEmpty());
			throw new Error(m.attendanceOccasionEmpty());
		}
		const targets = renameTargets({ local: activeSession(), id });
		if (targets.server) await renameOnServer({ id, name: trimmed });
		if (targets.local) renameLocal({ session: targets.local, name: trimmed, sent: targets.server });
	}

	/** Renames this device's session; one not started yet sends its failed scans under the new name. */
	function renameLocal({
		session,
		name,
		sent
	}: {
		session: ScanSession;
		name: string;
		sent: boolean;
	}) {
		session.occasion = name;
		sessionStore.current = session;
		occasion = name;
		// The server may have refused starting it for its name, failing its scans
		if (sent || !requeueFailed(queue)) return;
		queue = [...queue];
		processQueue();
	}

	async function renameOnServer({ id, name }: { id: string; name: string }) {
		const promise = Promise.resolve(
			client.mutate.renameAttendanceSession({ __args: { id, occasion: name } })
		);
		toast.promise(promise, genericPromiseToastMessages);
		await promise;
	}

	/** Asks before leaving scans behind that were not sent yet. */
	async function confirmLeave(session: ScanSession | null) {
		return !hasUnsynced(session) || (await confirmDialog({ text: m.scanEndWithUnsynced() }));
	}

	/**
	 * A session that cannot be closed now stays open on the server; its entries are all there. The
	 * device leaves it either way.
	 */
	async function endOnServer(session: ScanSession | null) {
		if (!session?.started) return;
		await Promise.resolve(client.mutate.endAttendanceSession({ __args: { id: session.id } })).catch(
			markErrorShown
		);
	}

	/** Stops working in the session here; `closeForEveryone` also ends it on the server. */
	async function leaveSession(closeForEveryone: boolean) {
		const session = activeSession();
		if (!(await confirmLeave(session))) return;
		// The sessions table mounts once the session is left. Mounted before the server ended it, it
		// read the session as running and could miss the change that followed, listing it to join
		// instead of to reopen.
		if (closeForEveryone) await endOnServer(session);
		if (session) sessionStore.current = null;
		infoScans = [];
		sessionActive = false;
		sessionMode = 'RECORD';
		queue = [];
		shown = null;
		heldCode = null;
		occasion = '';
	}

	// --- Restore session on load ---

	/** Picks a stored session up again, sending whatever it had not sent yet. */
	function restoreSession(stored: ScanSession) {
		occasion = stored.occasion;
		// Sessions stored before the mode was chosen only recorded
		sessionMode = stored.mode ?? 'RECORD';
		sessionActive = true;
		totalScansCounter = stored.entries.length;
		syncedScansCounter = stored.entries.filter((e) => e.synced).length;
		queue = queueFromEntries(stored.entries);
		if (queue.length > 0) processQueue();
	}

	$effect(() => {
		// Only reactive dependency: conferenceId
		const id = conferenceId;
		untrack(() => {
			const stored = sessionStore.current;
			if (stored && stored.conferenceId === id) restoreSession(stored);
		});
	});

	// --- Scan handling ---

	/** Frees the scanner for the next code. */
	function release() {
		heldCode = null;
		scannedCode = '';
		scannerRef?.reset();
	}

	$effect(() => {
		// Only reactive dependency: scannedCode
		const code = scannedCode;
		if (!code) return;

		untrack(() => {
			const intake = scanIntake({ code, held: heldCode, active: sessionActive });
			// A code typed while another is being worked on is not taken
			if (intake.action === 'hold') scannedCode = intake.held;
			if (intake.action === 'take') {
				heldCode = code;
				void handleScan(intake.trimmed);
			}
		});
	});

	/**
	 * The session a lookup checks the expected survey options of, once the server knows it; the
	 * info mode has none.
	 */
	async function lookupSessionId() {
		if (!activeSession()) return undefined;
		const session = await ensureSessionStarted();
		return session?.id;
	}

	/**
	 * The person a code leads to; `undefined` after a lookup that failed, which is reported. As a
	 * scan (`asScan`), the server counts an earlier scan in the session as open.
	 */
	async function lookUp({
		code,
		asScan
	}: {
		code: string;
		asScan: boolean;
	}): Promise<FoundPerson | null | undefined> {
		try {
			// The server resolves an access card number as well as a user id
			const sessionId = await lookupSessionId();
			return await loadScannedPerson({ conferenceId, code, sessionId, asScan });
		} catch (err) {
			toast.error(
				scanErrorText({ err, offlineText: m.scanCheckOffline(), fallback: m.genericToastError() })
			);
			return undefined;
		}
	}

	/**
	 * What a scan does: log it at once (record), or show the person first (check). The scanner has
	 * accepted the code already, its signature checked here, so recording works offline; a lookup
	 * hands the signed code on, which the server checks again.
	 */
	// fallow-ignore-next-line complexity
	async function handleScan(code: string) {
		const userId = userIdOfCode(code);
		if (!checking) {
			enqueue({ userId, checkPassed: null });
			release();
			return;
		}

		shown = { state: 'loading', userId };
		const person = await lookUp({ code, asScan: true });
		if (person === undefined) {
			scannerRef?.signalProblem();
			shown = null;
			release();
		} else if (person === null) {
			scannerRef?.signalProblem();
			shown = { state: 'notFound', userId };
		} else {
			showScanned(person);
		}
	}

	/**
	 * A nametag opened with a phone's camera app arrives through `/id` as `?code=`. It is checked
	 * like any scan; without a session it is looked up in the info mode, which records nothing.
	 * The parameter is dropped from the URL on the next task, so a reload does not scan it again.
	 */
	async function takeLinkedCode() {
		const linked = page.url.searchParams.get('code');
		if (!linked) return;
		setTimeout(() => {
			const url = new URL(location.href);
			url.searchParams.delete('code');
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- the current page's own URL, without the code
			goto(url, { shallow: true, replace: true, state: page.state });
		});
		const verdict = await acceptScan({ text: linked, format: 'qr_code', acceptance });
		if (!verdict.accepted) {
			toast.error(verdict.message);
			return;
		}
		if (!sessionActive) startInfo();
		scannedCode = verdict.code;
	}

	/** Shows a scanned person, logs the scan, and waits for what the mode needs next. */
	function showScanned(person: FoundPerson) {
		// The team is shown but never recorded
		const awaiting = person.check.issues.includes('teamMember') ? 'ack' : recordScan(person);
		// open points are told by sound too: at the entrance nobody watches the screen
		if (!person.check.passed) scannerRef?.signalProblem();
		shown = personShown({ person, awaiting });
		if (awaiting === null) release();
	}

	/** Logs the scan of someone who is recorded, and returns what the mode waits for next. */
	function recordScan(person: FoundPerson) {
		// The check records somebody with open points only when told to
		const awaiting = scanStep({
			badgeMode: badgeOn,
			passed: person.check.passed,
			decides: sessionMode === 'CHECK'
		});
		// With cards the scan is logged once the card is stored
		if (awaiting === null || awaiting === 'ack') {
			logScan({ userId: person.user.id, passed: person.check.passed, label: personLabel(person) });
		}
		return awaiting;
	}

	/** Records a person despite their open points, as not having passed the check. */
	function recordAnyway() {
		const current = shown;
		if (!isShownPerson(current) || !current.person.check.mayRecordAnyway) return;
		const { person } = current;
		logScan({ userId: person.user.id, passed: person.check.passed, label: personLabel(person) });
		shown = null;
		release();
	}

	const logScan = ({
		userId,
		passed,
		label
	}: {
		userId: string;
		passed: boolean;
		label: string;
	}) =>
		sessionMode === 'INFO'
			? rememberInfoScan({ userId, checkPassed: passed, label })
			: enqueue({ userId, checkPassed: passed, label });

	const personLabel = (person: FoundPerson) => fullName(person.user) || person.user.id;

	/** Keeps an info scan for the list of recent scans. */
	function rememberInfoScan({
		userId,
		checkPassed,
		label
	}: {
		userId: string;
		checkPassed: boolean;
		label: string;
	}) {
		infoScans.push({
			userId,
			timestamp: new Date().toISOString(),
			synced: true,
			checkPassed,
			label
		});
	}

	/** Puts a scan in the queue and the local backup, and starts sending. */
	function enqueue({
		userId,
		checkPassed,
		label
	}: {
		userId: string;
		checkPassed: boolean | null;
		label?: string;
	}) {
		const now = new Date().toISOString();
		const entry: QueueEntry = {
			localId: crypto.randomUUID(),
			userId,
			timestamp: now,
			status: 'pending',
			retryCount: 0,
			checkPassed,
			label
		};
		queue = [entry, ...queue];
		totalScansCounter += 1;

		const session = sessionStore.current;
		if (session) {
			session.entries.push({ userId, timestamp: now, synced: false, checkPassed, label });
			sessionStore.current = session;
		}

		processQueue();
		if (!label) void loadLabel({ localId: entry.localId, userId, timestamp: now });
	}

	/** The name of a user, or empty when it cannot be had (offline). */
	async function fetchName(userId: string) {
		try {
			const user = await client.query.user({
				__args: { id: userId },
				givenName: true,
				familyName: true
			});
			return user ? fullName(user) : '';
		} catch {
			return '';
		}
	}

	/** Names a queued scan for the log; the log shows the id when this cannot be had. */
	async function loadLabel({
		localId,
		userId,
		timestamp
	}: {
		localId: string;
		userId: string;
		timestamp: string;
	}) {
		const name = await fetchName(userId);
		if (!name) return;
		const queued = queue.find((e) => e.localId === localId);
		if (queued) queued.label = name;
		labelLogged({ userId, timestamp, label: name });
	}

	function labelLogged({
		userId,
		timestamp,
		label
	}: {
		userId: string;
		timestamp: string;
		label: string;
	}) {
		const session = sessionStore.current;
		const logged = findLogged({ entries: session?.entries, userId, timestamp });
		if (!session || !logged) return;
		logged.label = label;
		sessionStore.current = session;
	}

	/** Closes the result. A card that was waited for is not stored then, and nothing is logged. */
	function closeResult() {
		// A card on its way is stored or refused first
		if (busy) return;
		shown = null;
		if (heldCode !== null) release();
	}

	/**
	 * Shows an earlier scan's person again, to look at or to edit. Nothing is logged, and a scan that
	 * is waiting for attention keeps the screen.
	 */
	async function reopen(userId: string) {
		if (heldCode !== null) return;
		if (!checking) {
			// Record mode has no result beside the camera
			openUserCard(userId);
			return;
		}

		shown = { state: 'loading', userId };
		// Looking somebody up again is no scan, so an earlier one is no open point
		const person = await lookUp({ code: userId, asScan: false });
		shown = person ? personShown({ person, awaiting: null }) : null;
	}

	/** Reads the person again after something changed on the result. */
	async function reloadShown() {
		const current = shown;
		if (!isShownPerson(current)) return;
		const person = await loadScannedPerson({
			conferenceId,
			code: current.person.user.id,
			sessionId: await lookupSessionId(),
			// A repeated scan stays one; a first one has been logged by now and is no repeat
			asScan: current.person.check.issues.includes('alreadyScanned')
		});
		if (!person || shown !== current) return;
		shown = { ...current, person };
	}

	/** Store the card and the scan, acknowledge the open points, or record despite them. */
	async function confirmResult() {
		const current = shown;
		if (!isShownPerson(current) || current.awaiting === null) return;
		await confirmations[current.awaiting](current);
	}

	const confirmations: Record<NonNullable<ShownPerson['awaiting']>, (c: ShownPerson) => unknown> = {
		badge: storeBadge,
		decide: recordAnyway,
		ack: () => {
			shown = null;
			release();
		}
	};

	/** The card and the scan are stored together, so a refused card logs nothing. */
	async function saveBadge({
		person,
		accessCardId
	}: {
		person: FoundPerson;
		accessCardId: string;
	}) {
		const session = await ensureSessionStarted();
		if (!session) throw new Error('No session is running');
		const timestamp = new Date().toISOString();
		const created = await client.mutate.createAttendanceEntry({
			__args: { userId: person.user.id, conferenceId, sessionId: session.id, accessCardId },
			id: true,
			checkPassed: true
		});
		logSynced({
			userId: person.user.id,
			timestamp,
			checkPassed: created.checkPassed ?? null,
			label: personLabel(person)
		});
	}

	async function storeBadge(current: ShownPerson) {
		if (busy) return;
		const accessCardId = current.badgeInput.trim();
		if (!accessCardId) {
			toast.error(m.scanBadgeRequired());
			return;
		}
		busy = true;
		try {
			await saveBadge({ person: current.person, accessCardId });
		} catch (err) {
			// Stays on the person, so the number can be corrected or tried again
			toast.error(
				scanErrorText({ err, offlineText: m.scanCheckOffline(), fallback: m.genericToastError() })
			);
			return;
		} finally {
			busy = false;
		}

		toast.success(m.scanBadgeSaved());
		shown = null;
		release();
	}

	/** Counts a scan that was stored right away, and keeps it in the local backup. */
	function logSynced(entry: Omit<ScanLogEntry, 'synced'>) {
		const session = sessionStore.current;
		// Scanned again, the person only got another card: still one scan
		if (!session || hasScanOf({ entries: session.entries, userId: entry.userId })) return;
		totalScansCounter += 1;
		syncedScansCounter += 1;
		session.entries.push({ ...entry, synced: true });
		sessionStore.current = session;
	}

	// --- Queue processor ---

	async function processQueue() {
		if (processing) return;
		processing = true;

		try {
			let pendingEntry = queue.find((e) => e.status === 'pending');
			while (pendingEntry) {
				pendingEntry.status = 'processing';
				queue = [...queue];
				await syncEntry(pendingEntry);
				pendingEntry = queue.find((e) => e.status === 'pending');
			}
		} finally {
			processing = false;
		}
	}

	/** Records one scan's attendance, unless the session already holds it. */
	async function syncEntry(entry: QueueEntry) {
		// Duplicate check against full session history
		if (
			hasScanOf({ entries: sessionStore.current?.entries, userId: entry.userId, syncedOnly: true })
		) {
			markDuplicate(entry);
			return;
		}
		try {
			markSynced({ entry, checkPassed: await sendEntry(entry) });
		} catch (err) {
			markRejected({ entry, err });
		}
	}

	function markRejected({ entry, err }: { entry: QueueEntry; err: unknown }) {
		// shown on the entry, toasted by `markDuplicate` / `markFailed`, or retried
		markErrorShown(err);
		// Another device scanned the person in this session first
		if (isAlreadyScanned(err)) markDuplicate(entry);
		else markFailed({ entry, err });
	}

	async function sendEntry(entry: QueueEntry) {
		const session = await ensureSessionStarted();
		if (!session) throw new Error('No session is running');
		const created = await client.mutate.createAttendanceEntry({
			__args: { userId: entry.userId, conferenceId, sessionId: session.id },
			id: true,
			checkPassed: true
		});
		// The server decides whether the check passed; the log shows what it stored
		return created.checkPassed ?? null;
	}

	function markDuplicate(entry: QueueEntry) {
		entry.status = 'error';
		entry.errorKind = 'duplicate';
		entry.errorMessage = m.duplicateScan();
		queue = [...queue];
		toast.warning(m.duplicateScan());
		scannerRef?.signalProblem();

		// Mark session entry as synced so it won't be restored as pending on reload
		updateLogEntrySynced({ userId: entry.userId, timestamp: entry.timestamp });
	}

	function markSynced({ entry, checkPassed }: { entry: QueueEntry; checkPassed: boolean | null }) {
		entry.status = 'success';
		entry.checkPassed = checkPassed;
		queue = [...queue];
		syncedScansCounter += 1;
		toast.success(m.attendanceRecorded());

		// Update localStorage synced status
		updateLogEntrySynced({ userId: entry.userId, timestamp: entry.timestamp, checkPassed });

		// Auto-remove success entries after 3s
		scheduleRemoval(entry.localId);
	}

	function markFailed({ entry, err }: { entry: QueueEntry; err: unknown }) {
		entry.status = 'error';
		if (!neverReachedServer(err)) {
			entry.errorKind = 'unknown';
			entry.errorMessage = err instanceof Error ? err.message : String(err);
			queue = [...queue];
			toast.error(entry.errorMessage);
			scannerRef?.signalProblem();
			return;
		}

		entry.errorKind = 'network';
		entry.errorMessage = m.networkErrorRetrying();
		entry.retryCount += 1;
		queue = [...queue];

		// Schedule retry with exponential backoff
		setTimeout(() => {
			const retried = queue.find((e) => e.localId === entry.localId);
			if (retried && retried.status === 'error' && retried.errorKind === 'network') {
				retried.status = 'pending';
				queue = [...queue];
				processQueue();
			}
		}, retryDelay(entry.retryCount));
	}

	/** Marks a scan of the log as sent, with the check result the server stored for it. */
	function updateLogEntrySynced({
		userId,
		timestamp,
		checkPassed
	}: {
		userId: string;
		timestamp: string;
		checkPassed?: boolean | null;
	}) {
		const session = sessionStore.current;
		if (!session) return;
		const logEntry = session.entries.find(
			(e) => e.userId === userId && e.timestamp === timestamp && !e.synced
		);
		if (logEntry) {
			logEntry.synced = true;
			if (checkPassed !== undefined) logEntry.checkPassed = checkPassed;
			sessionStore.current = session;
		}
	}

	function scheduleRemoval(localId: string) {
		setTimeout(() => {
			queue = queue.filter((e) => e.localId !== localId);
		}, 3000);
	}

	/** Gives up a scan that failed for good: it leaves the queue and the local backup. */
	function dismissEntry(entry: QueueEntry) {
		queue = queue.filter((e) => e.localId !== entry.localId);
		const session = sessionStore.current;
		if (!session) return;
		session.entries = session.entries.filter(
			(e) => !(e.userId === entry.userId && e.timestamp === entry.timestamp)
		);
		sessionStore.current = session;
	}

	/** Forgets this device's sent scans of someone whose scan was taken back, to scan them again. */
	function forgetScansOf(userId: string) {
		const session = sessionStore.current;
		if (!session) return;
		session.entries = session.entries.filter((e) => e.userId !== userId || !e.synced);
		sessionStore.current = session;
	}

	const RECENT_SCANS = 5;

	/** The session's latest scans on this device, newest first, with where each stands. */
	const recentScans = $derived.by((): QueueEntry[] => {
		const entries = sessionMode === 'INFO' ? infoScans : (sessionStore.current?.entries ?? []);
		return entries
			.slice(-RECENT_SCANS)
			.reverse()
			.map((logged) => {
				const queued = queue.find(
					(e) => e.userId === logged.userId && e.timestamp === logged.timestamp
				);
				return {
					localId: `${logged.timestamp}-${logged.userId}`,
					userId: logged.userId,
					timestamp: logged.timestamp,
					status: logged.synced ? 'success' : 'pending',
					retryCount: 0,
					checkPassed: logged.checkPassed,
					...queued,
					label: logged.label ?? queued?.label
				};
			});
	});

	// --- Download backup ---

	function downloadBackup() {
		const session = sessionStore.current;
		if (!session) return;

		const date = new Date().toISOString().split('T')[0];
		downloadJSON({
			data: session,
			filename: `attendance-${session.occasion.replace(/\s+/g, '-')}-${date}.json`
		});
	}

	// --- Hotkeys ---

	onMount(() => {
		warmUpSignedCodeKeys();
		void takeLinkedCode();
		hotkeys('esc', () => closeResult());
		hotkeys('alt+a', () => {
			void confirmResult();
		});
	});

	onDestroy(() => {
		hotkeys.unbind('esc');
		hotkeys.unbind('alt+a');
	});
</script>

{#snippet sessionSetup()}
	{#if !maySetUpSessions && openSessions.length === 0}
		<div class="alert alert-info alert-soft">
			<i aria-hidden="true" class="ph-duotone ph-info text-lg"></i>
			<span>{m.scanSessionSetupNeedsRole()}</span>
		</div>
	{/if}
	<SessionTable
		{conferenceId}
		{openSessions}
		canManage={maySetUpSessions}
		bind:creating
		createForm={setupForm}
		onJoin={joinSession}
		onReopen={reopenSession}
		onStartInfo={startInfo}
		onRenameSession={renameSession}
	/>
{/snippet}

{#snippet setupForm()}
	<NewSessionForm
		{conferenceId}
		bind:occasion
		bind:mode={setupMode}
		bind:surveyOptionIds={setupSurveyOptionIds}
		onStart={startSession}
	/>
{/snippet}

{#snippet activeSessionBar()}
	<div
		class="bg-base-200 flex flex-col gap-2 rounded-box p-3 md:p-4"
		data-tour="team.attendance.session-bar"
	>
		<!-- What is running, and what can be done with it -->
		<div class="flex items-center gap-2">
			<!-- Leaves the session on this device only; it stays open for everybody else -->
			<button
				class="btn btn-ghost btn-sm btn-square shrink-0"
				onclick={() => leaveSession(false)}
				aria-label={m.scanSwitchSession()}
				title={m.scanSwitchSession()}
			>
				<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
			</button>
			<div class="inline-grid shrink-0 *:[grid-area:1/1]" title={m.sessionActive()}>
				<span class="status status-success status-lg"></span>
				<span class="status status-success status-lg animate-ping"></span>
			</div>
			<div class="min-w-0 flex-1">
				{#if sessionMode !== 'INFO' && sessionStore.current}
					{@render sessionName(sessionStore.current.id, activeOccasion)}
				{:else}
					<span class="font-bold">{m.sessionActive()}</span>
				{/if}
			</div>
			{#if sessionMode !== 'INFO'}
				<div class="flex shrink-0 gap-1">
					<button
						class="btn btn-ghost btn-sm max-lg:btn-square"
						onclick={downloadBackup}
						aria-label={m.downloadBackup()}
						title={m.downloadBackup()}
					>
						<i aria-hidden="true" class="ph-duotone ph-download-simple"></i>
						<span class="hidden lg:inline">{m.downloadBackup()}</span>
					</button>
					{#if maySetUpSessions}
						<button
							class="btn btn-error btn-sm max-sm:btn-square"
							onclick={() => leaveSession(true)}
							aria-label={m.endSession()}
							title={m.endSession()}
						>
							<i aria-hidden="true" class="ph-duotone ph-stop"></i>
							<span class="hidden sm:inline">{m.endSession()}</span>
						</button>
					{/if}
				</div>
			{/if}
		</div>

		<!-- What a scan does, and how the scans on this device stand -->
		<div class="flex flex-wrap items-center gap-2">
			{@render modeBadge(sessionMode, 'badge-sm')}
			{#if sessionMode !== 'INFO'}
				<span class="badge badge-soft badge-primary badge-sm">
					{m.scanCount({ count: totalScansCounter.toString() })}
				</span>
				<span class="badge badge-soft badge-success badge-sm">
					{syncedScansCounter}
					{m.scanSynced()}
				</span>
				{#if pendingScans > 0}
					<span class="badge badge-soft badge-warning badge-sm">
						{pendingScans}
						{m.scanPending()}
					</span>
				{/if}
				{#if errorScans > 0}
					<span class="badge badge-soft badge-error badge-sm">{errorScans} {m.errors()}</span>
				{/if}
			{/if}
		</div>
	</div>
{/snippet}

<!-- Participant care may rename a session; everybody else sees its name -->
{#snippet sessionName(id: string, name: string)}
	<EditableIdentityField
		size="sm"
		readonly={!maySetUpSessions}
		label={m.scanRenameSession({ occasion: name })}
		initialValue={name}
		onSave={(value) => renameSession(id, value)}
	>
		<span class="truncate font-bold">{name}</span>
	</EditableIdentityField>
{/snippet}

{#snippet modeBadge(mode: SessionMode, size = '')}
	<span class="badge badge-soft badge-primary gap-1.5 {size}">
		<i aria-hidden="true" class="ph-duotone {modeIcons[mode]}"></i>
		{modeLabels[mode]()}
	</span>
{/snippet}

{#snippet resultPanel()}
	{#if shown?.state === 'person'}
		<ScanCheckResult
			canEdit={maySetUpSessions}
			person={shown.person}
			awaiting={shown.awaiting}
			bind:badgeInput={
				() => (shown?.state === 'person' ? shown.badgeInput : ''),
				(value) => {
					if (shown?.state === 'person') shown.badgeInput = value;
				}
			}
			{busy}
			onConfirm={confirmResult}
			onRecordAnyway={recordAnyway}
			onClose={closeResult}
			onChanged={reloadShown}
		/>
	{:else}
		<div class="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
			{#if shown?.state === 'loading'}
				<span class="loading loading-md loading-spinner"></span>
				<span class="font-mono text-sm text-base-content/70">{shown.userId}</span>
			{:else if shown?.state === 'notFound'}
				<i aria-hidden="true" class="ph-duotone ph-warning text-3xl text-warning"></i>
				<p class="text-base-content/80">{m.userNotFoundForAccessFlow()}</p>
				<button class="btn btn-ghost btn-sm" onclick={closeResult}>{m.close()}</button>
			{:else}
				<i
					aria-hidden="true"
					class="ph-duotone ph-identification-badge text-4xl text-base-content/30"
				></i>
				<p class="text-sm text-base-content/60">{m.scanResultPlaceholder()}</p>
			{/if}
		</div>
	{/if}
{/snippet}

<div class="flex w-full min-w-0 flex-col gap-4 md:gap-6 md:p-10">
	<!-- Session Setup / Active Session -->
	{#if !sessionActive}
		{@render sessionSetup()}
	{:else}
		{@render activeSessionBar()}

		<!-- Scanner, with the checked person beside the camera -->
		<BarcodeScanner
			bind:this={scannerRef}
			bind:scannedCode
			barcodeFormats={['qr_code', 'code_128']}
			{acceptance}
			persistKey="useCameraForAttendanceScanner"
			{conferenceId}
			manualPlaceholder={m.enterPostalRegistrationCode()}
			scanPromptText={m.scanPostalRegistrationCodePrompt()}
			result={checking ? resultPanel : undefined}
			collapsed={awaitingAttention}
		/>

		<!-- Queue -->
		<!-- The latest scans -->
		<div class="flex flex-col gap-2" data-tour="team.attendance.recent">
			<h3 class="text-lg font-bold">{m.scanRecentScans()}</h3>
			{#if recentScans.length === 0}
				<p class="text-sm text-base-content/60">{m.scanRecentEmpty()}</p>
			{:else}
				<div class="flex flex-col gap-1">
					{#each recentScans as entry (entry.localId)}
						<AttendanceQueueEntry
							{entry}
							onDismiss={() => dismissEntry(entry)}
							onSelect={() => reopen(entry.userId)}
						/>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Everyone the session holds, from every device; participant care manages them -->
		{#if maySetUpSessions && sessionMode !== 'INFO' && sessionStore.current}
			<div class="flex flex-col gap-2" data-tour="team.attendance.people">
				<h3 class="text-lg font-bold">{m.sessionPeople()}</h3>
				<SessionPeople
					sessionId={sessionStore.current.id}
					sessionName={activeOccasion}
					onSelect={reopen}
					onRemoved={forgetScansOf}
				/>
			</div>
		{/if}
	{/if}
</div>
