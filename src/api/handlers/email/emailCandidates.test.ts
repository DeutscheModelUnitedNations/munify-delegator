import { describe, expect, test, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import type { EmailSnapshot } from './dueEmails';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));

const { conferenceParticipant } = await import('#api/db/schema/participants');
const { participantCandidates, teamCandidates, waitingListCandidates } =
	await import('./emailCandidates');

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-11-01T12:00:00Z');
const dialect = new PgDialect();
const render = (query: SQL) => dialect.sqlToQuery(query);

const conference: EmailSnapshot['conference'] = {
	id: 'c1',
	title: 'MUN',
	state: 'PREPARATION',
	assignmentReleased: true,
	unlockDocuments: false,
	unlockPayments: false,
	applicationDeadline: new Date(now.getTime() - 30 * DAY),
	paymentDeadline: null,
	postalDeadline: null,
	startConference: new Date(now.getTime() + 60 * DAY),
	ageOfMajority: 18,
	timezone: 'Europe/Berlin',
	certificateAvailable: false,
	chaseUrl: null
};

/** Which kinds the filter asks the log about. */
const kindsIn = (query: SQL) => {
	const { sql, params } = render(query);
	expect(sql).not.toMatch(/undefined/);
	return new Set(params.filter((param) => typeof param === 'string' && /^[A-Z_]+$/.test(param)));
};
const filter = (kinds: string[], overrides: Partial<typeof conference> = {}) =>
	participantCandidates({
		conference: { ...conference, ...overrides },
		kinds: new Set(kinds),
		now,
		row: conferenceParticipant
	});

describe('participantCandidates', () => {
	test('matches nobody when no kind asked for can be owed', () => {
		expect(render(filter([])).sql).toBe('false');
		// applications are confirmed only until the release
		expect(render(filter(['APPLICATION_SENT'])).sql).toBe('false');
		// the delegation mails only while registration is open
		expect(render(filter(['DELEGATION_CREATED', 'DELEGATION_MEMBER_JOINED'])).sql).toBe('false');
		// the unlocked mails only once unlocked
		expect(render(filter(['POSTAL_UNLOCKED', 'PAYMENT_UNLOCKED'])).sql).toBe('false');
	});

	test('asks only about the kinds the conference can owe now', () => {
		const kinds = kindsIn(
			filter(['APPLICATION_SENT', 'ASSIGNMENT_ACCEPTED', 'PAPER_REVIEWED'], {
				assignmentReleased: false
			})
		);
		expect(kinds).toEqual(new Set(['APPLICATION_SENT', 'PAPER_REVIEWED']));
	});

	test('opens the reminders only in their windows', () => {
		const soon = { startConference: new Date(now.getTime() + 5 * DAY) };
		expect(kindsIn(filter(['PHONE_READY_REMINDER'], soon))).toEqual(
			new Set(['PHONE_READY_REMINDER'])
		);
		expect(render(filter(['PHONE_READY_REMINDER'])).sql).toBe('false');
		const deadline = {
			state: 'PARTICIPANT_REGISTRATION' as const,
			assignmentReleased: false,
			applicationDeadline: new Date(now.getTime() + 2 * DAY)
		};
		const reminder = render(filter(['APPLICATION_DEADLINE_REMINDER'], deadline));
		// keyed by the deadline's day and the round, as `dueEmails` keys it: two days before the
		// deadline is the second round of a one-week window
		expect(reminder.params).toContain('2026-11-03#1');
		expect(render(filter(['APPLICATION_DEADLINE_REMINDER'])).sql).toBe('false');
	});

	test('reminds of open issues shortly before the start, while something can still be open', () => {
		const soon = { startConference: new Date(now.getTime() + 5 * DAY) };
		expect(render(filter(['OPEN_ISSUES_REMINDER'], soon)).sql).toBe('false');
		expect(kindsIn(filter(['OPEN_ISSUES_REMINDER'], { ...soon, unlockPayments: true }))).toEqual(
			new Set(['OPEN_ISSUES_REMINDER'])
		);
		expect(
			kindsIn(
				filter(['OPEN_ISSUES_REMINDER'], { ...soon, unlockPayments: true, unlockDocuments: true })
			)
		).toEqual(new Set(['OPEN_ISSUES_REMINDER']));
		expect(render(filter(['OPEN_ISSUES_REMINDER'], { unlockPayments: true })).sql).toBe('false');
	});

	test('counts the groups of a seat among the chats with unread messages', () => {
		const { sql } = render(filter(['UNREAD_MESSAGES']));
		expect(sql).toMatch(/c\.kind = 'COMMITTEE'/);
		expect(sql).toMatch(/c\.kind = 'ROLE'/);
	});

	test('gives up on a mail only after the last try', () => {
		const { sql, params } = render(filter(['PAPER_REVIEWED']));
		expect(sql).toMatch(/l\.status in \('SENT', 'SKIPPED'\)/);
		expect(params).toContain(3);
	});
});

describe('waiting list and team', () => {
	test('ask the log about their own kind', () => {
		const ids = {
			conferenceId: 'c1',
			id: conferenceParticipant.id,
			userId: conferenceParticipant.userId
		};
		expect(render(waitingListCandidates(ids)).params).toContain('WAITING_LIST_REGISTERED');
		const member = { conference, id: ids.id, userId: ids.userId };
		const welcome = teamCandidates({ ...member, kinds: new Set(['TEAM_WELCOME']) });
		expect(render(welcome).params).toContain('TEAM_WELCOME');
		// anybody on the team may have an inbox with something unread, whatever the switch says
		const unread = teamCandidates({ ...member, kinds: new Set(['UNREAD_MESSAGES']) });
		expect(render(unread).sql).toBe('true');
		// and participant care may have a report to hear of
		const reported = teamCandidates({ ...member, kinds: new Set(['CHAT_REPORTED']) });
		expect(render(reported).sql).toBe('true');
		const nothing = teamCandidates({ ...member, kinds: new Set(['PAYMENT_RECEIVED']) });
		expect(render(nothing).sql).toBe('false');
	});
});
