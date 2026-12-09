import { afterEach, describe, expect, test, vi } from 'vitest';
import { contentDisposition } from '#api/services/fileResponse';
import { createStorage, filePurpose, objectKey } from './storageClient';

describe('objectKey', () => {
	test('groups objects by conference and purpose', () => {
		expect(
			objectKey({
				conferenceId: 'c1',
				purpose: filePurpose({ kind: 'conference', field: 'logo' }),
				uniqueId: 'f1'
			})
		).toBe('conferences/c1/conference/logo/f1');
	});
});

describe('presignDownload', () => {
	const storage = createStorage({
		endpoint: 'http://s3.test/bucket',
		accessKeyId: 'key',
		secretAccessKey: 'secret',
		region: 'us-east-1'
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	test('hands out the same URL for hours, so browsers can cache the file', async () => {
		vi.useFakeTimers({ now: new Date('2026-10-14T10:00:00Z') });
		const first = await storage.presignDownload({ key: 'conferences/c1/conference/logo/f1' });
		vi.setSystemTime(new Date('2026-10-14T15:00:00Z'));
		expect(await storage.presignDownload({ key: 'conferences/c1/conference/logo/f1' })).toBe(first);

		vi.setSystemTime(new Date('2026-10-14T16:00:01Z'));
		expect(await storage.presignDownload({ key: 'conferences/c1/conference/logo/f1' })).not.toBe(
			first
		);
	});

	test('names the file when asked', async () => {
		const url = new URL(await storage.presignDownload({ key: 'k', fileName: 'Résolution 1.pdf' }));
		expect(url.searchParams.get('response-content-disposition')).toBe(
			contentDisposition({ fileName: 'Résolution 1.pdf' })
		);
	});
});
