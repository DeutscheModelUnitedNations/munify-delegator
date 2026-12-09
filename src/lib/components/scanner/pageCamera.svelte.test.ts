import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Aim } from '#lib/paperScan/camera/aim';
import type { PhotoReading } from '#lib/paperScan/camera/pageReaderProtocol';
import type { FieldReading } from '#lib/paperScan/readPaper';
import {
	createPageCamera,
	MOST_WAITING,
	type CameraPage,
	type CodeVerdict
} from './pageCamera.svelte';

const { reader, sounds } = vi.hoisted(() => ({
	reader: {
		aim: vi.fn<(asked: { image: unknown; thorough: boolean }) => Promise<Aim>>(),
		read: vi.fn<(image: unknown) => Promise<PhotoReading>>(),
		close: vi.fn()
	},
	sounds: {
		unlock: vi.fn(),
		unlockOnGestures: vi.fn(() => vi.fn()),
		success: vi.fn(),
		problem: vi.fn(),
		unlocked: true
	}
}));

vi.mock('#lib/paperScan/camera/pageReader', () => ({ createPageReader: () => reader }));
vi.mock('./camera', () => ({
	previewPicture: async () => 'preview',
	takePhoto: async () => 'photo'
}));
vi.mock('./scanSounds', () => ({ createScanSounds: () => sounds }));
vi.mock('./wakeLock', () => ({ createWakeLock: () => ({ hold: vi.fn(), release: vi.fn() }) }));
vi.mock('#lib/signedCode/signedCode', () => ({
	looksLikeSignedCode: (text: string) => text.startsWith('signed:')
}));

/** A page lying still in the middle of the picture, moved down by `shift`. */
const pageAt = (shift = 0): Aim => ({
	width: 1000,
	height: 1000,
	dark: false,
	marks: [
		{ corner: 0, at: { x: 0.1, y: 0.1 + shift } },
		{ corner: 1, at: { x: 0.9, y: 0.1 + shift } },
		{ corner: 2, at: { x: 0.9, y: 0.9 + shift } },
		{ corner: 3, at: { x: 0.1, y: 0.9 + shift } }
	]
});

const signed: FieldReading[] = [{ field: 'sheetGuardian1Signature', state: 'yes' }];
const unclear: FieldReading[] = [{ field: 'sheetGuardian1Signature', state: 'unclear' }];
const photoOf = (readings: FieldReading[] | null, text = 'signed:page'): PhotoReading => ({
	codes: [{ text, readings }],
	file: { bytes: new Uint8Array([1, 2, 3]), type: 'image/jpeg' }
});

const accepting = async (text: string): Promise<CodeVerdict> => ({
	code: text.slice('signed:'.length),
	userId: 'ada'
});

function setUp({
	accept = accepting,
	keep = async () => undefined
}: {
	accept?: (text: string) => Promise<CodeVerdict>;
	keep?: (page: CameraPage) => Promise<string | undefined>;
} = {}) {
	const pages: CameraPage[] = [];
	const problems: string[] = [];
	const video = document.createElement('video');
	Object.defineProperty(video, 'readyState', { value: HTMLMediaElement.HAVE_ENOUGH_DATA });
	const camera = createPageCamera({
		video: () => video,
		accept,
		onPage: (page) => {
			pages.push(page);
			return keep(page);
		},
		onProblem: (message) => problems.push(message),
		onFailed: vi.fn()
	});
	camera.start();
	return { camera, pages, problems };
}

const waitFor = (check: () => void) => vi.waitFor(check, { timeout: 5000 });

/** A read that answers only once `settle` is called. */
function heldRead(photo: PhotoReading) {
	const { promise, resolve } = Promise.withResolvers<PhotoReading>();
	return { held: promise, settle: () => resolve(photo) };
}

beforeEach(() => reader.aim.mockResolvedValue(pageAt()));
afterEach(() => vi.clearAllMocks());

