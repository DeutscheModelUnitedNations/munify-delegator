import { describe, expect, test } from 'vitest';
import {
	dueEmails,
	type EmailSnapshot,
	type SnapshotPerson,
	type SnapshotReview,
	type SnapshotSurvey,
	type SnapshotTeamMember,
	type SnapshotUnreadMessage,
	type SnapshotWaitingEntry
} from './dueEmails';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-11-01T12:00:00Z');
const france = {
	id: 'role-fra',
	kind: 'NATION' as const,
	name: null,
	nationAlpha3Code: 'FRA'
};

let counter = 0;
/** A membership of a delegation of its own, unless `id` names a shared one. */
function membership(
	overrides: Partial<NonNullable<SnapshotPerson['delegation']>> & { applied: boolean }
): NonNullable<SnapshotPerson['delegation']> {
	counter++;
	return {
		id: `d${counter}`,
		entryCode: `CODE${counter}`,
		isHeadDelegate: true,
		joinedAt: new Date(now.getTime() - 10 * DAY),
		role: null,
		committee: null,
		committeeId: null,
		...overrides
	};
}

function person(overrides: Partial<SnapshotPerson> = {}): SnapshotPerson {
	counter++;
	return {
		participantId: `p${counter}`,
		user: {
			id: `u${counter}`,
			email: `u${counter}@example.org`,
			givenName: 'Ada',
			familyName: 'Lovelace',
			locale: 'de',
			birthday: new Date('2000-01-01')
		},
		paymentStatus: 'PENDING',
		didAttend: false,
		delegation: null,
		single: null,
		supervisor: null,
		seatedFromWaitingList: null,
		supervisorIds: [],
		...overrides
	};
}

function snapshot(
	people: SnapshotPerson[],
	conference: Partial<EmailSnapshot['conference']> = {},
	reviews: SnapshotReview[] = [],
	surveys: SnapshotSurvey[] = [],
	team: SnapshotTeamMember[] = [],
	waitingList: SnapshotWaitingEntry[] = [],
	neighbours: SnapshotPerson[] = []
): EmailSnapshot {
	return {
		conference: {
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
			chaseUrl: null,
			...conference
		},
		people,
		neighbours,
		team,
		reviews,
		surveys,
		waitingList,
		unreadMessages: [],
		openReports: [],
		announcementMails: []
	};
}

const kindsOf = (snap: EmailSnapshot, at = now) =>
	dueEmails({ snapshot: snap, now: at }).map(
		(email) => `${email.kind}:${email.recipient.id}:${email.subjectKey}`
	);
/** Only the mails of `kinds`. */
const onlyKinds = ({
	snap,
	kinds,
	at = now
}: {
	snap: EmailSnapshot;
	kinds: readonly string[];
	at?: Date;
}) => kindsOf(snap, at).filter((key) => kinds.some((kind) => key.startsWith(`${kind}:`)));

const seated = () =>
	person({
		delegation: membership({ applied: true, role: france, committee: 'GV', committeeId: 'c-gv' })
	});
const rejected = () =>
	person({
		delegation: membership({ applied: true, role: null, committee: null, committeeId: null })
	});
const unsent = () =>
	person({
		delegation: membership({ applied: false, role: null, committee: null, committeeId: null })
	});

describe('the assignment result', () => {
	test('accepts the seated and rejects who applied without a seat, once released', () => {
		const a = seated();
		const b = rejected();
		const c = unsent();
		expect(kindsOf(snapshot([a, b, c]))).toEqual([
			`ASSIGNMENT_ACCEPTED:${a.user.id}:role-fra`,
			`ASSIGNMENT_REJECTED:${b.user.id}:rejected`
		]);
	});

	test('says nothing before the release', () => {
		const snap = snapshot([seated(), rejected()], { assignmentReleased: false });
		expect(onlyKinds({ snap, kinds: ['ASSIGNMENT_ACCEPTED', 'ASSIGNMENT_REJECTED'] })).toEqual([]);
	});

	test('tells someone seated from the waiting list that, instead of a plain acceptance', () => {
		const a = person({
			single: { applied: true, role: { ...france, id: 'press', kind: 'CUSTOM' } },
			seatedFromWaitingList: { entryId: 'w1' }
		});
		expect(kindsOf(snapshot([a]))).toEqual([`WAITING_LIST_SEATED:${a.user.id}:w1`]);
	});

	test('sums up for a supervisor whose people applied, and names each new student once', () => {
		const a = seated();
		const b = rejected();
		const supervisor = person({
			supervisor: { plansOwnAttendance: false, studentIds: [a.participantId, b.participantId] }
		});
		const emails = dueEmails({ snapshot: snapshot([a, b, supervisor]), now }).filter(
			(email) => email.person === supervisor
		);
		expect(emails.map((email) => email.kind)).toEqual([
			'SUPERVISOR_ASSIGNMENT_SUMMARY',
			'SUPERVISOR_STUDENT_LINKED',
			'SUPERVISOR_STUDENT_LINKED'
		]);
		expect(emails[0].students).toEqual([a, b]);
	});
});

