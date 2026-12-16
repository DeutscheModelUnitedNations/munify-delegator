import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', async () => ({ db: {}, schema: await import('#api/db/schema/index') }));
vi.mock('#api/pubsub', () => ({}));
const linkedAccounts = new Map<string, string[]>();
vi.mock('#api/handlers/possibleDuplicate/possibleDuplicateService', () => ({
	scanUserForDuplicatesInBackground: () => {},
	confirmedAccountsOf: async () => linkedAccounts
}));

const { countConferenceParticipations, profileArgsSchema } = await import('./userService');
const { db } = await import('#api/db/db');

describe('profileArgsSchema', () => {
	it('writes only the fields given, and null keeps what a profile always has', () => {
		const parsed = profileArgsSchema.parse({
			id: 'u',
			givenName: 'Anna',
			familyName: null,
			gender: null,
			apartment: null,
			pronouns: 'sie/ihr'
		});
		expect(parsed).toEqual({
			id: 'u',
			changes: {
				givenName: 'Anna',
				familyName: undefined,
				birthday: undefined,
				apartment: null,
				gender: undefined,
				pronouns: 'sie/ihr',
				foodPreference: undefined,
				emergencyContacts: undefined,
				wantsToReceiveGeneralInformation: undefined,
				wantsJoinTeamInformation: undefined,
				phone: undefined
			}
		});
	});

	it('turns an address into its columns, with the country as alpha-3', () => {
		const parsed = profileArgsSchema.parse({
			id: 'u',
			address: {
				countryCode: 'DE',
				streetAddress: 'Hauptstraße 1',
				postalCode: '10115',
				locality: 'Berlin'
			}
		});
		expect(parsed.changes).toMatchObject({
			street: 'Hauptstraße 1',
			zip: '10115',
			city: 'Berlin',
			region: null,
			country: 'DEU'
		});
	});

	it('refuses an unknown country and what the profile form refuses', () => {
		expect(
			profileArgsSchema.safeParse({
				id: 'u',
				address: { countryCode: 'XX', streetAddress: 'Somewhere 1' }
			}).success
		).toBe(false);
		expect(profileArgsSchema.safeParse({ id: 'u', emergencyContacts: '1' }).success).toBe(false);
		expect(profileArgsSchema.safeParse({ id: 'u', givenName: '' }).success).toBe(false);
	});
});

describe('countConferenceParticipations', () => {
	type Row = { userId: string; conferenceId: string };
	/** Answers the participation queries with `results`, in the order they are asked. */
	function fakeRows(results: Row[][], linked: Record<string, string[]> = {}) {
		const answers = [...results];
		linkedAccounts.clear();
		for (const [id, others] of Object.entries(linked)) linkedAccounts.set(id, others);
		Object.assign(db, {
			select: () => {
				const chain = {
					from: () => chain,
					innerJoin: () => chain,
					where: () => chain,
					groupBy: async () => answers.shift() ?? []
				};
				return chain;
			}
		});
	}
	const rows = (userId: string, ...conferenceIds: string[]) =>
		conferenceIds.map((conferenceId) => ({ userId, conferenceId }));

	it('adds the seated delegation memberships and single participations per user', async () => {
		fakeRows([[...rows('u', 'c1', 'c2'), ...rows('v', 'c1')], rows('u', 'c3')]);
		expect(await countConferenceParticipations(['u', 'v'])).toEqual(
			new Map([
				['u', 3],
				['v', 1]
			])
		);
	});

	it('adds the supervisions of seated people', async () => {
		fakeRows([rows('u', 'c1'), [], rows('s', 'c1', 'c2')]);
		expect(await countConferenceParticipations(['u', 's'])).toEqual(
			new Map([
				['u', 1],
				['s', 2]
			])
		);
	});

	it('counts a user without a seat as none', async () => {
		fakeRows([[], rows('u', 'c1', 'c2', 'c3', 'c4')]);
		expect(await countConferenceParticipations(['u', 'w'])).toEqual(
			new Map([
				['u', 4],
				['w', 0]
			])
		);
	});

	it('counts the conferences of accounts confirmed to be the same person, each once', async () => {
		fakeRows(
			[[...rows('u', 'c1'), ...rows('old', 'c1', 'c2')], rows('older', 'c3'), rows('v', 'c4')],
			{ u: ['old', 'older'] }
		);
		expect(await countConferenceParticipations(['u', 'v'])).toEqual(
			new Map([
				['u', 3],
				['v', 1]
			])
		);
	});

	it('asks nothing for no users', async () => {
		fakeRows([]);
		expect(await countConferenceParticipations([])).toEqual(new Map());
	});
});
