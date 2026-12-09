import { describe, expect, it } from 'vitest';
import {
	documentColumns,
	printable,
	progressCounts,
	sendable,
	sheetProgressOf,
	studentProgressRows,
	undoable,
	unfinished,
	type StatusEntry,
	type SupervisedStudent
} from './studentProgress';

const NOW = new Date('2026-12-09T12:00:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

const student = (
	id: string,
	overrides: Partial<SupervisedStudent['participant']> = {},
	name: Partial<SupervisedStudent> = {}
): SupervisedStudent => ({
	userId: `user-${id}`,
	givenName: id,
	familyName: 'Muster',
	role: undefined,
	...name,
	participant: {
		id,
		postalSentAt: null,
		postalSentById: null,
		postalArrivedAt: null,
		guardianSheets: [],
		...overrides
	}
});

const entry = (
	participantId: string,
	documentId: string,
	status: StatusEntry['status'],
	guardiansSign = false
): StatusEntry => ({ participantId, documentId, status, guardiansSign });

const sheet = (
	overrides: Partial<SupervisedStudent['participant']['guardianSheets'][number]> = {}
) => ({
	id: 'sheet',
	supersededAt: null,
	downloadedAt: null,
	downloadedById: null,
	...overrides
});

describe('sheetProgressOf', () => {
	const of = (entries: StatusEntry[], current?: ReturnType<typeof sheet>) =>
		sheetProgressOf({ entries, sheet: current, student: 'user-a', viewer: 'me' });

	it('needs no sheet when no document asks the guardians', () => {
		expect(of([entry('a', 'x', 'OPEN')])).toEqual({ state: 'NOT_NEEDED' });
	});

	it('waits for the student’s own signatures, then for the guardians’ names', () => {
		expect(of([entry('a', 'x', 'AWAITING_GUARDIAN', true), entry('a', 'y', 'OPEN', true)])).toEqual(
			{ state: 'SIGN_FIRST' }
		);
		expect(of([entry('a', 'x', 'AWAITING_GUARDIAN', true)])).toEqual({ state: 'NAMES_MISSING' });
	});

	it('is ready to print once issued, and says who printed it first', () => {
		const awaiting = [entry('a', 'x', 'AWAITING_GUARDIAN', true)];
		expect(of(awaiting, sheet())).toEqual({ state: 'READY', sheetId: 'sheet' });
		const downloadedAt = daysAgo(1);
		expect(of(awaiting, sheet({ downloadedAt, downloadedById: 'me' }))).toEqual({
			state: 'DOWNLOADED',
			sheetId: 'sheet',
			downloadedAt,
			by: 'YOU'
		});
		// downloads recorded before anyone but the person could download name nobody
		expect(of(awaiting, sheet({ downloadedAt }))).toMatchObject({ by: 'STUDENT' });
		expect(of(awaiting, sheet({ downloadedAt, downloadedById: 'co-supervisor' }))).toMatchObject({
			by: 'OTHER'
		});
	});

	it('is done once every guardian signature is read', () => {
		expect(of([entry('a', 'x', 'COMPLETE', true)], sheet())).toEqual({ state: 'DONE' });
	});
});

describe('studentProgressRows', () => {
	const rows = studentProgressRows({
		students: [
			student('b', {
				guardianSheets: [sheet({ id: 'old', supersededAt: daysAgo(3) }), sheet({ id: 'new' })],
				postalSentAt: daysAgo(20),
				postalSentById: 'me'
			}),
			student('a'),
			// the same person through a second supervisor registration
			student('a')
		],
		statuses: [
			entry('a', 'contract', 'IN_PROGRESS'),
			entry('a', 'media', 'NOT_REQUIRED'),
			entry('b', 'contract', 'AWAITING_GUARDIAN', true),
			entry('b', 'media', 'COMPLETE'),
			entry('other', 'contract', 'OPEN')
		],
		lostAfterDays: 14,
		viewer: 'me',
		now: NOW
	});

	it('lists each student once, by name', () => {
		expect(rows.map((row) => row.participantId)).toEqual(['a', 'b']);
	});

	it('keeps the documents published for them and sums them up', () => {
		const [a, b] = rows;
		expect([...a.documents]).toEqual([['contract', 'IN_PROGRESS']]);
		expect(a.summary).toBe('IN_PROGRESS');
		expect(b.summary).toBe('AWAITING_GUARDIAN');
	});

	it('reads the current sheet and the post', () => {
		const b = rows[1];
		expect(b.sheet).toEqual({ state: 'READY', sheetId: 'new' });
		expect(b.shipment).toBe('POSSIBLY_LOST');
		expect(b.sentBy).toBe('YOU');
		expect(rows[0].sentBy).toBeUndefined();
	});

	it('offers printing, reporting and taking back where they fit', () => {
		const [a, b] = rows;
		expect([printable(a), printable(b)]).toEqual([false, true]);
		expect([sendable(a), sendable(b)]).toEqual([false, false]);
		expect([undoable(a), undoable(b)]).toEqual([false, true]);
		expect([unfinished(a), unfinished(b)]).toEqual([true, true]);
	});

	it('counts what waits', () => {
		expect(progressCounts(rows)).toEqual({
			toSign: 1,
			problems: 0,
			namesMissing: 0,
			toPrint: 1,
			toSend: 0,
			done: 0
		});
	});
});

describe('documentColumns', () => {
	it('shows the documents any student signs, in the list’s order', () => {
		const rows = studentProgressRows({
			students: [student('a')],
			statuses: [entry('a', 'media', 'OPEN'), entry('a', 'contract', 'OPEN')],
			lostAfterDays: 14,
			viewer: 'me'
		});
		expect(
			documentColumns({
				documents: [
					{ id: 'media', sortOrder: 2 },
					{ id: 'supervisors', sortOrder: 3 },
					{ id: 'contract', sortOrder: 1 }
				],
				rows
			}).map((document) => document.id)
		).toEqual(['contract', 'media']);
	});
});