describe('paperwork and payment', () => {
	test('asks only the accepted with something open, once unlocked', () => {
		const open = person({ ...seated(), documents: 'OPEN' });
		const done = person({ ...seated(), paymentStatus: 'DONE', documents: 'COMPLETE' });
		const kinds = kindsOf(
			snapshot([open, done, rejected()], { unlockDocuments: true, unlockPayments: true })
		);
		expect(kinds).toContain(`POSTAL_UNLOCKED:${open.user.id}:postal`);
		expect(kinds).toContain(`PAYMENT_UNLOCKED:${open.user.id}:payment`);
		expect(
			kinds.filter((kind) => kind.includes(done.user.id) && kind.includes('UNLOCKED'))
		).toEqual([]);
		expect(kinds).toContain(`POSTAL_RECEIVED:${done.user.id}:postal`);
		expect(kinds).toContain(`PAYMENT_RECEIVED:${done.user.id}:payment`);
	});

	test('unlocks no documents for someone no document asks', () => {
		const adult = person({ ...seated(), documents: 'NOT_REQUIRED' });
		const kinds = kindsOf(snapshot([adult], { unlockDocuments: true, unlockPayments: true }));
		expect(kinds.filter((kind) => kind.startsWith('POSTAL_'))).toEqual([]);
		expect(kinds).toContain(`PAYMENT_UNLOCKED:${adult.user.id}:payment`);
	});

	test('tells of a problem with the documents or the payment', () => {
		const problem = person({
			...seated(),
			user: { ...seated().user, id: 'problem' },
			paymentStatus: 'PROBLEM',
			documents: 'PROBLEM'
		});
		const kinds = kindsOf(snapshot([problem]));
		expect(kinds).toContain('PAPERWORK_PROBLEM:problem:documents');
		expect(kinds).toContain('PAPERWORK_PROBLEM:problem:paymentStatus');
		expect(kinds).not.toContain('POSTAL_RECEIVED:problem:postal');
	});

	test('asks for no documents while the conference published none', () => {
		const open = seated();
		const kinds = kindsOf(snapshot([open], { unlockDocuments: true }));
		expect(kinds.filter((kind) => kind.startsWith('POSTAL'))).toEqual([]);
	});

	test('counts a supervisor who comes along with a seated student as accepted', () => {
		const student = seated();
		const along = person({
			supervisor: { plansOwnAttendance: true, studentIds: [student.participantId] }
		});
		const home = person({
			supervisor: { plansOwnAttendance: false, studentIds: [student.participantId] }
		});
		const kinds = kindsOf(snapshot([student, along, home], { unlockPayments: true }));
		expect(kinds).toContain(`PAYMENT_UNLOCKED:${along.user.id}:payment`);
		expect(kinds).not.toContain(`PAYMENT_UNLOCKED:${home.user.id}:payment`);
	});
});

