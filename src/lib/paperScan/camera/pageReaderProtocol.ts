import type { ReadPage } from '../intake/pages';
import type { Aim } from './aim';

/** A photo to read, and what the preview showed of its page just before it was taken. */
export type PhotoTask = { image: Blob | ImageBitmap; seen?: Aim };

/**
 * What the page reader (`pageReader.worker.ts`) is asked: to aim by a small picture (`thorough`, see
 * `aimAt`), or to read a photo.
 */
export type PageReaderTask =
	{ kind: 'aim'; image: ImageBitmap; thorough: boolean } | ({ kind: 'read' } & PhotoTask);

export type PageReaderRequest = PageReaderTask & { id: number };

/**
 * A photo of a page, read: its codes, unchecked, with what each says of the fields (`null`: not
 * readable in it), and, where one of them is a signed code, the photo as it is kept, upright.
 */
export interface PhotoReading {
	codes: ReadPage['codes'];
	file?: { bytes: Uint8Array<ArrayBuffer>; type: 'image/jpeg' };
}

export type PageReaderResponse = { id: number } & (
	| { kind: 'aim'; aim: Aim }
	| { kind: 'read'; photo: PhotoReading }
	| { kind: 'failed'; error: string }
);
