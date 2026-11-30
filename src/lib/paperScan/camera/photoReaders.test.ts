import { afterEach, describe, expect, test, vi } from 'vitest';
import type { PhotoReading } from './pageReaderProtocol';
import { createPhotoReaders } from './photoReaders';

const { started } = vi.hoisted(() => ({
	started: [] as {
		read: ReturnType<typeof vi.fn<(image: unknown) => Promise<PhotoReading>>>;
		close: ReturnType<typeof vi.fn>;
		answer: (photo: PhotoReading) => void;
	}[]
}));

vi.mock('./pageReader', () => ({
	createPageReader: () => {
		// answers given before the photo arrives wait for it
		const asked: ((photo: PhotoReading) => void)[] = [];
		const answered: PhotoReading[] = [];
		const reader = {
			read: vi.fn((_image: unknown) => {
				const early = answered.shift();
				return early
					? Promise.resolve(early)
					: new Promise<PhotoReading>((resolve) => asked.push(resolve));
			}),
			close: vi.fn(),
			answer(photo: PhotoReading) {
				const waiting = asked.shift();
				if (waiting) waiting(photo);
				else answered.push(photo);
			}
		};
		started.push(reader);
		return reader;
	}
}));

const photo = (text: string): PhotoReading => ({ codes: [{ text, readings: [] }] });
const blob = () => new Blob([]);

afterEach(() => {
	started.length = 0;
});

describe('createPhotoReaders', () => {
	test('reads up to its size at once, starting readers only as needed', async () => {
		const readers = createPhotoReaders(2);
		const first = readers.read({ image: blob() });
		expect(started).toHaveLength(1);
		const second = readers.read({ image: blob() });
		const third = readers.read({ image: blob() });
		expect(started).toHaveLength(2);
		await vi.waitFor(() =>
			expect(started.map(({ read }) => read.mock.calls.length)).toEqual([1, 1])
		);
		// the third waits for a free reader, and takes the one done first
		started[1].answer(photo('second'));
		await expect(second).resolves.toEqual(photo('second'));
		await vi.waitFor(() => expect(started[1].read).toHaveBeenCalledTimes(2));
		started[1].answer(photo('third'));
		started[0].answer(photo('first'));
		await expect(third).resolves.toEqual(photo('third'));
		await expect(first).resolves.toEqual(photo('first'));
		expect(started).toHaveLength(2);
	});

	test('reuses an idle reader rather than starting another', async () => {
		const readers = createPhotoReaders(3);
		const first = readers.read({ image: blob() });
		started[0].answer(photo('first'));
		await first;
		void readers.read({ image: blob() });
		expect(started).toHaveLength(1);
		await vi.waitFor(() => expect(started[0].read).toHaveBeenCalledTimes(2));
	});

	test('fails what waits once closed, and stops the readers', async () => {
		const readers = createPhotoReaders(1);
		void readers.read({ image: blob() });
		const waiting = readers.read({ image: blob() });
		readers.close();
		await expect(waiting).rejects.toThrow();
		expect(started[0].close).toHaveBeenCalled();
	});
});