describe('reminders', () => {
	test('reminds unsent applications every few days in the last week of the application phase', () => {
		const a = unsent();
		const sent = person({
			delegation: membership({ applied: true, role: null, committee: null, committeeId: null })
		});
		const deadline = new Date(now.getTime() + 7 * DAY);
		const snap = snapshot([a, sent], {
			state: 'PARTICIPANT_REGISTRATION',
			assignmentReleased: false,
			applicationDeadline: deadline
		});
		const kinds = ['APPLICATION_DEADLINE_REMINDER'];
		const key = `APPLICATION_DEADLINE_REMINDER:${a.user.id}:${deadline.toISOString().slice(0, 10)}`;
		// the first round keeps the key the single reminder had; each later round has its own
		expect(onlyKinds({ snap, kinds })).toEqual([key]);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() + 2 * DAY) })).toEqual([key]);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() + 3 * DAY) })).toEqual([`${key}#1`]);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() + 6 * DAY) })).toEqual([`${key}#2`]);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() - DAY) })).toEqual([]);
	});

	test('reminds of the payment deadline whoever has not paid nor reported a transfer lately', () => {
		const open = seated();
		const paid = { ...seated(), paymentStatus: 'DONE' as const };
		const reported = { ...seated(), transferReportedAt: new Date(now.getTime() - DAY) };
		const deadline = new Date(now.getTime() + 14 * DAY);
		const snap = snapshot([open, paid, reported], {
			unlockPayments: true,
			paymentDeadline: deadline
		});
		const kinds = ['PAYMENT_DEADLINE_REMINDER'];
		expect(onlyKinds({ snap, kinds })).toEqual([
			`PAYMENT_DEADLINE_REMINDER:${open.user.id}:${deadline.toISOString().slice(0, 10)}`
		]);
		// a transfer reported a week ago and not arrived may be lost: reminded again
		const sixDaysOn = new Date(now.getTime() + 5 * DAY);
		expect(onlyKinds({ snap, kinds, at: sixDaysOn })).toHaveLength(1);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() + 6 * DAY) })).toEqual(
			[open, reported].map(
				(p) => `PAYMENT_DEADLINE_REMINDER:${p.user.id}:${deadline.toISOString().slice(0, 10)}#2`
			)
		);
		// not before its window, not after the deadline
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() - DAY) })).toEqual([]);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() + 15 * DAY) })).toEqual([]);
	});

	test('reads the documents once the conference published some', () => {
		const toSign = { ...seated(), documents: 'OPEN' as const };
		const signed = { ...seated(), documents: 'COMPLETE' as const };
		const sheetOwed = { ...seated(), documents: 'AWAITING_GUARDIAN' as const };
		const sheetPosted = {
			...seated(),
			documents: 'AWAITING_GUARDIAN' as const,
			postalSentAt: new Date(now.getTime() - DAY)
		};
		const deadline = new Date(now.getTime() + 14 * DAY);
		const snap = snapshot([toSign, signed, sheetOwed, sheetPosted], {
			unlockDocuments: true,
			postalLostAfterDays: 14,
			postalDeadline: deadline
		});
		const key = deadline.toISOString().slice(0, 10);
		expect(onlyKinds({ snap, kinds: ['POSTAL_DEADLINE_REMINDER'] })).toEqual(
			[toSign, sheetOwed].map((p) => `POSTAL_DEADLINE_REMINDER:${p.user.id}:${key}`)
		);
		expect(onlyKinds({ snap, kinds: ['POSTAL_RECEIVED'] })).toEqual([
			`POSTAL_RECEIVED:${signed.user.id}:postal`
		]);
	});

	test('reminds of the postal deadline whoever still owes documents, not while they are posted', () => {
		const sheet = 'AWAITING_GUARDIAN' as const;
		const open = { ...seated(), documents: sheet };
		const posted = { ...seated(), documents: sheet, postalSentAt: new Date(now.getTime() - DAY) };
		const lost = {
			...seated(),
			documents: sheet,
			postalSentAt: new Date(now.getTime() - 20 * DAY)
		};
		const done = { ...seated(), documents: 'COMPLETE' as const };
		const deadline = new Date(now.getTime() + 14 * DAY);
		const snap = snapshot([open, posted, lost, done], {
			unlockDocuments: true,
			postalLostAfterDays: 14,
			postalDeadline: deadline
		});
		const kinds = ['POSTAL_DEADLINE_REMINDER'];
		const key = deadline.toISOString().slice(0, 10);
		expect(onlyKinds({ snap, kinds })).toEqual(
			[open, lost].map((p) => `POSTAL_DEADLINE_REMINDER:${p.user.id}:${key}`)
		);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() + 3 * DAY) })).toContain(
			`POSTAL_DEADLINE_REMINDER:${open.user.id}:${key}#1`
		);
		// not without a deadline, nor while postal registration is locked, nor after the deadline
		expect(onlyKinds({ snap: snapshot([open], { unlockDocuments: true }), kinds })).toEqual([]);
		expect(onlyKinds({ snap: snapshot([open], { postalDeadline: deadline }), kinds })).toEqual([]);
		expect(onlyKinds({ snap, kinds, at: new Date(now.getTime() + 15 * DAY) })).toEqual([]);
	});

	test('reminds of no payment deadline without one or while payments are locked', () => {
		const open = seated();
		const kinds = ['PAYMENT_DEADLINE_REMINDER'];
		const deadline = new Date(now.getTime() + 3 * DAY);
		expect(onlyKinds({ snap: snapshot([open], { unlockPayments: true }), kinds })).toEqual([]);
		expect(
			onlyKinds({
				snap: snapshot([open], { unlockPayments: false, paymentDeadline: deadline }),
				kinds
			})
		).toEqual([]);
	});

	test('reminds open issues from three weeks and the phone one week before the start', () => {
		const a = seated();
		const snap = snapshot([a], {
			unlockPayments: true,
			startConference: new Date(now.getTime() + 10 * DAY)
		});
		const kinds = kindsOf(snap);
		// eleven days into the three-week window: the fourth round
		expect(kinds).toContain(`OPEN_ISSUES_REMINDER:${a.user.id}:open-issues#3`);
		expect(kinds).not.toContain(`PHONE_READY_REMINDER:${a.user.id}:phone`);
		expect(kindsOf(snap, new Date(now.getTime() + 5 * DAY))).toContain(
			`PHONE_READY_REMINDER:${a.user.id}:phone`
		);
		// nothing once it has begun
		expect(
			kindsOf(snap, new Date(now.getTime() + 11 * DAY)).some((k) => k.includes('REMINDER'))
		).toBe(false);
	});

	test('ask for no documents that are on their way, nor ones that arrived, but again once lost', () => {
		const start = new Date(now.getTime() + 10 * DAY);
		const sheetOwed = () => ({ ...seated(), documents: 'AWAITING_GUARDIAN' as const });
		const open = sheetOwed();
		const onItsWay = sheetOwed();
		onItsWay.postalSentAt = new Date(now.getTime() - 3 * DAY);
		const lost = sheetOwed();
		lost.postalSentAt = new Date(now.getTime() - 20 * DAY);
		const arrived = sheetOwed();
		arrived.postalArrivedAt = new Date(now.getTime() - DAY);
		const problem = { ...seated(), documents: 'PROBLEM' as const };
		problem.postalArrivedAt = new Date(now.getTime() - DAY);
		const snap = snapshot([open, onItsWay, lost, arrived, problem], {
			unlockDocuments: true,
			postalLostAfterDays: 14,
			startConference: start
		});
		const reminded = kindsOf(snap).filter((k) => k.startsWith('OPEN_ISSUES_REMINDER'));
		expect(reminded).toEqual(
			[open, lost, problem].map((p) => `OPEN_ISSUES_REMINDER:${p.user.id}:open-issues#3`)
		);
	});

	test('owe only the current round, so rounds missed never pile up', () => {
		const open = seated();
		const deadline = new Date(now.getTime() + 14 * DAY);
		const snap = snapshot([open], { unlockPayments: true, paymentDeadline: deadline });
		// switched on after three rounds went by unsent: one reminder, of the round now
		const late = dueEmails({ snapshot: snap, now: new Date(now.getTime() + 10 * DAY) }).filter(
			(email) => email.kind === 'PAYMENT_DEADLINE_REMINDER'
		);
		expect(late.map((email) => email.subjectKey)).toEqual([
			`${deadline.toISOString().slice(0, 10)}#3`
		]);
	});

	test('pause the open issues while the fee is reported as transferred', () => {
		const reported = { ...seated(), transferReportedAt: new Date(now.getTime() - DAY) };
		const snap = snapshot([reported], {
			unlockPayments: true,
			startConference: new Date(now.getTime() + 10 * DAY)
		});
		expect(kindsOf(snap).some((k) => k.startsWith('OPEN_ISSUES_REMINDER'))).toBe(false);
	});

	test('are owed any time before their date when sent by hand, while what they remind of holds', () => {
		const open = seated();
		const settled = seated();
		settled.paymentStatus = 'DONE';
		const deadline = new Date(now.getTime() + 30 * DAY);
		const snap = snapshot(
			[open, settled],
			{ unlockPayments: true, startConference: new Date(now.getTime() + 60 * DAY) },
			[],
			[{ id: 's1', title: 'Workshops', deadline, answeredBy: [settled.participantId] }]
		);
		const byHand = (at: Date) =>
			dueEmails({ snapshot: snap, now: at, anyTimeBefore: true })
				.filter((email) => email.kind.endsWith('REMINDER'))
				.map((email) => `${email.kind}:${email.recipient.id}`);

		expect(kindsOf(snap).some((k) => k.includes('REMINDER'))).toBe(false);
		expect(byHand(now)).toEqual([
			`OPEN_ISSUES_REMINDER:${open.user.id}`,
			`PHONE_READY_REMINDER:${open.user.id}`,
			`SURVEY_REMINDER:${open.user.id}`,
			`PHONE_READY_REMINDER:${settled.user.id}`
		]);
		// not once the date has passed
		expect(byHand(new Date(now.getTime() + 61 * DAY))).toEqual([]);
	});
});

