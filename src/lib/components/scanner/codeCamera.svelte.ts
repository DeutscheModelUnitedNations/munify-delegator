import { BarcodeDetector, type BarcodeFormat } from './barcodeDetector';
import { createScanSounds } from './scanSounds';
import { createWakeLock } from './wakeLock';

/**
 * The camera reading codes: the picture is looked at for one every few hundred milliseconds while
 * nothing is being handled (`paused`), and the first new one is handed on (`take`). A code taken
 * beeps and flashes green, one refused sounds low and flashes red, so a person scanning one code
 * after the other need not look at the screen; something found wrong later (a duplicate, a failed
 * save) is told the same way (`warn`). The code handed on last is passed over until it has left the
 * picture: the paper is still held up once the scanner is free again. The screen stays on.
 */

/** A code the camera read, and the kind of code it was read as. */
export interface CameraCode {
	text: string;
	format: string;
}

/** What became of a code handed on: kept, refused, or nothing to tell (answered by hand meanwhile). */
export type CodeOutcome = 'taken' | 'refused' | undefined;

/** At most this often the picture is looked at, in milliseconds. */
const LOOK_EVERY = 300;

/** How long the picture flashes, in milliseconds. */
const FLASH_MS = 700;

const pause = (milliseconds: number) => new Promise((later) => setTimeout(later, milliseconds));

export function createCodeCamera({
	video,
	formats,
	paused,
	take,
	onFailed
}: {
	video: () => HTMLVideoElement | undefined;
	/** The kinds of code looked for; all the detector knows when not given. */
	formats?: BarcodeFormat[];
	/** Whether a code is being handled, so the camera passes the picture over. */
	paused: () => boolean;
	/** Checks and keeps a code read; a refused one is reported there. */
	take: (code: CameraCode) => Promise<CodeOutcome>;
	/** Looking for codes failed; told once per start, the camera keeps looking. */
	onFailed: (error: unknown) => void;
}) {
	let flash = $state<'success' | 'problem'>();
	let flashTimer: ReturnType<typeof setTimeout> | undefined;
	const sounds = createScanSounds();
	const wakeLock = createWakeLock();
	let stopUnlocking: (() => void) | undefined;
	// Created on first use: the polyfill cannot be constructed during SSR
	let detector: BarcodeDetector | undefined;
	/** The code handed on last, passed over while it is still in the picture. */
	let passedOver: string | undefined;
	let running: object | undefined;

	function flashFor(kind: 'success' | 'problem') {
		flash = kind;
		clearTimeout(flashTimer);
		flashTimer = setTimeout(() => {
			if (flash === kind) flash = undefined;
		}, FLASH_MS);
	}

	function warn() {
		sounds.problem();
		flashFor('problem');
	}

	/** The first code in the picture that is not the one handed on last. */
	async function newCode(from: HTMLVideoElement) {
		detector ??= new BarcodeDetector(formats ? { formats } : undefined);
		const codes = (await detector.detect(from)).filter(({ rawValue }) => !!rawValue);
		if (!codes.some(({ rawValue }) => rawValue === passedOver)) passedOver = undefined;
		return codes.find(({ rawValue }) => rawValue !== passedOver);
	}

	/** The video, once it shows a picture and no code is being handled. */
	function videoToLook() {
		const from = video();
		if (paused() || !from) return undefined;
		return from.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA ? from : undefined;
	}

	/** Tells how a code handed on came out: a beep for one taken, the problem sound for one refused. */
	function tell(outcome: CodeOutcome) {
		if (outcome === 'refused') return warn();
		if (outcome !== 'taken') return;
		sounds.success();
		flashFor('success');
	}

	async function look(run: object) {
		const from = videoToLook();
		if (!from) return;
		const found = await newCode(from);
		// the code may have been answered by hand while the detector ran
		if (!found || running !== run || paused()) return;
		passedOver = found.rawValue;
		const outcome = await take({ text: found.rawValue, format: found.format });
		if (running === run) tell(outcome);
	}

	async function loop(run: object) {
		let failed = false;
		while (running === run) {
			const began = performance.now();
			try {
				await look(run);
			} catch (error) {
				if (running === run && !failed) onFailed(error);
				failed = true;
			}
			await pause(Math.max(0, LOOK_EVERY - (performance.now() - began)));
		}
	}

	return {
		/** How the picture flashes: green for a code taken, red for one a person has to look at. */
		get flash() {
			return flash;
		},
		/** Lets the camera beep; call it from a gesture of the person's, such as starting it. */
		unlockSound() {
			sounds.unlock();
		},
		/** Tells, by sound and flash, of something about a code taken earlier a person has to look at. */
		warn,
		/** Starts looking at the picture, unless it already does. */
		start() {
			if (running) return;
			const run = {};
			running = run;
			wakeLock.hold();
			stopUnlocking ??= sounds.unlockOnGestures();
			void loop(run);
		},
		/** Stops looking. */
		stop() {
			running = undefined;
			flash = undefined;
			clearTimeout(flashTimer);
			wakeLock.release();
			stopUnlocking?.();
			stopUnlocking = undefined;
		}
	};
}
