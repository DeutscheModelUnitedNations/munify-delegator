import {
	S3_ACCESS_KEY_ID,
	S3_ENDPOINT,
	S3_PUBLIC_ENDPOINT,
	S3_REGION,
	S3_SECRET_ACCESS_KEY
} from '$app/env/private';
import { apiError } from '#api/services/errors';
import { db, schema } from '#api/db/db';
import { storedFilePubsub } from '#api/pubsub';
import { nanoid } from '#lib/helpers/nanoid';
import { m } from '#lib/paraglide/messages';
import { downloadLifetimeOf, type UploadRequest } from './fileSources';
import { createStorage, objectKey, userObjectKey, type Storage } from './storageClient';

let instance: Storage | undefined;

/** The app's bucket. Built on first use, so analysing the app during `vite build` needs no S3. */
function storage(): Storage {
	instance ??= createStorage({
		endpoint: S3_ENDPOINT,
		publicEndpoint: S3_PUBLIC_ENDPOINT,
		accessKeyId: S3_ACCESS_KEY_ID,
		secretAccessKey: S3_SECRET_ACCESS_KEY,
		region: S3_REGION
	});
	return instance;
}

/**
 * A presigned URL serving the file straight from the bucket, named as it was uploaded, living as
 * long as its purpose allows (`downloadLifetimeOf`). Who may have it is decided before: the
 * `storedFile` read rules, which follow the row holding the file.
 */
export function downloadUrl(file: { key: string; fileName: string | null; purpose: string }) {
	return storage().presignDownload({
		key: file.key,
		fileName: file.fileName ?? undefined,
		lifetime: downloadLifetimeOf(file.purpose)
	});
}

/** The download URL (`downloadUrl`) of a stored file by id, or null for none or one that is gone. */
export async function downloadUrlOf(fileId: string | null) {
	if (!fileId) return null;
	const file = await db.query.storedFile.findFirst({
		where: { id: fileId },
		columns: { key: true, fileName: true, purpose: true }
	});
	return file ? downloadUrl(file) : null;
}

/**
 * Records an upload of a file for the field `source` of a row of the conference, as uploaded by
 * `uploaderId`, and returns its id. The browser then PUTs the bytes to the file's `uploadUrl`.
 * Nothing points at the file until a mutation claims it; one that never is gets removed by the
 * cleanup job. Its type and size were checked against `source` already (`uploadArgsSchema`).
 */
export async function requestUpload({
	request: { conferenceId, source, file },
	uploaderId
}: {
	request: UploadRequest;
	uploaderId: string;
}) {
	const id = nanoid();
	const key = objectKey({ conferenceId, purpose: source.purpose, uniqueId: id });
	await db.insert(schema.storedFile).values({
		id,
		key,
		purpose: source.purpose,
		...file,
		uploadedById: uploaderId
	});
	storedFilePubsub.created();

	return id;
}

/**
 * Stores a file the server made or received itself (a resolution the link rendered, a scan), for a
 * conference or a person, without an uploader, and returns its id. The object goes first: a row whose object is missing would hand out a dead URL,
 * while an object without a row is removed by the cleanup job.
 */
export async function storeGeneratedFile({
	purpose,
	fileName,
	mimeType,
	bytes,
	...owner
}: {
	purpose: string;
	fileName: string;
	mimeType: string;
	bytes: Uint8Array;
} & ({ conferenceId: string } | { userId: string })) {
	const id = nanoid();
	const key =
		'userId' in owner
			? userObjectKey({ userId: owner.userId, purpose, uniqueId: id })
			: objectKey({ conferenceId: owner.conferenceId, purpose, uniqueId: id });
	await storage().put({ key, bytes, mimeType });
	await db
		.insert(schema.storedFile)
		.values({ id, key, purpose, fileName, mimeType, size: bytes.byteLength });
	storedFilePubsub.created();
	return id;
}

/**
 * Stores something as it comes in, of any size, that is no stored file: whoever asks keeps its key, and
 * deletes it (`deleteObject`). Answers the key and how large it was.
 */
export async function storeStream({
	userId,
	purpose,
	mimeType,
	body
}: {
	userId: string;
	purpose: string;
	mimeType: string;
	body: AsyncIterable<Uint8Array>;
}) {
	const key = userObjectKey({ userId, purpose, uniqueId: nanoid() });
	return { key, size: await storage().putStream({ key, mimeType, body }) };
}

/** Part of an object. */
export function readObjectRange(range: { key: string; from: number; to: number }) {
	return storage().readRange(range);
}

/** Deletes an object that is no stored file. */
export async function deleteObject(key: string) {
	await storage().delete([key]);
}

/** A stored file's bytes, or null when the bucket has none under its key. */
export async function readStoredFile(key: string) {
	const bytes = await storage().read(key);
	return bytes && new Uint8Array(bytes);
}

/**
 * Where the browser PUTs the file, or null once something has been uploaded under its key: a
 * stored file never changes after it arrived, which the download URLs and browsers' caches rely
 * on, so reading the row again must not hand out a way to overwrite it.
 */
export async function pendingUploadUrl(file: { key: string; mimeType: string; size: number }) {
	if ((await storage().sizeOf(file.key)) !== undefined) return null;
	return storage().presignUpload({ key: file.key, file });
}

/**
 * Refuses a file that has not arrived in the bucket in full. Passes `null` (clear the field) and
 * `undefined` (leave it alone) through, so it wraps a mutation argument as it is.
 *
 * Whether the caller may store the file where the mutation puts it is `assertCanClaimFile`'s
 * business; call that first.
 */
export async function ensureUploadComplete<V extends string | null | undefined>(
	fileId: V
): Promise<V> {
	if (fileId === null || fileId === undefined) return fileId;
	const file = await db.query.storedFile.findFirst({
		where: { id: fileId },
		columns: { key: true, size: true }
	});
	if (!file) throw apiError({ code: 'INVALID_INPUT', message: m.fileUploadNotUsable() });
	if ((await storage().sizeOf(file.key)) !== file.size) {
		throw apiError({ code: 'CONFLICT', message: m.fileUploadIncomplete() });
	}
	return fileId;
}