describe('survey reminders', () => {
	const survey = (deadline: Date, answeredBy: SnapshotPerson[] = []): SnapshotSurvey => ({
		id: 's1',
		title: 'Workshops',
		deadline,
		answeredBy: answeredBy.map((p) => p.participantId)
	});
	const surveyKinds = (snap: EmailSnapshot, at = now) =>
		kindsOf(snap, at).filter((k) => k.startsWith('SURVEY_REMINDER'));

	test('remind everybody seated who has not answered, every few days before the deadline', () => {
		const answered = seated();
		const open = seated();
		const unseated = person({
			delegation: membership({ applied: true, role: null, committee: null, committeeId: null })
		});
		const deadline = new Date(now.getTime() + 2 * DAY);
		const snap = snapshot([answered, open, unseated], {}, [], [survey(deadline, [answered])]);
		expect(surveyKinds(snap)).toEqual([
			`SURVEY_REMINDER:${open.user.id}:s1:${deadline.toISOString().slice(0, 10)}#1`
		]);
		// not yet, and not once it has closed
		expect(surveyKinds(snap, new Date(now.getTime() - 5 * DAY))).toEqual([]);
		expect(surveyKinds(snap, new Date(now.getTime() + 3 * DAY))).toEqual([]);
	});

	test('wait for the assignment to be released', () => {
		const open = seated();
		const deadline = new Date(now.getTime() + 2 * DAY);
		expect(
			surveyKinds(snapshot([open], { assignmentReleased: false }, [], [survey(deadline)]))
		).toEqual([]);
	});

	test('carry the survey along', () => {
		const open = seated();
		const due = dueEmails({
			snapshot: snapshot([open], {}, [], [survey(new Date(now.getTime() + DAY))]),
			now
		}).find((email) => email.kind === 'SURVEY_REMINDER');
		expect(due?.survey?.title).toBe('Workshops');
	});
});

