import { afterEach, describe, expect, test, vi } from 'vitest';
import { createCodeCamera, type CameraCode, type CodeOutcome } from './codeCamera.svelte';

const { detected, sounds, wakeLock } = vi.hoisted(() => ({
	/** What the detector sees in the picture, each time it looks. */
	detected: { codes: [] as { rawValue: string; format: string }[], fail: false },
	sounds: {
		unlock: vi.fn(),
		unlockOnGestures: vi.fn(() => vi.fn()),
		success: vi.fn(),
		problem: vi.fn()
	},
	wakeLock: { hold: vi.fn(), release: vi.fn() }
}));

vi.mock('./barcodeDetector', () => ({
	BarcodeDetector: class {
		async detect() {
			if (detected.fail) throw new Error('no detector');
			return detected.codes;
		}
	}
}));
vi.mock('./scanSounds', () => ({ createScanSounds: () => sounds }));
vi.mock('./wakeLock', () => ({ createWakeLock: () => wakeLock }));

const qr = (rawValue: string) => ({ rawValue, format: 'qr_code' });

function setUp({
	outcome = async () => 'taken',
	paused = () => false
}: {
	outcome?: (code: CameraCode) => Promise<CodeOutcome>;
	paused?: () => boolean;
} = {}) {
	const taken: CameraCode[] = [];
	const failures: unknown[] = [];
	const video = document.createElement('video');
	Object.defineProperty(video, 'readyState', { value: HTMLMediaElement.HAVE_ENOUGH_DATA });
	const camera = createCodeCamera({
		video: () => video,
		paused,
		take: (code) => {
			taken.push(code);
			return outcome(code);
		},
		onFailed: (error) => failures.push(error)
	});
	camera.start();
	return { camera, taken, failures };
}

const waitFor = (check: () => void) => vi.waitFor(check, { timeout: 3000 });
/** Long enough for the camera to look at the picture a few times. */
const aWhile = () => new Promise((later) => setTimeout(later, 800));

let stops: (() => void)[] = [];
afterEach(() => {
	stops.forEach((stop) => stop());
	stops = [];
	detected.codes = [];
	detected.fail = false;
	vi.clearAllMocks();
});

function started(options?: Parameters<typeof setUp>[0]) {
	const set = setUp(options);
	stops.push(set.camera.stop);
	return set;
}

describe('createCodeCamera', () => {
	test('hands a code on once, beeps and flashes green, and keeps the screen on', async () => {
		detected.codes = [qr('code-1')];
		const { camera, taken } = started();
		await waitFor(() => expect(taken).toEqual([{ text: 'code-1', format: 'qr_code' }]));
		expect(sounds.success).toHaveBeenCalledOnce();
		expect(camera.flash).toBe('success');
		expect(wakeLock.hold).toHaveBeenCalled();
		await aWhile();
		// still held up: nothing new
		expect(taken).toHaveLength(1);
	});

	test('takes the same code again once it left the picture', async () => {
		detected.codes = [qr('code-1')];
		const { taken } = started();
		await waitFor(() => expect(taken).toHaveLength(1));
		detected.codes = [];
		await aWhile();
		detected.codes = [qr('code-1')];
		await waitFor(() => expect(taken).toHaveLength(2));
	});

	test('sounds low and flashes red for a refused code, once', async () => {
		detected.codes = [qr('foreign')];
		const { camera, taken } = started({ outcome: async () => 'refused' });
		await waitFor(() => expect(sounds.problem).toHaveBeenCalledOnce());
		expect(camera.flash).toBe('problem');
		expect(sounds.success).not.toHaveBeenCalled();
		await aWhile();
		expect(taken).toHaveLength(1);
	});

	test('tells nothing of a code answered by hand meanwhile', async () => {
		detected.codes = [qr('code-1')];
		const { taken } = started({ outcome: async () => undefined });
		await waitFor(() => expect(taken).toHaveLength(1));
		expect(sounds.success).not.toHaveBeenCalled();
		expect(sounds.problem).not.toHaveBeenCalled();
	});

	test('passes the picture over while a code is handled', async () => {
		detected.codes = [qr('code-1')];
		let handling = true;
		const { taken } = started({ paused: () => handling });
		await aWhile();
		expect(taken).toEqual([]);
		handling = false;
		await waitFor(() => expect(taken).toHaveLength(1));
	});

	test('tells of a problem found later by sound and flash', () => {
		const { camera } = started();
		camera.warn();
		expect(sounds.problem).toHaveBeenCalledOnce();
		expect(camera.flash).toBe('problem');
	});

	test('reports a failing detector once and keeps looking', async () => {
		detected.fail = true;
		const { taken, failures } = started();
		await aWhile();
		expect(failures).toHaveLength(1);
		detected.fail = false;
		detected.codes = [qr('code-1')];
		await waitFor(() => expect(taken).toHaveLength(1));
	});

	test('stops looking, lets the screen go dark and stops listening for taps', async () => {
		const stopListening = vi.fn();
		sounds.unlockOnGestures.mockReturnValueOnce(stopListening);
		const { camera, taken } = setUp();
		camera.stop();
		detected.codes = [qr('code-1')];
		await aWhile();
		expect(taken).toEqual([]);
		expect(wakeLock.release).toHaveBeenCalled();
		expect(stopListening).toHaveBeenCalled();
		expect(camera.flash).toBeUndefined();
	});
});
