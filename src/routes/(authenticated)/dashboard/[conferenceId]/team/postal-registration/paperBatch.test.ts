import { describe, expect, test } from 'vitest';
import type { PersonPages } from '#lib/paperScan/intake/people';
import { oncePerPerson, personReport, withResult, type PersonResult } from './paperBatch';

const result = (changes: Partial<PersonResult>): PersonResult => ({
	userId: 'ada',
	name: 'Ada',
	pages: 1,
	unreadable: 0,
	missing: false,
	stored: 1,
	replaced: 0,
	known: 0,
	...changes
});

describe('withResult', () => {
	test('adds a line per person', () => {
		const people = withResult({ people: [result({})], result: result({ userId: 'bob' }) });
		expect(people.map(({ userId }) => userId)).toEqual(['ada', 'bob']);
	});

	test("adds up a person's files, keeping an error", () => {
		const first = result({ pages: 2, unreadable: 1, error: 'offline' });
		const second = result({ stored: 0, known: 1 });
		expect(withResult({ people: [first], result: second })).toEqual([
			result({
				pages: 3,
				unreadable: 1,
				stored: 1,
				known: 1,
				error: 'offline'
			})
		]);
	});
});

describe('personReport', () => {
	const person: PersonPages = {
		conferenceId: 'conf',
		userId: 'ada',
		pages: [
			{
				page: 1,
				code: 'A',
				fields: [],
				readings: [
					{ field: 'sheetGuardian1PlaceDate', state: 'yes' },
					{ field: 'sheetGuardian1Signature', state: 'yes' }
				]
			},
			{ page: 2, code: 'B', fields: [], readings: null }
		]
	};
	const row = { user: { givenName: 'Ada', familyName: 'Lovelace' } };

	test('tells what became of the pages, and which could not be read', () => {
		const report = personReport({
			person,
			row,
			kept: [{ outcome: 'replaced' }, { outcome: 'known' }]
		});
		expect(report).toMatchObject({
			pages: 2,
			unreadable: 1,
			missing: false,
			stored: 0,
			replaced: 1,
			known: 1
		});
		expect(report.name).toContain('Ada');
	});

	test('tells why a page could not be saved', () => {
		const report = personReport({
			person,
			row,
			kept: [{ outcome: 'failed', error: 'offline' }, { outcome: 'stored' }]
		});
		expect(report).toMatchObject({ error: 'offline', stored: 1 });
	});

	test('tells what was read of somebody not registered, by their id', () => {
		expect(personReport({ person, row: undefined, kept: [] })).toMatchObject({
			name: 'ada',
			missing: true
		});
	});
});

test('oncePerPerson asks for each person once', async () => {
	const asked: string[] = [];
	const ask = oncePerPerson(async ({ userId }) => {
		asked.push(userId);
		return `${userId}'s row`;
	});
	expect([await ask({ userId: 'ada' }), await ask({ userId: 'bob' })]).toEqual([
		"ada's row",
		"bob's row"
	]);
	expect(await ask({ userId: 'ada' })).toBe("ada's row");
	expect(asked).toEqual(['ada', 'bob']);
});