describe('certificates', () => {
	test('go to who attended, once the conference is over and a template exists', () => {
		const there = person({ ...seated(), didAttend: true });
		const away = seated();
		expect(
			kindsOf(snapshot([there, away], { state: 'POST', certificateAvailable: true })).filter((k) =>
				k.startsWith('CERTIFICATE')
			)
		).toEqual([`CERTIFICATE_AVAILABLE:${there.user.id}:certificate`]);
		expect(
			kindsOf(snapshot([there], { state: 'POST', certificateAvailable: false })).some((k) =>
				k.startsWith('CERTIFICATE')
			)
		).toBe(false);
	});
});

describe('paper reviews', () => {
	const review = (id: string, author: SnapshotPerson): SnapshotReview => ({
		id,
		authorParticipantId: author.participantId,
		paperId: 'paper-1',
		paperType: 'POSITION_PAPER',
		agendaItem: null,
		reviewer: { name: 'Robin Reviewer', email: 'robin@example.org' },
		anonymousAs: null,
		anonymousName: null,
		statusAfter: 'CHANGES_REQUESTED'
	});

	test('tell the author of each review, whatever stage the conference is in', () => {
		const author = seated();
		const other = seated();
		const reviews = [review('r1', author), review('r2', author)];
		for (const conference of [{ assignmentReleased: false }, { state: 'POST' as const }]) {
			const kinds = kindsOf(snapshot([author, other], conference, reviews)).filter((k) =>
				k.startsWith('PAPER_REVIEWED')
			);
			expect(kinds).toEqual([
				`PAPER_REVIEWED:${author.user.id}:r1`,
				`PAPER_REVIEWED:${author.user.id}:r2`
			]);
		}
	});

	test('carry the review along', () => {
		const author = seated();
		const due = dueEmails({
			snapshot: snapshot([author], { assignmentReleased: false }, [review('r1', author)]),
			now
		}).find((email) => email.kind === 'PAPER_REVIEWED');
		expect(due?.review?.id).toBe('r1');
	});
});

describe('the team welcome', () => {
	const member = (id: string): SnapshotTeamMember => ({
		id,
		role: 'MEMBER',
		user: { ...person().user },
		inviterName: 'Ada Lovelace'
	});

	test('welcomes every member once per membership, whatever stage the conference is in', () => {
		const a = member('tm1');
		const b = member('tm2');
		for (const conference of [
			{ state: 'PRE' as const, assignmentReleased: false },
			{ state: 'POST' as const }
		]) {
			expect(kindsOf(snapshot([], conference, [], [], [a, b]))).toEqual([
				`TEAM_WELCOME:${a.user.id}:tm1`,
				`TEAM_WELCOME:${b.user.id}:tm2`
			]);
		}
	});

	test('carries the membership along and is addressed to the member', () => {
		const a = member('tm1');
		const [due] = dueEmails({ snapshot: snapshot([], {}, [], [], [a]), now });
		expect(due?.teamMember).toBe(a);
		expect(due?.recipient).toBe(a.user);
		expect(due?.person).toBeUndefined();
	});
});

