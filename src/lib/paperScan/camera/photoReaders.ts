import { createPageReader } from './pageReader';
import type { PhotoReading, PhotoTask } from './pageReaderProtocol';

type PageReader = ReturnType<typeof createPageReader>;

/**
 * Up to `size` page readers reading photos at once, each in a worker of its own, started once
 * needed: a phone reads a photo in seconds, slower than pages are slid under it, and has cores to
 * spare. A photo waits for a free reader; which finishes first is the caller's to put in order.
 */
export function createPhotoReaders(size: number) {
	const started: PageReader[] = [];
	const idle: PageReader[] = [];
	let waiting: { resolve: (reader: PageReader) => void; reject: (error: Error) => void }[] = [];

	function take(): Promise<PageReader> {
		const free = idle.pop();
		if (free) return Promise.resolve(free);
		if (started.length < size) {
			const reader = createPageReader();
			started.push(reader);
			return Promise.resolve(reader);
		}
		return new Promise((resolve, reject) => waiting.push({ resolve, reject }));
	}

	function give(reader: PageReader) {
		const next = waiting.shift();
		if (next) next.resolve(reader);
		else idle.push(reader);
	}

	return {
		/** A photo of a page, read (`PhotoReading`) by the next free reader. */
		async read(photo: PhotoTask): Promise<PhotoReading> {
			const reader = await take().catch((error: unknown) => {
				if (!(photo.image instanceof Blob)) photo.image.close();
				throw error;
			});
			try {
				return await reader.read(photo);
			} finally {
				give(reader);
			}
		},
		/** Stops the readers; what was asked fails. */
		close() {
			for (const reader of started) reader.close();
			started.length = 0;
			idle.length = 0;
			const failed = waiting;
			waiting = [];
			for (const { reject } of failed) reject(new Error('The page readers were closed'));
		}
	};
}
