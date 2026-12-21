import { describe, expect, test, vi } from 'vitest';

vi.mock('#lib/paraglide/messages', () => ({
	m: {
		registrationClosed: () => 'closed',
		vacancies: () => 'vacancies',
		longWaitingList: () => 'long list',
		shortWaitingList: () => 'short list',
		waitingList: () => 'waiting list'
	}
}));

import type { RegistrationStatus } from './registrationStatus';

const { getRegistrationStatus, registrationStatusLight } = await import('./registrationStatus');

const now = Date.parse('2026-03-01T12:00:00Z');
const later = new Date('2026-04-01T12:00:00Z');
const earlier = new Date('2026-02-01T12:00:00Z');

/** The status of a conference in `state` with the deadline at `applicationDeadline`, right now. */
function statusOf({
	state,
	applicationDeadline,
	graceMinutes = 30,
	at = now
}: {
	state: 'PRE' | 'PARTICIPANT_REGISTRATION' | 'PREPARATION' | 'ACTIVE' | 'POST';
	applicationDeadline: Date;
	graceMinutes?: number;
	at?: number;
}) {
	return getRegistrationStatus({
		conference: {
			state,
			applicationDeadline,
			registrationDeadlineGracePeriodMinutes: graceMinutes
		},
		now: at
	});
}

describe('getRegistrationStatus', () => {
	test('is not yet open before the registration', () => {
		expect(statusOf({ state: 'PRE', applicationDeadline: later })).toBe('NOT_YET_OPEN');
	});

	test('is open during the registration until the deadline', () => {
		expect(statusOf({ state: 'PARTICIPANT_REGISTRATION', applicationDeadline: later })).toBe(
			'OPEN'
		);
		expect(
			statusOf({ state: 'PARTICIPANT_REGISTRATION', applicationDeadline: new Date(now) })
		).toBe('OPEN');
	});

	test('reads closed at the advertised deadline while the grace period runs', () => {
		const deadline = new Date(now - 10 * 60_000);
		expect(statusOf({ state: 'PARTICIPANT_REGISTRATION', applicationDeadline: deadline })).toBe(
			'CLOSED'
		);
	});

	test('sends people to the waiting list once the grace period is over', () => {
		expect(statusOf({ state: 'PARTICIPANT_REGISTRATION', applicationDeadline: earlier })).toBe(
			'WAITING_LIST'
		);
		const justNow = new Date(now - 1000);
		expect(
			statusOf({
				state: 'PARTICIPANT_REGISTRATION',
				applicationDeadline: justNow,
				graceMinutes: 0
			})
		).toBe('WAITING_LIST');
	});

	test('sends people to the waiting list during the preparation', () => {
		expect(statusOf({ state: 'PREPARATION', applicationDeadline: earlier })).toBe('WAITING_LIST');
		expect(statusOf({ state: 'PREPARATION', applicationDeadline: later })).toBe('WAITING_LIST');
	});

	test('is closed once the conference runs or is over', () => {
		expect(statusOf({ state: 'ACTIVE', applicationDeadline: later })).toBe('CLOSED');
		expect(statusOf({ state: 'POST', applicationDeadline: earlier })).toBe('CLOSED');
	});
});

describe('registrationStatusLight', () => {
	test('blinks green while the registration is open', () => {
		expect(
			registrationStatusLight({ registrationStatus: 'OPEN', waitingListStatus: 'LONG_LIST' })
		).toEqual({
			color: 'success',
			blink: true
		});
	});

	test('shows red for every status without a way in', () => {
		const closed: RegistrationStatus[] = ['CLOSED', 'NOT_YET_OPEN'];
		for (const status of closed) {
			expect(
				registrationStatusLight({ registrationStatus: status, waitingListStatus: 'VACANCIES' })
			).toEqual({
				color: 'error',
				blink: false,
				tooltip: 'closed'
			});
		}
	});

	test('tells how long the waiting list is, blinking while seats are free', () => {
		expect(
			registrationStatusLight({
				registrationStatus: 'WAITING_LIST',
				waitingListStatus: 'VACANCIES'
			})
		).toEqual({
			color: 'warning',
			blink: true,
			tooltip: 'vacancies'
		});
		expect(
			registrationStatusLight({
				registrationStatus: 'WAITING_LIST',
				waitingListStatus: 'LONG_LIST'
			})
		).toEqual({
			color: 'warning',
			blink: false,
			tooltip: 'long list'
		});
		expect(
			registrationStatusLight({
				registrationStatus: 'WAITING_LIST',
				waitingListStatus: 'SHORT_LIST'
			})
		).toEqual({
			color: 'warning',
			blink: false,
			tooltip: 'short list'
		});
	});

	test('names only the waiting list while its length is not known yet', () => {
		expect(
			registrationStatusLight({ registrationStatus: 'WAITING_LIST', waitingListStatus: undefined })
		).toEqual({ color: 'warning', blink: false, tooltip: 'waiting list' });
	});
});
