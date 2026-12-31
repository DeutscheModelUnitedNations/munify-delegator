import { S3mini } from 's3mini';

/**
 * The S3 bucket every uploaded file lives in, through s3mini. Nothing here reads the
 * environment, so the app (`storedFileService.ts`), the dev seed and the jobs each build one from
 * their own configuration.
 */
export interface StorageConfig {
	/** The bucket's URL as the app reaches it. */
	endpoint: string;
	/** The bucket's URL as browsers reach it; presigned URLs are signed for this host. */
	publicEndpoint?: string;
	accessKeyId: string;
	secretAccessKey: string;
	region: string;
}

/** How long a browser has to start an upload it asked for. */
const UPLOAD_URL_SECONDS = 15 * 60;
/**
 * How long a download URL of a `cached` file stays valid: the pictures and handouts every reader
 * of a page sees, which the browser should keep.
 */
const DOWNLOAD_URL_SECONDS = 12 * 60 * 60;
/**
 * How long the same download URL of a `cached` file is handed out again. s3mini signs with the
 * current time, so a URL signed per request would differ every time: the browser could never cache
 * the file, and a live query would see changed data on every refetch. A URL handed out stays valid
 * for at least `DOWNLOAD_URL_SECONDS` minus this.
 */
const DOWNLOAD_URL_REUSE_SECONDS = 6 * 60 * 60;
/**
 * How long a download URL of a `brief` file stays valid: a person's scanned documents, templates,
 * resolutions, exports. Signed anew for every reader and every read, so a link copied or kept
 * stops working soon, and somebody whose access ends loses the file within minutes.
 */
const BRIEF_DOWNLOAD_URL_SECONDS = 15 * 60;

/** How a download URL may live: long and shared (`cached`) or short and per read (`brief`). */
export type DownloadLifetime = 'cached' | 'brief';
/** Past this many signed URLs, the expired ones are dropped. */
const MAX_REMEMBERED_DOWNLOADS = 10_000;

export function createStorage(config: StorageConfig) {
	const client = (endpoint: string) =>
		new S3mini({
			endpoint,
			accessKeyId: config.accessKeyId,
			secretAccessKey: config.secretAccessKey,
			region: config.region
		});
	const internal = client(config.endpoint);
	// Signing happens offline, so this one never talks to the storage itself.
	const external = config.publicEndpoint ? client(config.publicEndpoint) : internal;
	const downloads = new Map<string, { url: string; signedAt: number }>();

	function forgetExpiredDownloads(now: number) {
		if (downloads.size < MAX_REMEMBERED_DOWNLOADS) return;
		for (const [key, download] of downloads) {
			if (now - download.signedAt >= DOWNLOAD_URL_REUSE_SECONDS * 1000) downloads.delete(key);
		}
	}

	return {
		/**
		 * A URL the browser PUTs the file to. Type and length are signed, so the storage refuses
		 * anything but the file that was announced.
		 */
		presignUpload({ key, file }: { key: string; file: { mimeType: string; size: number } }) {
			return external.getPresignedUrl(
				'PUT',
				key,
				UPLOAD_URL_SECONDS,
				{},
				{
					'content-type': file.mimeType,
					'content-length': String(file.size)
				}
			);
		},

		/**
		 * A URL that serves the object, named `fileName` if given. Its type is the one the upload
		 * was signed with. Objects never change (a new upload gets a new key), so the browser may
		 * keep a `cached` one as long as the URL is handed out; a `brief` one it may not keep.
		 */
		async presignDownload({
			key,
			fileName,
			lifetime
		}: {
			key: string;
			fileName?: string;
			lifetime: DownloadLifetime;
		}) {
			if (lifetime === 'brief') {
				const query: Record<string, string> = { 'response-cache-control': 'private, no-store' };
				if (fileName) query['response-content-disposition'] = contentDisposition(fileName);
				return external.getPresignedUrl('GET', key, BRIEF_DOWNLOAD_URL_SECONDS, query);
			}
			const now = Date.now();
			const rememberedAs = `${key}\n${fileName ?? ''}`;
			const remembered = downloads.get(rememberedAs);
			if (remembered && now - remembered.signedAt < DOWNLOAD_URL_REUSE_SECONDS * 1000) {
				return remembered.url;
			}
			const query: Record<string, string> = {
				'response-cache-control': `private, max-age=${DOWNLOAD_URL_REUSE_SECONDS}, immutable`
			};
			if (fileName) query['response-content-disposition'] = contentDisposition(fileName);
			const url = await external.getPresignedUrl('GET', key, DOWNLOAD_URL_SECONDS, query);
			forgetExpiredDownloads(now);
			downloads.set(rememberedAs, { url, signedAt: now });
			return url;
		},

		/** The stored object's size, or undefined while nothing has been uploaded under `key`. */
		async sizeOf(key: string): Promise<number | undefined> {
			if (!(await internal.objectExists(key))) return undefined;
			return internal.getContentLength(key);
		},

		/** The object's bytes, or null while nothing is stored under `key`. */
		read(key: string) {
			return internal.getObjectArrayBuffer(key);
		},

		async put({ key, bytes, mimeType }: { key: string; bytes: Uint8Array; mimeType: string }) {
			await internal.putObject(key, bytes, mimeType);
		},

		/**
		 * Stores what comes in, of any size and as it comes: a part is sent while the next comes in, so two
		 * parts (16 MB) of it are in memory. Answers how much it was. What fails in between leaves nothing
		 * behind.
		 */
		async putStream({
			key,
			mimeType,
			body
		}: {
			key: string;
			mimeType: string;
			body: AsyncIterable<Uint8Array>;
		}): Promise<number> {
			let size = 0;
			let uploadId: string | undefined;
			const parts: { partNumber: number; etag: string }[] = [];
			/** The part being sent, while the next comes in. */
			let sending: Promise<void> | undefined;
			const send = (bytes: Uint8Array, partNumber: number) => {
				const id = uploadId;
				if (!id) throw new Error('No upload to send a part of');
				const sent = internal.uploadPart(key, id, bytes, partNumber).then((part) => {
					parts.push(part);
				});
				// failing, it is told when awaited; until then it is no unhandled rejection
				sent.catch(() => undefined);
				return sent;
			};
			try {
				for await (const { bytes, last } of inParts(body)) {
					size += bytes.length;
					if (last && !uploadId) {
						await internal.putObject(key, bytes, mimeType);
						return size;
					}
					uploadId ??= await internal.getMultipartUploadId(key, mimeType);
					await sending;
					sending = send(bytes, parts.length + 1);
				}
				await sending;
				if (uploadId) {
					parts.sort((a, b) => a.partNumber - b.partNumber);
					await internal.completeMultipartUpload(key, uploadId, parts);
				}
				return size;
			} catch (error) {
				await sending?.catch(() => undefined);
				if (uploadId) await internal.abortMultipartUpload(key, uploadId).catch(() => undefined);
				throw error;
			}
		},

		/** The object's bytes from `from` up to (without) `to`. Throws where they are not there. */
		async readRange({ key, from, to }: { key: string; from: number; to: number }) {
			const response = await internal.getObjectRaw(key, false, from, to);
			if (response.status !== 206) throw new Error(`Reading a part answered ${response.status}`);
			return new Uint8Array(await response.arrayBuffer());
		},

		/** Deletes the objects; a key with nothing under it counts as deleted. */
		async delete(keys: string[]) {
			if (keys.length === 0) return;
			const results = await internal.deleteObjects(keys);
			const failed = keys.filter((_, index) => !results[index]);
			if (failed.length > 0) {
				throw new Error(`Could not delete ${failed.length} objects: ${failed.join(', ')}`);
			}
		},

		/** Every object in the bucket. */
		async list(): Promise<{ key: string; lastModified: Date }[]> {
			return ((await internal.listObjects()) ?? []).map((object) => ({
				key: object.Key,
				lastModified: new Date(object.LastModified)
			}));
		}
	};
}

