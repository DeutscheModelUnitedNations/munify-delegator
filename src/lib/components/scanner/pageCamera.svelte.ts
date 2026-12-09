import { logger } from '#lib/logger';
import {
	missingMark,
	pageTaken,
	startAim,
	trackAim,
	tryAgain,
	type Aim,
	type AimHint,
	type AimMark
} from '#lib/paperScan/camera/aim';
import { createPageReader } from '#lib/paperScan/camera/pageReader';
import { createPhotoReaders } from '#lib/paperScan/camera/photoReaders';
import type { PhotoReading } from '#lib/paperScan/camera/pageReaderProtocol';
import type { PageFile } from '#lib/paperScan/intake/takePage';
import type { FieldReading } from '#lib/paperScan/readPaper';
import type { SheetPage } from '#lib/documents/guardianSheet';
import { m } from '#lib/paraglide/messages';
import { looksLikeSignedCode } from '#lib/signedCode/signedCode';
import { previewPicture, takePhoto } from './camera';
import { holdHint, type HintHold } from './pageCameraHints';
import { createScanSounds } from './scanSounds';
import { createWakeLock } from './wakeLock';

/**
 * The camera as a scanner: laid over the pages, it photographs one after the other while they are
 * slid under it, and nobody touches it. Small pictures of the preview are looked at for the page's
 * corner marks, beside the page (`pageReader`), which tells the person what to do; once a page lies
 * whole and still, one photo is taken, the camera beeps, and the next page may come. The photos are
 * read by readers of their own meanwhile, several at once (`photoReaders`), so aiming never waits for
 * them, and handed on to be kept (`onPage`) in the order taken. What a person has to look at (fields unclear, no code, a code
 * refused, a page not kept) sounds otherwise and is told (`onPage`'s answer, `onProblem`); the camera
 * goes on, and the page is found again in the list. The screen stays on.
 */

/**
 * A page read by the camera: its bare code, whose it is (and the guardian sheet's page it is, as the
 * server knows it), what it says (`null`: not readable), and its photo.
 */
export interface CameraPage {
	code: string;
	userId: string;
	sheetPage?: SheetPage;
	readings: FieldReading[] | null;
	file: PageFile;
}

/** A mark shown over the preview: one seen, or where one not seen should be. */
export type ShownMark = AimMark & { seen: boolean };

/** What the camera tells the person: an aiming hint, or that it waits for photos to be read. */
export type PageCameraHint = AimHint | { kind: 'reading' };

/** What the viewfinder shows of the camera reading pages (`ScanViewfinder`'s `aim`). */
export interface PageAim {
	hint: PageCameraHint;
	marks: ShownMark[];
	flash?: 'success' | 'problem';
	/** Photos taken and not read yet. */
	waiting: number;
	/** Whether the browser lets the page beep yet: it does once the person touched it. */
	soundOn: boolean;
}

/** How long the picture flashes, in milliseconds. */
const FLASH_MS = 700;

/**
 * At most this often the preview is looked at, in milliseconds: the marks shown follow the page
 * closely. Whether it lies still is judged over a span of its own (`trackAim`).
 */
const AIM_EVERY = 50;
/**
 * Photos waiting to be read at most: beyond, the camera waits for the readers, so a slow phone's
 * memory does not fill up with them.
 */
export const MOST_WAITING = 6;

/**
 * How many photos are read at once: the device's cores but those the page, the camera and the aiming
 * take, and no more than three, each holding some 150 MB while it reads.
 */
const photoReadersFor = (cores: number | undefined) => Math.min(3, Math.max(1, (cores || 2) - 2));

/** A photo as its reader left it: read, or failed. */
type PhotoRead = { photo: PhotoReading } | { failed: unknown };

const pause = (milliseconds: number) => new Promise((later) => setTimeout(later, milliseconds));

/** A code as checked: the bare code and whose page it is, or why it is refused. */
export type CodeVerdict =
	{ code: string; userId: string; sheetPage?: SheetPage } | { refused: string };

/** The first of a photo's signed codes, checked, with what it says. */
async function acceptedCode({
	photo,
	accept
}: {
	photo: PhotoReading;
	accept: (text: string) => Promise<CodeVerdict>;
}) {
	const first = photo.codes.find(({ text }) => looksLikeSignedCode(text));
	return first && { ...(await accept(first.text)), readings: first.readings };
}