describe('the CHASE introduction', () => {
	const start = new Date(now.getTime() + 8 * DAY);
	const linked = { startConference: start, chaseUrl: 'https://chase.example' };
	const key = (p: SnapshotPerson) =>
		`CHASE_INTRO_REMINDER:${p.user.id}:${start.toISOString().slice(0, 10)}`;

	test('invites delegates with a committee, NSAs and singles, ten days before', () => {
		const delegate = seated();
		const nsa = person({
			delegation: membership({
				applied: true,
				role: { ...france, id: 'nsa', kind: 'NON_STATE_ACTOR', nationAlpha3Code: null },
				committee: null,
				committeeId: null
			})
		});
		const press = person({
			single: { applied: true, role: { ...france, id: 'press', kind: 'CUSTOM' } }
		});
		const kinds = kindsOf(snapshot([delegate, nsa, press], linked));
		expect(kinds.filter((k) => k.startsWith('CHASE_INTRO_REMINDER'))).toEqual([
			key(delegate),
			key(nsa),
			key(press)
		]);
		expect(
			kindsOf(
				snapshot([delegate], { ...linked, startConference: new Date(now.getTime() + 12 * DAY) })
			)
		).not.toContain(key(delegate));
	});

	test('owes nothing while no CHASE instance is linked', () => {
		const kinds = kindsOf(snapshot([seated()], { ...linked, chaseUrl: null }));
		expect(kinds.some((k) => k.startsWith('CHASE_INTRO_REMINDER'))).toBe(false);
	});
});

describe('while a delegation is put together', () => {
	const registration = { state: 'PARTICIPANT_REGISTRATION' as const, assignmentReleased: false };
	const kinds = ['DELEGATION_CREATED', 'DELEGATION_JOINED', 'DELEGATION_MEMBER_JOINED'];
	const member = ({ joinedDaysAgo, head = false }: { joinedDaysAgo: number; head?: boolean }) =>
		person({
			delegation: membership({
				id: 'd-shared',
				applied: false,
				isHeadDelegate: head,
				joinedAt: new Date(now.getTime() - joinedDaysAgo * DAY)
			})
		});

	test('gives the head the code, welcomes the others, and tells earlier members of later ones', () => {
		const head = member({ joinedDaysAgo: 3, head: true });
		const second = member({ joinedDaysAgo: 2 });
		const third = member({ joinedDaysAgo: 1 });
		const snap = snapshot([third, head, second], registration);
		expect(onlyKinds({ snap, kinds }).toSorted()).toEqual(
			[
				`DELEGATION_CREATED:${head.user.id}:d-shared`,
				`DELEGATION_JOINED:${second.user.id}:d-shared`,
				`DELEGATION_JOINED:${third.user.id}:d-shared`,
				`DELEGATION_MEMBER_JOINED:${head.user.id}:d-shared:${second.participantId}`,
				`DELEGATION_MEMBER_JOINED:${head.user.id}:d-shared:${third.participantId}`,
				`DELEGATION_MEMBER_JOINED:${second.user.id}:d-shared:${third.participantId}`
			].toSorted()
		);
	});

	test('names the newcomer in the mail', () => {
		const head = member({ joinedDaysAgo: 2, head: true });
		const newcomer = member({ joinedDaysAgo: 1 });
		const due = dueEmails({ snapshot: snapshot([head, newcomer], registration), now }).find(
			(email) => email.kind === 'DELEGATION_MEMBER_JOINED'
		);
		expect(due?.recipient.id).toBe(head.user.id);
		expect(due?.member).toBe(newcomer);
	});

	test('stops once the delegation applied or registration closed', () => {
		const applied = person({ delegation: membership({ applied: true }) });
		expect(onlyKinds({ snap: snapshot([applied], registration), kinds })).toEqual([]);
		const open = member({ joinedDaysAgo: 1, head: true });
		const closed = snapshot([open], { state: 'PREPARATION', assignmentReleased: false });
		expect(onlyKinds({ snap: closed, kinds })).toEqual([]);
	});
});