describe('createPageCamera', () => {
	test('photographs a page lying still once, beeps, reads it, and waits for the next', async () => {
		reader.read.mockResolvedValue(photoOf(signed));
		const { camera, pages } = setUp();
		await waitFor(() => expect(pages).toHaveLength(1));
		expect(pages[0]).toMatchObject({
			code: 'page',
			readings: signed,
			file: { type: 'image/jpeg' }
		});
		expect(sounds.success).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(camera.hint).toEqual({ kind: 'nextPage' }));
		expect(reader.read).toHaveBeenCalledTimes(1);
		expect(sounds.problem).not.toHaveBeenCalled();
		camera.stop();
	});

	test('evens the light out of every other picture only while no page is in view', async () => {
		reader.aim.mockResolvedValue({ width: 1000, height: 1000, dark: false, marks: [] });
		const { camera } = setUp();
		await waitFor(() => expect(reader.aim.mock.calls.length).toBeGreaterThanOrEqual(4));
		reader.aim.mockResolvedValue(pageAt());
		await waitFor(() => expect(sounds.success).toHaveBeenCalledTimes(1));
		camera.stop();
		const thorough = reader.aim.mock.calls.map(([asked]) => asked.thorough);
		expect(thorough.slice(0, 4)).toEqual([true, false, true, false]);
		// once a page is in view, every picture is
		const seen = thorough.findLastIndex((value) => !value);
		expect(thorough.slice(seen + 2).every(Boolean)).toBe(true);
	});

	test('beeps once the photo is taken, before it is read', async () => {
		const { held, settle } = heldRead(photoOf(signed));
		reader.read.mockReturnValue(held);
		const { camera, pages } = setUp();
		await waitFor(() => expect(sounds.success).toHaveBeenCalledTimes(1));
		expect(camera.flash).toBe('success');
		expect(camera.waiting).toBe(1);
		expect(pages).toHaveLength(0);
		settle();
		await waitFor(() => expect(pages).toHaveLength(1));
		expect(camera.waiting).toBe(0);
		camera.stop();
	});

	test('photographs and reads the next page while the one before is still read', async () => {
		Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8, configurable: true });
		const first = heldRead(photoOf(signed, 'signed:first'));
		reader.read.mockReturnValueOnce(first.held).mockResolvedValue(photoOf(signed, 'signed:second'));
		const { camera, pages } = setUp();
		await waitFor(() => expect(sounds.success).toHaveBeenCalledTimes(1));
		reader.aim.mockResolvedValue(pageAt(0.08));
		await waitFor(() => expect(sounds.success).toHaveBeenCalledTimes(2));
		// by a second reader, without waiting for the first
		await waitFor(() => expect(reader.read).toHaveBeenCalledTimes(2));
		expect(camera.waiting).toBe(2);
		expect(pages).toHaveLength(0);
		first.settle();
		// in the order they were taken
		await waitFor(() => expect(pages.map(({ code }) => code)).toEqual(['first', 'second']));
		camera.stop();
	});

	test('waits for the reader once enough photos are waiting', async () => {
		const reads = Array.from({ length: MOST_WAITING + 1 }, () => heldRead(photoOf(signed)));
		for (const { held } of reads) reader.read.mockReturnValueOnce(held);
		const { camera } = setUp();
		for (let page = 1; page <= MOST_WAITING; page++) {
			await waitFor(() => expect(sounds.success).toHaveBeenCalledTimes(page));
			reader.aim.mockResolvedValue(pageAt(page % 2 === 1 ? 0.08 : 0));
		}
		await waitFor(() => expect(camera.hint).toEqual({ kind: 'reading' }));
		expect(camera.waiting).toBe(MOST_WAITING);
		expect(sounds.success).toHaveBeenCalledTimes(MOST_WAITING);
		for (const { settle } of reads) settle();
		await waitFor(() => expect(sounds.success).toHaveBeenCalledTimes(MOST_WAITING + 1));
		camera.stop();
	});

	test('takes the same page nudged for nothing new', async () => {
		reader.read.mockResolvedValue(photoOf(signed));
		const { camera, pages } = setUp();
		await waitFor(() => expect(pages).toHaveLength(1));
		reader.aim.mockResolvedValue(pageAt(0.08));
		await waitFor(() => expect(reader.read).toHaveBeenCalledTimes(2));
		await waitFor(() => expect(camera.waiting).toBe(0));
		expect(pages).toHaveLength(1);
		camera.stop();
	});

	test('keeps a page with unclear fields, sounds, and goes on', async () => {
		reader.read
			.mockResolvedValueOnce(photoOf(unclear, 'signed:first'))
			.mockResolvedValue(photoOf(signed, 'signed:second'));
		const { camera, pages } = setUp();
		await waitFor(() => expect(pages).toHaveLength(1));
		expect(pages[0].readings).toEqual(unclear);
		expect(sounds.problem).toHaveBeenCalledTimes(1);
		expect(camera.flash).toBe('problem');
		reader.aim.mockResolvedValue(pageAt(0.08));
		await waitFor(() => expect(pages.map(({ code }) => code)).toEqual(['first', 'second']));
		camera.stop();
	});

	test('takes a page read unclearly again when photographed again', async () => {
		reader.read.mockResolvedValueOnce(photoOf(unclear)).mockResolvedValue(photoOf(signed));
		const { camera, pages } = setUp();
		await waitFor(() => expect(pages).toHaveLength(1));
		reader.aim.mockResolvedValue(pageAt(0.08));
		await waitFor(() => expect(pages).toHaveLength(2));
		expect(pages[1].readings).toEqual(signed);
		camera.stop();
	});

	test('sounds when the page could not be kept', async () => {
		reader.read.mockResolvedValue(photoOf(signed));
		const { camera } = setUp({ keep: async () => 'Not registered' });
		await waitFor(() => expect(sounds.problem).toHaveBeenCalledTimes(1));
		expect(sounds.success).toHaveBeenCalledTimes(1);
		camera.stop();
	});

	test('tells of a photo without a readable code, and goes on', async () => {
		reader.read.mockResolvedValue({ codes: [] });
		const { camera, pages, problems } = setUp();
		await waitFor(() => expect(problems).toHaveLength(1));
		expect(pages).toHaveLength(0);
		expect(sounds.problem).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(camera.hint).toEqual({ kind: 'nextPage' }));
		camera.stop();
	});

	test('tells of a refused code', async () => {
		reader.read.mockResolvedValue(photoOf(signed));
		const accept = vi.fn(async (): Promise<CodeVerdict> => ({ refused: 'Another conference' }));
		const { camera, pages, problems } = setUp({ accept });
		await waitFor(() => expect(problems).toEqual(['Another conference']));
		expect(pages).toHaveLength(0);
		camera.stop();
	});

	test('tells of a photo the reader failed on', async () => {
		reader.read.mockRejectedValue(new Error('broken'));
		const { camera, problems } = setUp();
		await waitFor(() => expect(problems).toHaveLength(1));
		expect(camera.waiting).toBe(0);
		camera.stop();
	});

	test('stops the readers when stopped', () => {
		const { camera } = setUp();
		camera.stop();
		expect(reader.close).toHaveBeenCalled();
		expect(camera.waiting).toBe(0);
	});
});
