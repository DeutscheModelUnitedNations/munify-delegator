import { describe, expect, test, vi } from 'vitest';

// Nothing fills the app's variables in under vitest, and validating them refuses the empty set.
vi.mock('$app/env/private', () => ({ DATABASE_URL: '', REDIS_URL: undefined }));
vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ waitingListEntryPubsub: {} }));
vi.mock('#api/handlers/school/schoolService', () => ({ resolveSchoolChoice: vi.fn() }));
vi.mock('#lib/paraglide/messages', () => ({
	m: {
		waitingListNotOpen: () => 'not open',
		waitingListAlreadyOn: () => 'already on',
		waitingListAfterAssignmentRelease: () => 'after release',
		waitingListAlreadyAccepted: () => 'already accepted'
	}
}));

const { waitingListRefusal } = await import('./waitingListEntryService');

const deadline = new Date('2026-03-01T12:00:00Z');
const afterGrace = Date.parse('2026-03-01T12:30:01Z');
const inGrace = Date.parse('2026-03-01T12:15:00Z');

type State = 'PRE' | 'PARTICIPANT_REGISTRATION' | 'PREPARATION' | 'ACTIVE' | 'POST';

/** The message the waiting list refuses with, or undefined when it takes the caller. */
function refusal({
	state = 'PARTICIPANT_REGISTRATION',
	assignmentReleased = false,
	alreadyOnList = false,
	registrations = [],
	now = afterGrace
}: {
	state?: State;
	assignmentReleased?: boolean;
	alreadyOnList?: boolean;
	registrations?: { assignedRoleId: string | null; applied: boolean }[];
	now?: number;
}) {
	return waitingListRefusal({
		conference: {
			state,
			assignmentReleased,
			applicationDeadline: deadline,
			registrationDeadlineGracePeriodMinutes: 30
		},
		alreadyOnList,
		registrations,
		now
	})?.();
}

const unsent = { assignedRoleId: null, applied: false };
const sent = { assignedRoleId: null, applied: true };
const seated = { assignedRoleId: 'role', applied: true };

describe('waitingListRefusal', () => {
	test('takes people without a registration once applications close', () => {
		expect(refusal({})).toBeUndefined();
	});

	test('stays closed while applications are still taken, grace period included', () => {
		expect(refusal({ now: inGrace })).toBe('not open');
		expect(refusal({ now: Date.parse('2026-02-01T00:00:00Z') })).toBe('not open');
	});

	test.each(['PRE', 'ACTIVE', 'POST'] satisfies State[])('is closed in %s', (state) => {
		expect(refusal({ state })).toBe('not open');
	});

	test('takes an application that was never sent, before and after the assignment', () => {
		expect(refusal({ registrations: [unsent] })).toBeUndefined();
		expect(refusal({ state: 'PREPARATION', registrations: [unsent] })).toBeUndefined();
		expect(
			refusal({ state: 'PREPARATION', assignmentReleased: true, registrations: [unsent] })
		).toBeUndefined();
	});

	test('keeps applicants waiting until their outcome shows, seat or not', () => {
		// The registration stage shows the selection even once the team released the assignment.
		for (const registration of [sent, seated]) {
			expect(refusal({ registrations: [registration] })).toBe('after release');
			expect(refusal({ registrations: [registration], assignmentReleased: true })).toBe(
				'after release'
			);
			expect(refusal({ state: 'PREPARATION', registrations: [registration] })).toBe(
				'after release'
			);
		}
		expect(refusal({ registrations: [unsent, sent] })).toBe('after release');
	});

	test('takes rejected applicants and refuses seated ones once the assignment is released', () => {
		const released = { state: 'PREPARATION', assignmentReleased: true } as const;
		expect(refusal({ ...released, registrations: [sent] })).toBeUndefined();
		expect(refusal({ ...released, registrations: [seated] })).toBe('already accepted');
		expect(refusal({ ...released, registrations: [sent, seated] })).toBe('already accepted');
	});

	test('keeps a role without a sent application secret until the outcome shows', () => {
		const unsentWithRole = { assignedRoleId: 'role', applied: false };
		expect(refusal({ registrations: [unsentWithRole] })).toBe('after release');
		expect(refusal({ state: 'PREPARATION', registrations: [unsentWithRole] })).toBe(
			'after release'
		);
		expect(
			refusal({ state: 'PREPARATION', assignmentReleased: true, registrations: [unsentWithRole] })
		).toBe('already accepted');
	});

	test('refuses a second entry', () => {
		expect(refusal({ alreadyOnList: true })).toBe('already on');
	});
});