export type Storage = ReturnType<typeof createStorage>;

/** How much of a stream is stored at a time: S3 takes no less than 5 MB, and 10,000 parts at most. */
const PART_SIZE = 8 * 1024 * 1024;

/** A stream in parts of one size, and which is the last. */
async function* inParts(body: AsyncIterable<Uint8Array>) {
	let part = new Uint8Array(PART_SIZE);
	let filled = 0;
	for await (const chunk of body) {
		for (let at = 0; at < chunk.length;) {
			// a full one is not the last while there is more
			if (filled === PART_SIZE) {
				yield { bytes: part, last: false };
				part = new Uint8Array(PART_SIZE);
				filled = 0;
			}
			const taken = chunk.subarray(at, at + PART_SIZE - filled);
			part.set(taken, filled);
			filled += taken.length;
			at += taken.length;
		}
	}
	yield { bytes: part.subarray(0, filled), last: true };
}

/**
 * `inline` with the file's name: in full as UTF-8 (`filename*`, RFC 6266), and as plain ASCII for
 * clients that only read `filename` (accents dropped, anything else outside it becomes `_`).
 */
export function contentDisposition(fileName: string) {
	const ascii = fileName
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^\w .-]/g, '_');
	// RFC 5987 allows fewer characters unescaped than `encodeURIComponent` leaves alone.
	const utf8 = encodeURIComponent(fileName).replace(
		/['()*!]/g,
		(char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
	);
	return `inline; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

/** What a `stored_file` row records as its purpose (`conference/logo`), see `FILE_SOURCES`. */
export function filePurpose({ kind, field }: { kind: string; field: string }) {
	return `${kind}/${field}`;
}

/**
 * Where an upload goes: grouped by conference and purpose, so the bucket stays browsable, and
 * ending in a fresh id, so a new upload never overwrites an object a link still points at.
 */
export function objectKey({
	conferenceId,
	purpose,
	uniqueId
}: {
	conferenceId: string;
	purpose: string;
	uniqueId: string;
}) {
	return `conferences/${conferenceId}/${purpose}/${uniqueId}`;
}

/** Where a file goes that belongs to a person, not (yet) to a conference. */
export function userObjectKey({
	userId,
	purpose,
	uniqueId
}: {
	userId: string;
	purpose: string;
	uniqueId: string;
}) {
	return `users/${userId}/${purpose}/${uniqueId}`;
}