describe('the application sent', () => {
	test('confirms to every applicant once, until the release', () => {
		const delegate = person({ delegation: membership({ applied: true }) });
		const single = person({ single: { applied: true, role: null } });
		const notYet = unsent();
		const snap = snapshot([delegate, single, notYet], { assignmentReleased: false });
		expect(onlyKinds({ snap, kinds: ['APPLICATION_SENT'] })).toEqual([
			`APPLICATION_SENT:${delegate.user.id}:applied`,
			`APPLICATION_SENT:${single.user.id}:applied`
		]);
		const released = snapshot([delegate, single]);
		expect(onlyKinds({ snap: released, kinds: ['APPLICATION_SENT'] })).toEqual([]);
	});
});

describe('the waiting list', () => {
	test('confirms each entry to the person waiting', () => {
		const { user } = person();
		const snap = snapshot([], {}, [], [], [], [{ id: 'w1', user }]);
		expect(kindsOf(snap)).toEqual([`WAITING_LIST_REGISTERED:${user.id}:w1`]);
	});
});

describe('a supervisor connected', () => {
	test('tells the student about each supervisor', () => {
		const student = person();
		const supervisor = person({
			supervisor: { plansOwnAttendance: false, studentIds: [student.participantId] }
		});
		student.supervisorIds.push(supervisor.participantId);
		const due = dueEmails({ snapshot: snapshot([student, supervisor]), now }).filter(
			(email) => email.kind === 'SUPERVISOR_CONNECTED'
		);
		expect(due.map((email) => [email.recipient.id, email.subjectKey])).toEqual([
			[student.user.id, supervisor.participantId]
		]);
		expect(due[0]?.supervisor).toBe(supervisor);
	});
});

describe('a survey published', () => {
	const published = (deadline: Date, answeredBy: SnapshotPerson[] = []): SnapshotSurvey => ({
		id: 's1',
		title: 'Workshops',
		deadline,
		answeredBy: answeredBy.map((p) => p.participantId)
	});

	test('tells everybody seated who has not answered, while it is open', () => {
		const answered = seated();
		const open = seated();
		const unseated = rejected();
		const deadline = new Date(now.getTime() + 20 * DAY);
		const snap = snapshot([answered, open, unseated], {}, [], [published(deadline, [answered])]);
		expect(onlyKinds({ snap, kinds: ['SURVEY_PUBLISHED'] })).toEqual([
			`SURVEY_PUBLISHED:${open.user.id}:s1`
		]);
		const over = snapshot([open], {}, [], [published(new Date(now.getTime() - DAY))]);
		expect(onlyKinds({ snap: over, kinds: ['SURVEY_PUBLISHED'] })).toEqual([]);
	});
});

describe('a page of people', () => {
	test('reads about neighbours but owes them nothing', () => {
		const student = seated();
		const supervisor = person({
			supervisor: { plansOwnAttendance: false, studentIds: [student.participantId] }
		});
		const kinds = kindsOf(snapshot([supervisor], {}, [], [], [], [], [student]));
		expect(kinds).toContain(
			`SUPERVISOR_STUDENT_LINKED:${supervisor.user.id}:${student.participantId}`
		);
		expect(kinds.some((key) => key.includes(`:${student.user.id}:`))).toBe(false);
	});

	test('tells a member of a newcomer outside the page', () => {
		const registration = { state: 'PARTICIPANT_REGISTRATION' as const, assignmentReleased: false };
		const shared = (daysAgo: number, head: boolean) =>
			membership({
				id: 'd-page',
				applied: false,
				isHeadDelegate: head,
				joinedAt: new Date(now.getTime() - daysAgo * DAY)
			});
		const head = person({ delegation: shared(2, true) });
		const newcomer = person({ delegation: shared(1, false) });
		const snap = snapshot([head], registration, [], [], [], [], [newcomer]);
		expect(onlyKinds({ snap, kinds: ['DELEGATION_MEMBER_JOINED'] })).toEqual([
			`DELEGATION_MEMBER_JOINED:${head.user.id}:d-page:${newcomer.participantId}`
		]);
	});
});

