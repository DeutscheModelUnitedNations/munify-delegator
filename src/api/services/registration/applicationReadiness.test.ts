import { describe, expect, test, vi } from 'vitest';

// Nothing fills the app's variables in under vitest, and validating them refuses the empty set.
vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));

vi.mock('$app/env/public', () => ({
	PUBLIC_MAX_APPLICATION_SCHOOL_LENGTH: 100,
	PUBLIC_MAX_APPLICATION_TEXT_LENGTH: 1200
}));

const { assertApplicationReady, assertNotOnWaitingList } = await import('./applicationReadiness');

const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

/** A delegation that has filled in everything, in an open registration. */
const ready = {
	experience: 'Two conferences',
	motivation: 'Debating',
	appliedForRoles: [1, 2, 3],
	conference: {
		state: 'PARTICIPANT_REGISTRATION' as const,
		applicationDeadline: tomorrow,
		registrationDeadlineGracePeriodMinutes: 0
	}
};

describe('assertApplicationReady', () => {
	test('lets a complete application through while registration is open', () => {
		expect(() =>
			assertApplicationReady({ applicant: ready, edits: {}, minRoleApplications: 3 })
		).not.toThrow();
	});

	test.each(['PRE', 'PREPARATION', 'ACTIVE', 'POST'] as const)(
		'refuses to send an application while the conference is in %s',
		(state) => {
			expect(() =>
				assertApplicationReady({
					applicant: { ...ready, conference: { ...ready.conference, state } },
					edits: {},
					minRoleApplications: 3
				})
			).toThrow();
		}
	);

	test('refuses after the deadline, unless still within the grace period', () => {
		const late = { ...ready.conference, applicationDeadline: yesterday };
		expect(() =>
			assertApplicationReady({
				applicant: { ...ready, conference: late },
				edits: {},
				minRoleApplications: 3
			})
		).toThrow();
		expect(() =>
			assertApplicationReady({
				applicant: {
					...ready,
					conference: { ...late, registrationDeadlineGracePeriodMinutes: 2 * 24 * 60 }
				},
				edits: {},
				minRoleApplications: 3
			})
		).not.toThrow();
	});

	test('refuses too few role applications and missing texts', () => {
		expect(() =>
			assertApplicationReady({
				applicant: { ...ready, appliedForRoles: [1] },
				edits: {},
				minRoleApplications: 3
			})
		).toThrow();
		expect(() =>
			assertApplicationReady({
				applicant: { ...ready, motivation: null },
				edits: {},
				minRoleApplications: 3
			})
		).toThrow();
	});

	test('judges the texts with the edits of the same update applied', () => {
		expect(() =>
			assertApplicationReady({
				applicant: { ...ready, experience: null },
				edits: { experience: 'Two conferences' },
				minRoleApplications: 3
			})
		).not.toThrow();
		expect(() =>
			assertApplicationReady({
				applicant: ready,
				edits: { motivation: null },
				minRoleApplications: 3
			})
		).toThrow();
	});
});

describe('assertNotOnWaitingList', () => {
	/** A reader whose waiting list holds `entries`, recording what it was asked. */
	function readerWith(entries: { user: { givenName: string; familyName: string } }[]) {
		const findMany = vi.fn((_query: unknown) =>
			Promise.resolve(entries.map((entry, index) => ({ id: `e${index}`, ...entry })))
		);
		// TYPE-SAFETY-EXCEPTION: a stand-in for the drizzle reader, of which only this query is used
		const reader = { query: { waitingListEntry: { findMany } } } as unknown as Parameters<
			typeof assertNotOnWaitingList
		>[0]['reader'];
		return { reader, findMany };
	}

	test('lets people through who do not wait', async () => {
		const { reader, findMany } = readerWith([]);
		await expect(
			assertNotOnWaitingList({ conferenceId: 'c', userIds: ['u1', 'u2'], reader })
		).resolves.toBeUndefined();
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: { conferenceId: 'c', userId: { in: ['u1', 'u2'] }, assignedAt: { isNull: true } }
			})
		);
	});

	test('refuses with the names of everyone who waits', async () => {
		const { reader } = readerWith([
			{ user: { givenName: 'Ada', familyName: 'Lovelace' } },
			{ user: { givenName: 'Alan', familyName: 'Turing' } }
		]);
		await expect(
			assertNotOnWaitingList({ conferenceId: 'c', userIds: ['u1', 'u2'], reader })
		).rejects.toThrow(/Ada Lovelace, Alan Turing/);
	});

	test('asks nothing for nobody', async () => {
		const { reader, findMany } = readerWith([]);
		await assertNotOnWaitingList({ conferenceId: 'c', userIds: [], reader });
		expect(findMany).not.toHaveBeenCalled();
	});
});
