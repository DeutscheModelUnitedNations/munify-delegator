import { describe, expect, test } from 'vitest';
import {
	toWaitingListRow,
	waitingListPositions,
	type WaitingListSourceEntry
} from './waitingListRows';

const entry: WaitingListSourceEntry = {
	id: 'w1',
	user: {
		id: 'u1',
		givenName: 'Ada',
		familyName: 'Lovelace',
		email: 'ada@example.org',
		phone: '0123',
		city: 'London',
		birthday: new Date('2008-03-20T00:00:00Z'),
		conferenceParticipationsCount: 2
	},
	school: { name: 'School' },
	experience: 'Some',
	motivation: 'Lots',
	requests: 'None',
	hidden: false,
	createdAt: '2026-01-02T03:04:05.000Z',
	rejectedApplication: true,
	applicationEvaluation: 4,
	applicationReviewNote: 'Strong, no seat left'
};

const bare: WaitingListSourceEntry = {
	id: 'w2',
	user: {
		id: 'u2',
		givenName: 'Alan',
		familyName: 'Turing',
		email: 'alan@example.org',
		phone: null,
		conferenceParticipationsCount: 0
	},
	hidden: true,
	createdAt: new Date('2026-01-03T00:00:00Z'),
	rejectedApplication: false
};

describe('toWaitingListRow', () => {
	test('maps every column and computes the age at the conference', () => {
		expect(toWaitingListRow({ entry, startConference: new Date('2026-03-19T00:00:00Z') })).toEqual({
			id: 'w1',
			userId: 'u1',
			createdAt: new Date('2026-01-02T03:04:05.000Z'),
			rejectedApplication: true,
			applicationEvaluation: 4,
			applicationReviewNote: 'Strong, no seat left',
			position: undefined,
			assignedAt: null,
			seated: false,
			family_name: 'Lovelace',
			given_name: 'Ada',
			email: 'ada@example.org',
			phone: '0123',
			birthday: new Date('2008-03-20T00:00:00Z'),
			conferenceAge: 17,
			participationCount: 2,
			city: 'London',
			school: 'School',
			motivation: 'Lots',
			experience: 'Some',
			requests: 'None',
			hidden: false
		});
	});

	test('takes the place on the list and the date a seat was given', () => {
		const positions = waitingListPositions([
			{ id: 'w0', rejectedApplication: false },
			{ id: 'w1', rejectedApplication: false }
		]);
		expect(toWaitingListRow({ entry, startConference: null, positions }).position).toBe(2);
		expect(
			toWaitingListRow({ entry: bare, startConference: null, positions }).position
		).toBeUndefined();
		expect(
			toWaitingListRow({
				entry: { ...bare, assignedAt: '2026-02-01T10:00:00.000Z' },
				startConference: null
			}).assignedAt
		).toEqual(new Date('2026-02-01T10:00:00.000Z'));
		expect(
			toWaitingListRow({
				entry: { ...bare, assignedAt: '2026-02-01T10:00:00.000Z' },
				startConference: null
			}).seated
		).toBe(true);
	});

	test('has no age without a conference start', () => {
		expect(toWaitingListRow({ entry, startConference: undefined }).conferenceAge).toBeUndefined();
		expect(toWaitingListRow({ entry, startConference: null }).conferenceAge).toBeUndefined();
	});

	test('fills missing optional fields with null and has no age without a birthday', () => {
		expect(toWaitingListRow({ entry: bare, startConference: '2026-03-19' })).toMatchObject({
			phone: null,
			city: null,
			school: null,
			motivation: null,
			experience: null,
			requests: null,
			applicationEvaluation: null,
			applicationReviewNote: null,
			conferenceAge: undefined,
			hidden: true
		});
	});
});

describe('waitingListPositions', () => {
	test('puts rejected applicants first, each group in list order', () => {
		const positions = waitingListPositions([
			{ id: 'late1', rejectedApplication: false },
			{ id: 'rejected1', rejectedApplication: true },
			{ id: 'late2', rejectedApplication: false },
			{ id: 'rejected2', rejectedApplication: true }
		]);
		expect([...positions]).toEqual([
			['rejected1', 1],
			['rejected2', 2],
			['late1', 3],
			['late2', 4]
		]);
	});
});
