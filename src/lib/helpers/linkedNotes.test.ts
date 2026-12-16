import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/paraglide/messages', () => ({
	m: { linkedAccountNote: ({ name }: { name: string }) => `Linked account (${name})` }
}));

const { careNotesOf, careNotesOfPeople, linkedAccountNames, linkedAccountNotes } =
	await import('./linkedNotes');

const account = (givenName: string, familyName: string, globalNotes?: string | null) => ({
	givenName,
	familyName,
	globalNotes
});

describe('linkedAccountNotes', () => {
	it('collects the notes of the linked accounts from either side of a pair', () => {
		const notes = linkedAccountNotes({
			duplicatesAsUser: [{ candidate: account('Simón', 'Beworben', ' Ignored the team. ') }],
			duplicatesAsCandidate: [{ user: account('Simone', 'Beworben', 'Late twice.') }]
		});
		expect(notes).toEqual([
			{ name: 'Simón Beworben', note: 'Ignored the team.' },
			{ name: 'Simone Beworben', note: 'Late twice.' }
		]);
	});

	it('skips linked accounts without a note', () => {
		expect(
			linkedAccountNotes({
				duplicatesAsUser: [{ candidate: account('A', 'B', '  ') }, { candidate: account('C', 'D') }]
			})
		).toEqual([]);
	});
});

describe('linkedAccountNames', () => {
	it('names the linked accounts from either side of a pair, with or without a note', () => {
		expect(
			linkedAccountNames({
				duplicatesAsUser: [{ candidate: account('Simón', 'Beworben') }],
				duplicatesAsCandidate: [{ user: account('Simone', 'Beworben', 'Late twice.') }]
			})
		).toEqual(['Simón Beworben', 'Simone Beworben']);
	});

	it('is empty without confirmed pairs', () => {
		expect(linkedAccountNames({ globalNotes: 'x' })).toEqual([]);
	});
});

describe('careNotesOf', () => {
	it('is undefined for a person nobody noted anything about', () => {
		expect(careNotesOf({ globalNotes: ' ' })).toBeUndefined();
		expect(careNotesOf({})).toBeUndefined();
	});

	it('is the own note alone, or the linked notes alone', () => {
		expect(careNotesOf({ globalNotes: 'Own.' })).toBe('Own.');
		expect(
			careNotesOf({ duplicatesAsCandidate: [{ user: account('Old', 'Account', 'Before.') }] })
		).toBe('Linked account (Old Account)\nBefore.');
	});

	it('puts the own note first, then each linked one', () => {
		expect(
			careNotesOf({
				globalNotes: 'Own.',
				duplicatesAsUser: [{ candidate: account('Old', 'One', 'First.') }],
				duplicatesAsCandidate: [{ user: account('Old', 'Two', 'Second.') }]
			})
		).toBe('Own.\n\nLinked account (Old One)\nFirst.\n\nLinked account (Old Two)\nSecond.');
	});
});

describe('careNotesOfPeople', () => {
	it("is one person's notes as they are", () => {
		expect(careNotesOfPeople([account('A', 'B', 'Late.')])).toBe('Late.');
	});

	it('puts each noted person of a group under their name, with their linked notes', () => {
		expect(
			careNotesOfPeople([
				account('A', 'B', 'Late.'),
				account('C', 'D'),
				{
					...account('E', 'F'),
					duplicatesAsUser: [{ candidate: account('Old', 'F', 'Rude.') }]
				}
			])
		).toBe('A B:\nLate.\n\nE F:\nLinked account (Old F)\nRude.');
	});

	it('is undefined when nobody has a note', () => {
		expect(careNotesOfPeople([account('A', 'B'), account('C', 'D', ' ')])).toBeUndefined();
	});
});