/** Whether a page's fields were all read: nothing for a person to look at. */
const readClearly = (readings: FieldReading[] | null) =>
	readings !== null && readings.every(({ state }) => state !== 'unclear');

export function createPageCamera({
	video,
	accept,
	onPage,
	onProblem,
	onFailed
}: {
	video: () => HTMLVideoElement | undefined;
	/** Checks a code read. */
	accept: (text: string) => Promise<CodeVerdict>;
	/**
	 * Keeps a page read, as well as it could be; answers what a person has to look at that the camera
	 * did not tell of already, if anything.
	 */
	onPage: (page: CameraPage) => Promise<string | undefined>;
	/** A photo that came to no page: no readable code, or one refused. */
	onProblem: (message: string) => void;
	/** The page reader does not work here. */
	onFailed: (error: unknown) => void;
}) {
	/** Raw: replaced whole, and compared by identity with the hint held (`tell`). */
	let hint = $state.raw<PageCameraHint>({ kind: 'findPage' });
	/** The hint shown and one about to replace it: the words do not flicker with the marks. */
	let hintHold: HintHold = { shown: { kind: 'findPage' } };
	let marks = $state<ShownMark[]>([]);
	let flash = $state<'success' | 'problem'>();
	let waiting = $state(0);
	let soundOn = $state(false);
	let flashTimer: ReturnType<typeof setTimeout> | undefined;
	const sounds = createScanSounds();
	const wakeLock = createWakeLock();
	let stopUnlocking: (() => void) | undefined;
	/** The page read last, and whether it was read clearly: photographed again, it is nothing new. */
	let last: { code: string; clear: boolean } | undefined;
	let running: object | undefined;
	/** Aims by the preview; the photos are read by readers of their own, so aiming never waits. */
	let aimer: ReturnType<typeof createPageReader> | undefined;
	let readers: ReturnType<typeof createPhotoReaders> | undefined;
	/** The photos read are handed on one after the other, in the order taken. */
	let handing: Promise<void> = Promise.resolve();
	let track = startAim();
	/**
	 * Whether the next picture is looked at with the light evened out too, should it show no mark as it
	 * is. With no page in view that is every other picture only: it takes most of the time, and a page
	 * coming into view is seen sooner.
	 */
	let thorough = true;

	function tell(next: PageCameraHint) {
		hintHold = holdHint({ hold: hintHold, next, at: performance.now() });
		if (hintHold.shown !== hint) hint = hintHold.shown;
	}

	function show({ aim, next }: { aim: Parameters<typeof missingMark>[0]; next: AimHint }) {
		const missing = missingMark(aim);
		marks = [
			...aim.marks.map((mark) => ({ ...mark, seen: true })),
			...(missing ? [{ ...missing, seen: false }] : [])
		];
		tell(next);
	}

	const fileOf = (bytes: Uint8Array<ArrayBuffer>): PageFile => ({
		name: `camera-${Date.now()}.jpg`,
		type: 'image/jpeg',
		bytes
	});

	function flashFor(kind: 'success' | 'problem') {
		flash = kind;
		clearTimeout(flashTimer);
		flashTimer = setTimeout(() => {
			if (flash === kind) flash = undefined;
		}, FLASH_MS);
	}

	/** Something about a page taken earlier a person has to look at: told, and the camera goes on. */
	function warn(run: object) {
		if (running !== run) return;
		sounds.problem();
		flashFor('problem');
	}

	function problemWith({ run, message }: { run: object; message: string }) {
		if (running !== run) return;
		warn(run);
		onProblem(message);
	}

	/** A page read: handed on to be kept, unless it is the one read last, photographed again. */
	function handOn({ run, page }: { run: object; page: CameraPage }) {
		const clear = readClearly(page.readings);
		if (last?.code === page.code && last.clear) return;
		last = { code: page.code, clear };
		if (!clear) warn(run);
		void onPage(page).then(
			(said) => said && warn(run),
			(error: unknown) => {
				logger.warn('Keeping a photographed page failed', error);
				problemWith({ run, message: m.paperCameraKeepFailed() });
			}
		);
	}

	/** Hands the page of a photo read on, or tells what came to nothing. */
	async function takeRead({ run, photo }: { run: object; photo: PhotoReading }) {
		const found = await acceptedCode({ photo, accept });
		if (running !== run) return;
		if (!found || !photo.file) return problemWith({ run, message: m.paperCameraNoCode() });
		if ('refused' in found) return problemWith({ run, message: found.refused });
		const { code, userId, sheetPage, readings } = found;
		handOn({ run, page: { code, userId, sheetPage, readings, file: fileOf(photo.file.bytes) } });
	}

	/** Starts reading a photo taken at once; it settles either way, and is handed in in its turn. */
	function startReading({
		image,
		seen
	}: {
		image: Blob | ImageBitmap;
		seen: Aim;
	}): Promise<PhotoRead> {
		if (!readers) {
			if (!(image instanceof Blob)) image.close();
			return Promise.resolve({ failed: new Error('The camera was stopped') });
		}
		return readers.read({ image, seen }).then(
			(photo) => ({ photo }),
			(failed: unknown) => ({ failed })
		);
	}

	/** Hands the page of a photo on once read, or tells what came to nothing. */
	async function handIn({ run, read }: { run: object; read: Promise<PhotoRead> }) {
		try {
			const result = await read;
			if (running !== run) return;
			if ('failed' in result) throw result.failed;
			await takeRead({ run, photo: result.photo });
		} catch (error) {
			if (running !== run) return;
			logger.warn('Reading a photographed page failed', error);
			problemWith({ run, message: m.paperCameraNoCode() });
		} finally {
			if (running === run) waiting -= 1;
		}
	}

	/** Photographs the page lying still and lets it go: it is read while the next one comes. */
	async function capture({ run, from, seen }: { run: object; from: HTMLVideoElement; seen: Aim }) {
		const image = await takePhoto(from);
		if (running !== run) return;
		if (!image) {
			track = tryAgain(track);
			return;
		}
		track = pageTaken(track);
		sounds.success();
		flashFor('success');
		waiting += 1;
		const read = startReading({ image, seen });
		handing = handing.then(() => handIn({ run, read }));
	}

	async function step(run: object) {
		const from = video();
		soundOn = sounds.unlocked;
		if (!aimer || !from || from.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
		const picture = await previewPicture(from);
		if (!picture) return;
		const aim = await aimer.aim({ image: picture, thorough });
		thorough = aim.marks.length > 0 || !thorough;
		const next = trackAim({ track, aim, at: performance.now() });
		track = next.track;
		show({ aim, next: next.hint });
		if (next.hint.kind !== 'ready') return;
		// the page stays ready while the readers catch up
		if (waiting >= MOST_WAITING) tell({ kind: 'reading' });
		else await capture({ run, from, seen: aim });
	}

	async function loop(run: object) {
		while (running === run) {
			const began = performance.now();
			try {
				await step(run);
			} catch (error) {
				if (running !== run) return;
				logger.warn('Reading the camera picture failed', error);
				running = undefined;
				onFailed(error);
				return;
			}
			await pause(Math.max(0, AIM_EVERY - (performance.now() - began)));
		}
	}

	return {
		/** What to tell the person holding the page. */
		get hint() {
			return hint;
		},
		/** The page's corner marks in the preview, as shares of it. */
		get marks() {
			return marks;
		},
		/** How the picture flashes: green for a page photographed, red for one a person has to look at. */
		get flash() {
			return flash;
		},
		/** Photos taken and not read yet. */
		get waiting() {
			return waiting;
		},
		/** Whether the browser lets the page beep yet. */
		get soundOn() {
			return soundOn;
		},
		/** Lets the page beep; call it from a gesture of the person's, such as starting the camera. */
		unlockSound() {
			sounds.unlock();
		},
		/** Starts looking at the preview, unless it already does. */
		start() {
			if (running) return;
			const run = {};
			running = run;
			aimer ??= createPageReader();
			readers ??= createPhotoReaders(photoReadersFor(navigator.hardwareConcurrency));
			track = startAim();
			thorough = true;
			last = undefined;
			wakeLock.hold();
			stopUnlocking ??= sounds.unlockOnGestures();
			void loop(run);
		},
		/** Stops looking; photos not read yet are dropped. */
		stop() {
			running = undefined;
			aimer?.close();
			aimer = undefined;
			readers?.close();
			readers = undefined;
			handing = Promise.resolve();
			waiting = 0;
			marks = [];
			flash = undefined;
			clearTimeout(flashTimer);
			wakeLock.release();
			stopUnlocking?.();
			stopUnlocking = undefined;
			hintHold = { shown: { kind: 'findPage' } };
			hint = hintHold.shown;
		}
	};
}
