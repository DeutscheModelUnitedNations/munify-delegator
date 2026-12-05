import { CombinedError } from '@urql/core';
import { GraphQLError } from 'graphql';
import { describe, expect, test, vi } from 'vitest';
import type { CameraPage } from '#lib/components/scanner/pageCamera.svelte';
import { logger } from '#lib/logger';
import {
	logSummary,
	nameOfUser,
	storedLog,
	takeCameraPage,
	unreadPhotoEntry,
	type CameraLogEntry
} from './cameraIntake';

const { keepScan, queryUser } = vi.hoisted(() => ({ keepScan: vi.fn(), queryUser: vi.fn() }));
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { query: { user: queryUser } } }));
vi.mock('#lib/components/postal/uploadScan', () => ({ keepScan }));
vi.mock('#lib/components/scanner/scanAcceptance', () => ({
	userIdOfCode: (code: string) => code.split('/')[0]
}));
vi.mock('#lib/paperScan/readScan', () => ({ fieldsOfCode: () => ['sheetGuardian1Signature'] }));

const pageOf = (readings: CameraPage['readings']): CameraPage => ({
	code: 'ada/1',
	readings,
	file: { name: 'camera.jpg', type: 'image/jpeg', bytes: new Uint8Array([1, 2, 3]) }
});
const signed = [{ field: 'sheetGuardian1Signature' as const, state: 'yes' as const }];
const take = (readings: CameraPage['readings']) =>
	takeCameraPage({ page: pageOf(readings), conferenceId: 'conference' });

describe('takeCameraPage', () => {
	test("keeps the page as the person's scan from the camera, with nothing to look at", async () => {
		keepScan.mockResolvedValue('stored');
		expect(await take(signed)).toEqual({ userId: 'ada', outcome: 'stored', newProblem: false });
		expect(keepScan).toHaveBeenCalledWith({
			source: 'CAMERA',
			conferenceId: 'conference',
			args: {
				userId: 'ada',
				page: { page: 1, code: 'ada/1', fields: ['sheetGuardian1Signature'], readings: signed },
				contentKey: expect.stringMatching(/^[0-9a-f]{64}:1$/),
				file: pageOf(signed).file
			}
		});
	});

	test('takes a page scanned before as nothing to look at', async () => {
		keepScan.mockResolvedValue('known');
		expect(await take(signed)).toMatchObject({ outcome: 'known', newProblem: false });
	});

	test('lists unclear fields, which the camera told of itself', async () => {
		keepScan.mockResolvedValue('stored');
		const taken = await take([{ field: 'sheetGuardian1Signature', state: 'unclear' }]);
		expect(taken).toMatchObject({ outcome: 'stored', newProblem: false });
		expect(taken.problem).toBeTruthy();
		expect((await take(null)).problem).toBeTruthy();
	});

	test('has the camera tell of an earlier scan that says more', async () => {
		keepScan.mockResolvedValue('differs');
		const taken = await take(signed);
		expect(taken).toMatchObject({ outcome: 'differs', newProblem: true });
		expect(taken.problem).toBeTruthy();
	});

	test("has the camera tell why the page was not kept, in the API's words", async () => {
		const refused = new GraphQLError('Nicht für diese Konferenz angemeldet', {
			extensions: { code: 'NOT_FOUND' }
		});
		const failure = new CombinedError({ graphQLErrors: [refused] });
		keepScan.mockImplementation(async () => {
			throw failure;
		});
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
		expect(await take(signed)).toEqual({
			userId: 'ada',
			outcome: 'failed',
			problem: 'Nicht für diese Konferenz angemeldet',
			newProblem: true
		});
		expect(warn).toHaveBeenCalledWith('Keeping a photographed page failed', failure);
	});
});

describe('nameOfUser', () => {
	test('lists a person by their name, else by their id', async () => {
		queryUser.mockResolvedValueOnce({ givenName: 'Ada', familyName: 'Lovelace' });
		expect(await nameOfUser('ada')).toBe('Ada Lovelace');
		queryUser.mockResolvedValueOnce(null);
		expect(await nameOfUser('ada')).toBe('ada');
		queryUser.mockImplementationOnce(async () => {
			throw new Error('offline');
		});
		expect(await nameOfUser('ada')).toBe('ada');
	});
});

describe('unreadPhotoEntry', () => {
	test("lists a photo that came to no page as nobody's, not stored, with why", () => {
		expect(unreadPhotoEntry({ id: 3, problem: 'Another conference' })).toEqual({
			id: 3,
			name: 'Nicht zugeordnete Seite',
			outcome: 'failed',
			problem: 'Another conference',
			newProblem: false
		});
	});
});

const line = (entry: Partial<CameraLogEntry> & Pick<CameraLogEntry, 'id'>): CameraLogEntry => ({
	name: 'Ada',
	userId: 'ada',
	outcome: 'stored',
	newProblem: false,
	...entry
});

describe('storedLog', () => {
	test('keeps the lines the browser kept', () => {
		const lines = [line({ id: 2 }), unreadPhotoEntry({ id: 1, problem: 'No code' })];
		expect(storedLog(JSON.parse(JSON.stringify(lines)))).toEqual(lines);
	});

	test('drops what is no line, and starts empty without a list', () => {
		expect(storedLog([line({ id: 1 }), { id: 2 }, null, 'x'])).toEqual([line({ id: 1 })]);
		expect(storedLog([{ ...line({ id: 1 }), outcome: 'lost' }])).toEqual([]);
		expect(storedLog(undefined)).toEqual([]);
		expect(storedLog({ id: 1 })).toEqual([]);
	});
});

describe('logSummary', () => {
	test('counts the pages stored, there already, and to look at', () => {
		expect(
			logSummary([
				line({ id: 1 }),
				line({ id: 2, outcome: 'replaced' }),
				line({ id: 3, outcome: 'known' }),
				line({ id: 4, outcome: 'stored', problem: 'Unclear' }),
				unreadPhotoEntry({ id: 5, problem: 'No code' })
			])
		).toEqual({ pages: 5, stored: 2, known: 1, problems: 2 });
	});

	test('is all zeros for an empty list', () => {
		expect(logSummary([])).toEqual({ pages: 0, stored: 0, known: 0, problems: 0 });
	});
});