describe('unread chat messages', () => {
	const MINUTE = 60 * 1000;
	const unreadSince = (minutes: number, reader: SnapshotUnreadMessage['reader']) => ({
		messageId: 'm1',
		writtenAt: new Date(now.getTime() - minutes * MINUTE),
		reader
	});
	const unreadKinds = (snap: EmailSnapshot) =>
		kindsOf(snap).filter((kind) => kind.startsWith('UNREAD_MESSAGES'));

	test('tells a participant once their oldest unread message has waited a quarter of an hour', () => {
		const reader = seated();
		const waiting = (minutes: number) => ({
			...snapshot([reader]),
			unreadMessages: [unreadSince(minutes, { participantId: reader.participantId })]
		});
		expect(unreadKinds(waiting(14))).toEqual([]);
		expect(unreadKinds(waiting(15))).toEqual([`UNREAD_MESSAGES:${reader.user.id}:m1`]);
	});

	test('tells the team members answering an inbox', () => {
		const member: SnapshotTeamMember = {
			id: 'tm1',
			role: 'PARTICIPANT_CARE',
			user: seated().user,
			inviterName: null
		};
		const due = dueEmails({
			snapshot: {
				...snapshot([], {}, [], [], [member]),
				unreadMessages: [unreadSince(20, { teamMemberId: 'tm1' })]
			},
			now
		}).filter((email) => email.kind === 'UNREAD_MESSAGES');
		expect(due).toHaveLength(1);
		expect(due[0]?.teamMember).toBe(member);
		expect(due[0]?.person).toBeUndefined();
	});

	test("waits a team member's own delay, and their pause after the last such mail", () => {
		const member = (notifyTiming: SnapshotTeamMember['notifyTiming']): SnapshotTeamMember => ({
			id: 'tm1',
			role: 'PARTICIPANT_CARE',
			user: seated().user,
			inviterName: null,
			notifyTiming
		});
		const told = (minutes: number, timing: SnapshotTeamMember['notifyTiming']) =>
			dueEmails({
				snapshot: {
					...snapshot([], {}, [], [], [member(timing)]),
					unreadMessages: [unreadSince(minutes, { teamMemberId: 'tm1' })]
				},
				now
			}).filter((email) => email.kind === 'UNREAD_MESSAGES').length;
		const relaxed = { delayMinutes: 60, cooldownMinutes: 0, lastUnreadMailAt: null };
		expect(told(30, relaxed)).toBe(0);
		expect(told(60, relaxed)).toBe(1);
		const instant = { delayMinutes: 0, cooldownMinutes: 0, lastUnreadMailAt: null };
		expect(told(0, instant)).toBe(1);
		const paused = {
			delayMinutes: 0,
			cooldownMinutes: 120,
			lastUnreadMailAt: new Date(now.getTime() - 90 * MINUTE)
		};
		expect(told(10, paused)).toBe(0);
		expect(told(10, { ...paused, lastUnreadMailAt: new Date(now.getTime() - 120 * MINUTE) })).toBe(
			1
		);
	});

	test('tells participant care of each open report, once per report', () => {
		const member: SnapshotTeamMember = {
			id: 'tm1',
			role: 'PARTICIPANT_CARE',
			user: seated().user,
			inviterName: null
		};
		const snap = {
			...snapshot([], {}, [], [], [member]),
			openReports: [
				{ reportId: 'r1', teamMemberId: 'tm1' },
				{ reportId: 'r2', teamMemberId: 'tm1' },
				// a member the page does not hold is another page's
				{ reportId: 'r1', teamMemberId: 'elsewhere' }
			]
		};
		const due = dueEmails({ snapshot: snap, now }).filter(
			(email) => email.kind === 'CHAT_REPORTED'
		);
		expect(due.map((email) => email.subjectKey)).toEqual(['r1', 'r2']);
		expect(due.every((email) => email.teamMember === member)).toBe(true);
	});

	test('owes nothing to a reader the snapshot does not know', () => {
		expect(
			unreadKinds({
				...snapshot([]),
				unreadMessages: [unreadSince(60, { participantId: 'gone' })]
			})
		).toEqual([]);
	});
});

describe('announcements', () => {
	const announcement = {
		id: 'a1',
		title: 'Room change',
		body: 'The GA meets in room 2.',
		signature: null,
		includesText: true,
		mailRevision: 0,
		attachmentNames: []
	};

	test('each person of the audience is owed the mail, keyed by announcement and revision', () => {
		const reader = seated();
		const snap = snapshot([reader]);
		snap.announcementMails = [
			{ announcement, recipient: reader.user },
			// "notify again" raises the revision: a mail of its own
			{ announcement: { ...announcement, mailRevision: 1 }, recipient: reader.user }
		];
		const due = dueEmails({ snapshot: snap, now }).filter((email) => email.kind === 'ANNOUNCEMENT');
		expect(due.map((email) => email.subjectKey)).toEqual(['a1:0', 'a1:1']);
		expect(due[0]?.recipient).toBe(reader.user);
		expect(due[0]?.announcement).toBe(announcement);
	});

	test('goes to somebody who is no participant too: the team, the waiting list', () => {
		const recipient = { ...seated().user, id: 'waiting' };
		const snap = snapshot([]);
		snap.announcementMails = [{ announcement, recipient }];
		expect(kindsOf(snap)).toEqual(['ANNOUNCEMENT:waiting:a1:0']);
	});
});
