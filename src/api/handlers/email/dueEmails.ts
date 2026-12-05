import { owesSignature, postalStatusOfDocuments, type DocumentStatus } from '#lib/documents/status';
import { currentRoundKey } from './reminderRounds';
import type * as schema from '#api/db/schema/index';
import getSimplifiedPostalStatus from '#lib/helpers/getSimplifiedPostalStatus';
import { DEFAULT_POSTAL_LOST_AFTER_DAYS, postalShipmentOf } from '#lib/helpers/postalShipment';
import { ofAgeAtConference } from '#lib/helpers/ageChecker';
import {
	APPLICATION_REMINDER_DAYS,
	CHASE_INTRO_REMINDER_DAYS,
	PAYMENT_REMINDER_DAYS,
	POSTAL_REMINDER_DAYS,
	OPEN_ISSUES_REMINDER_DAYS,
	PHONE_READY_REMINDER_DAYS,
	SURVEY_REMINDER_DAYS,
	TRANSFER_LOST_AFTER_DAYS,
	type AlwaysSentKind
} from '#lib/helpers/emailKinds';
import { chaseRoleOf } from '#lib/helpers/chaseLinks';
import { UNREAD_MESSAGE_MAIL_MINUTES } from '#lib/helpers/chat';
import { cooledDown, waitedLongEnough } from '#lib/helpers/notificationSchedule';

/**
 * Which automatic mails a conference owes whom, decided from its current state alone. Every mail
 * follows from a state - an assignment released, a status set, a date near - rather than from the
 * moment something changed, so the sweep (`emailSweep.ts`) can run any time and as often as it
 * likes: what was already sent is in the log, keyed by kind, person and `subjectKey`.
 */

export type EmailKind = (typeof schema.emailKind.enumValues)[number];
/** The kinds that follow from state; the team invitation and the found badge are sent where they happen. */
export type AutomaticEmailKind = Exclude<EmailKind, AlwaysSentKind>;

type Status = (typeof schema.administrativeStatus.enumValues)[number];

export interface SnapshotRole {
	id: string;
	kind: (typeof schema.conferenceRoleKind.enumValues)[number];
	name: string | null;
	nationAlpha3Code: string | null;
}

/** Who a mail goes to. */
export interface SnapshotUser {
	id: string;
	email: string;
	givenName: string;
	familyName: string;
	locale: string | null;
	birthday: Date | null;
}

export interface SnapshotPerson {
	participantId: string;
	user: SnapshotUser;
	paymentStatus: Status;
	termsAndConditions: Status;
	guardianConsent: Status;
	mediaConsent: Status;
	/** When the documents were said to be in the post; left out where nothing is known. */
	postalSentAt?: Date | null;
	/** When the first of them arrived. */
	postalArrivedAt?: Date | null;
	/**
	 * All their application documents in one status (`documentsStatusOf`); left out while the
	 * conference has published none, so the paper flow's statuses decide.
	 */
	documents?: DocumentStatus;
	/** When the payer of a payment covering the person last said they transferred it; left out where unknown. */
	transferReportedAt?: Date | null;
	didAttend: boolean;
	delegation: {
		id: string;
		/** What others join the delegation with, while it is put together. */
		entryCode: string;
		isHeadDelegate: boolean;
		/** When the person joined the delegation (their membership's creation). */
		joinedAt: Date;
		applied: boolean;
		role: SnapshotRole | null;
		/** The committee's abbreviation. */
		committee: string | null;
		committeeId: string | null;
	} | null;
	single: { applied: boolean; role: SnapshotRole | null } | null;
	/** The people (participant ids) a supervisor supervises. */
	supervisor: { plansOwnAttendance: boolean; studentIds: string[] } | null;
	/** The people (participant ids) who supervise this person. */
	supervisorIds: string[];
	/** The waiting list entry the person was given their seat from. */
	seatedFromWaitingList: { entryId: string } | null;
}

/** A review of a paper, owed to its author. */
export interface SnapshotReview {
	id: string;
	/** The participant who wrote the paper. */
	authorParticipantId: string;
	paperId: string;
	paperType: (typeof schema.paperType.enumValues)[number];
	/** Committee and agenda item (`GV: Climate`), for a paper that belongs to one. */
	agendaItem: string | null;
	/** Who wrote it; none for a review published under a team name (`anonymousAs`). */
	reviewer: { name: string; email: string } | null;
	anonymousAs: (typeof schema.paperReviewAnonymousAs.enumValues)[number] | null;
	/** The name typed for `anonymousAs: CUSTOM`. */
	anonymousName: string | null;
	statusAfter: (typeof schema.paperStatus.enumValues)[number] | null;
}

/** A member of the conference's team. */
export interface SnapshotTeamMember {
	id: string;
	role: (typeof schema.teamRole.enumValues)[number];
	user: SnapshotUser;
	/** Who invited them onto the team; `null` when nobody did or the account is gone. */
	inviterName: string | null;
	/**
	 * When they are told of unread messages (`notificationSchedule`) and when the last mail about
	 * them went out; without it, after `UNREAD_MESSAGE_MAIL_MINUTES` and with no pause.
	 */
	notifyTiming?: TeamNotifyTiming;
}

export interface TeamNotifyTiming {
	delayMinutes: number;
	cooldownMinutes: number;
	lastUnreadMailAt: Date | null;
}

/** Someone waiting for a seat; they have no participant row yet. */
export interface SnapshotWaitingEntry {
	id: string;
	user: SnapshotUser;
}

/** A published survey, owed an answer by everybody holding a seat. */
export interface SnapshotSurvey {
	id: string;
	title: string;
	deadline: Date;
	/** The participants who answered it. */
	answeredBy: string[];
}

/** The oldest chat message somebody has not read (`#api/handlers/chat`). */
export interface SnapshotUnreadMessage {
	messageId: string;
	writtenAt: Date;
	/** Who has not read it: a participant, or a team member answering the chat's inbox. */
	reader: { participantId: string } | { teamMemberId: string };
}

/** A report of a chat that is still open, for a member of participant care who wants the mail. */
export interface SnapshotOpenReport {
	reportId: string;
	teamMemberId: string;
}

/** An announcement as its mail carries it (`#api/handlers/announcement`). */
export interface SnapshotAnnouncement {
	id: string;
	title: string;
	/** Markdown. */
	body: string;
	signature: string | null;
	/** Whether the mail carries text, signature and file names; otherwise only the title. */
	includesText: boolean;
	/** Counts the "notify again"s, each of which mails once more. */
	mailRevision: number;
	/** The files it comes with, which the mail names and the dashboard offers. */
	attachmentNames: string[];
}

/** An announcement owed to somebody in its audience by mail. */
export interface SnapshotAnnouncementMail {
	announcement: SnapshotAnnouncement;
	recipient: SnapshotUser;
}

export interface EmailSnapshot {
	conference: {
		id: string;
		title: string;
		state: (typeof schema.conferenceState.enumValues)[number];
		assignmentReleased: boolean;
		unlockPostals: boolean;
		/** After how many days documents in the post count as possibly lost; 14 when left out. */
		postalLostAfterDays?: number;
		unlockPayments: boolean;
		applicationDeadline: Date;
		/** Until when the fee is to be paid; `null` for no deadline. */
		paymentDeadline: Date | null;
		/** Until when the postal documents are to arrive; `null` for no deadline. */
		postalDeadline: Date | null;
		startConference: Date;
		/** The conference's IANA time zone, which times in its mails are given in. */
		timezone: string;
		/** A certificate template is uploaded, so certificates can be downloaded. */
		certificateAvailable: boolean;
		/** The linked MUNify CHASE's address; `null` while no instance is linked. */
		chaseUrl: string | null;
	};
	/** The people the mails are worked out for. */
	people: SnapshotPerson[];
	/**
	 * People the rules read about but owe nothing here: the co-members, supervisors and students
	 * of `people` outside them, when the snapshot is a page (`emailSnapshot.ts`), as far as the
	 * kinds asked for read them. Read slim: no rule asks about a neighbour's own links.
	 */
	neighbours: SnapshotPerson[];
	team: SnapshotTeamMember[];
	reviews: SnapshotReview[];
	surveys: SnapshotSurvey[];
	/** Per reader who wants the mail, the oldest message they have not read; none while messaging is off. */
	unreadMessages: SnapshotUnreadMessage[];
	/** Per member of participant care who wants the mail, the reports nobody settled yet. */
	openReports: SnapshotOpenReport[];
	/** The waiting list entries not given a seat yet. */
	waitingList: SnapshotWaitingEntry[];
	/** The announcements that notify by mail and are fresh, per person of their audience. */
	announcementMails: SnapshotAnnouncementMail[];
}

export type PaperworkField =
	'paymentStatus' | 'termsAndConditions' | 'guardianConsent' | 'mediaConsent';

export interface DueEmail {
	kind: AutomaticEmailKind;
	/** What the mail is about; with kind and recipient it identifies the mail in the log. */
	subjectKey: string;
	recipient: SnapshotUser;
	/** For a mail to a participant: the participant. */
	person?: SnapshotPerson;
	/** For a mail to a team member: the membership. */
	teamMember?: SnapshotTeamMember;
	/** For a supervisor's summary: the students who applied. */
	students?: SnapshotPerson[];
	/** For a supervisor: the student who was linked. */
	student?: SnapshotPerson;
	/** For a student: the supervisor who was linked. */
	supervisor?: SnapshotPerson;
	/** For the members of a delegation: who joined it. */
	member?: SnapshotPerson;
	/** For a confirmation of the waiting list: the entry. */
	waitingListEntry?: SnapshotWaitingEntry;
	/** For a problem with the paperwork: which part. */
	field?: PaperworkField;
	/** For a review: the review. */
	review?: SnapshotReview;
	/** For a survey reminder: the survey. */
	survey?: SnapshotSurvey;
	/** For an announcement's mail: the announcement. */
	announcement?: SnapshotAnnouncement;
	/** For a reminder: the date it reminds of, which its window closes at (`reminderSpacing.ts`). */
	remindsOf?: Date;
}

const DAY = 24 * 60 * 60 * 1000;

/** The role the person holds, as a delegate or as a single participant. */
export function seatOf(person: SnapshotPerson) {
	return person.delegation?.role ?? person.single?.role ?? null;
}

const appliedWithoutSeat = (person: SnapshotPerson) =>
	(!!person.delegation?.applied && !person.delegation.role) ||
	(!!person.single?.applied && !person.single.role);

const hasApplied = (person: SnapshotPerson) =>
	!!person.delegation?.applied || !!person.single?.applied;

const hasUnsentApplication = (person: SnapshotPerson) =>
	(!!person.delegation && !person.delegation.applied) ||
	(!!person.single && !person.single.applied);

/** Within `days` days before `date`, the date itself excluded. */
export const inWindowBefore = ({ now, date, days }: { now: Date; date: Date; days: number }) =>
	now.getTime() >= date.getTime() - days * DAY && now.getTime() < date.getTime();

/** What the rules below ask about a person, worked out once per snapshot. */
interface RuleContext {
	conference: EmailSnapshot['conference'];
	now: Date;
	/** Whether a reminder for `date` is due: in its window, or any time before for one sent by hand. */
	remindBefore: (args: { date: Date; days: number }) => boolean;
	studentsOf: (person: SnapshotPerson) => SnapshotPerson[];
	supervisorsOf: (person: SnapshotPerson) => SnapshotPerson[];
	/** The members of a delegation, in the order they joined. */
	membersOf: (delegationId: string) => SnapshotPerson[];
	reviewsOf: (person: SnapshotPerson) => SnapshotReview[];
	surveys: { survey: SnapshotSurvey; answeredBy: ReadonlySet<string> }[];
	/** Holds a seat, or supervises someone who does and comes along. */
	accepted: (person: SnapshotPerson) => boolean;
	ofAge: (person: SnapshotPerson) => boolean;
	postalDone: (person: SnapshotPerson) => boolean;
	/** The person still has to do something about their documents (`postalOwed`). */
	postalOwed: (person: SnapshotPerson) => boolean;
}

type Rule = (ctx: RuleContext, person: SnapshotPerson) => DueEmail[];

const email = ({
	kind,
	person,
	subjectKey,
	extra = {}
}: {
	kind: AutomaticEmailKind;
	person: SnapshotPerson;
	subjectKey: string;
	extra?: Partial<DueEmail>;
}): DueEmail => ({ kind, recipient: person.user, person, subjectKey, ...extra });

const paid = (person: SnapshotPerson) => person.paymentStatus === 'DONE';
/**
 * The fee still has to be paid: not arrived, and no transfer reported in the last
 * `TRANSFER_LOST_AFTER_DAYS` (one reported longer ago may be lost).
 */
const paymentOwed = ({ person, now }: { person: SnapshotPerson; now: Date }) =>
	!paid(person) &&
	!(
		person.transferReportedAt &&
		now.getTime() - person.transferReportedAt.getTime() < TRANSFER_LOST_AFTER_DAYS * DAY
	);
const joinedAt = (person: SnapshotPerson) => person.delegation?.joinedAt.getTime() ?? 0;

function ruleContext({
	snapshot,
	now,
	anyTimeBefore
}: {
	snapshot: EmailSnapshot;
	now: Date;
	anyTimeBefore: boolean;
}): RuleContext {
	const { conference, reviews, surveys } = snapshot;
	const everyone = [...snapshot.people, ...snapshot.neighbours];
	const byParticipant = new Map(everyone.map((person) => [person.participantId, person]));
	const reviewsByAuthor = Map.groupBy(reviews, (review) => review.authorParticipantId);
	const studentsOf = (person: SnapshotPerson) =>
		(person.supervisor?.studentIds ?? []).flatMap((id) => byParticipant.get(id) ?? []);
	const membersByDelegation = Map.groupBy(
		everyone.filter((person) => !!person.delegation),
		(person) => person.delegation?.id
	);
	const ofAge = (person: SnapshotPerson) =>
		ofAgeAtConference({
			startConference: conference.startConference,
			dateOfBirth: person.user.birthday
		});
	return {
		conference,
		now,
		remindBefore: ({ date, days }) =>
			inWindowBefore({ now, date, days: anyTimeBefore ? Infinity : days }),
		studentsOf,
		supervisorsOf: (person) => person.supervisorIds.flatMap((id) => byParticipant.get(id) ?? []),
		membersOf: (delegationId) =>
			(membersByDelegation.get(delegationId) ?? []).toSorted((a, b) => joinedAt(a) - joinedAt(b)),
		reviewsOf: (person) => reviewsByAuthor.get(person.participantId) ?? [],
		surveys: surveys.map((survey) => ({ survey, answeredBy: new Set(survey.answeredBy) })),
		ofAge,
		accepted: (person) =>
			!!seatOf(person) ||
			(!!person.supervisor?.plansOwnAttendance && studentsOf(person).some((s) => !!seatOf(s))),
		postalDone: (person) => postalStatusOf({ person, ofAge: ofAge(person) }) === 'DONE',
		postalOwed: (person) => postalOwed({ person, conference, now, ofAge: ofAge(person) })
	};
}

function postalStatusOf({ person, ofAge }: { person: SnapshotPerson; ofAge: boolean }) {
	if (person.documents) return postalStatusOfDocuments(person.documents);
	return getSimplifiedPostalStatus({
		participantStatus: {
			termsAndConditions: person.termsAndConditions,
			guardianConsent: person.guardianConsent,
			mediaConsent: person.mediaConsent
		},
		ofAge
	});
}

/**
 * Whether the person still has to do something about their documents: not done, and not with the
 * team or on their way there (`postalShipmentOf`), unless something of them is a problem. Documents
 * possibly lost are owed again. Once the conference publishes documents to sign, that is a document
 * to sign or a problem, or a minor's guardian sheet not posted (or possibly lost).
 */
export function postalOwed({
	person,
	conference,
	now,
	ofAge
}: {
	person: SnapshotPerson;
	conference: Pick<EmailSnapshot['conference'], 'postalLostAfterDays'>;
	now: Date;
	ofAge: boolean;
}) {
	if (person.documents && person.documents !== 'AWAITING_GUARDIAN')
		return owesSignature(person.documents) || person.documents === 'PROBLEM';
	const status = postalStatusOf({ person, ofAge });
	if (status === 'DONE') return false;
	if (status === 'PROBLEM') return true;
	const shipment = postalShipmentOf({
		sentAt: person.postalSentAt,
		arrivedAt: person.postalArrivedAt,
		lostAfterDays: conference.postalLostAfterDays ?? DEFAULT_POSTAL_LOST_AFTER_DAYS,
		now
	});
	return shipment === 'NOT_SENT' || shipment === 'POSSIBLY_LOST';
}

/**
 * While a delegation is put together (registration open, not applied yet): the head delegate is
 * told the entry code to pass on, everyone else that they joined, and each member who was there
 * before about everyone joining after them. Delegations the assignment makes are applied from the
 * start, so they never get these.
 */
const delegationRegistration: Rule = ({ conference, membersOf }, person) => {
	const delegation = person.delegation;
	if (conference.state !== 'PARTICIPANT_REGISTRATION' || !delegation || delegation.applied)
		return [];
	const own = email({
		kind: delegation.isHeadDelegate ? 'DELEGATION_CREATED' : 'DELEGATION_JOINED',
		person,
		subjectKey: delegation.id
	});
	const joinedLater = membersOf(delegation.id).filter(
		(member) => joinedAt(member) > delegation.joinedAt.getTime()
	);
	return [
		own,
		...joinedLater.map((member) =>
			email({
				kind: 'DELEGATION_MEMBER_JOINED',
				person,
				subjectKey: `${delegation.id}:${member.participantId}`,
				extra: { member }
			})
		)
	];
};

/**
 * That the application went in, until the assignment is released. Once per person: the assignment
 * may move them into another delegation before the release.
 */
const applicationSent: Rule = ({ conference }, person) =>
	!conference.assignmentReleased && hasApplied(person)
		? [email({ kind: 'APPLICATION_SENT', person, subjectKey: 'applied' })]
		: [];

/** The other side of `SUPERVISOR_STUDENT_LINKED`: each supervisor linked to the person. */
const supervisorConnected: Rule = ({ supervisorsOf }, person) =>
	supervisorsOf(person).map((supervisor) =>
		email({
			kind: 'SUPERVISOR_CONNECTED',
			person,
			subjectKey: supervisor.participantId,
			extra: { supervisor }
		})
	);

/** The seat, the seat from the waiting list, or the rejection. */
const assignmentResult: Rule = ({ conference }, person) => {
	if (!conference.assignmentReleased) return [];
	const seat = seatOf(person);
	const fromWaitingList = person.seatedFromWaitingList;
	const due: DueEmail[] = [];
	if (seat)
		due.push(
			fromWaitingList
				? email({ kind: 'WAITING_LIST_SEATED', person, subjectKey: fromWaitingList.entryId })
				: email({ kind: 'ASSIGNMENT_ACCEPTED', person, subjectKey: seat.id })
		);
	// Independent of the seat: a seated single can also have applied in a delegation that got none
	if (appliedWithoutSeat(person) && !fromWaitingList)
		due.push(email({ kind: 'ASSIGNMENT_REJECTED', person, subjectKey: 'rejected' }));
	return due;
};

const supervisorSummary: Rule = ({ conference, studentsOf }, person) => {
	if (!conference.assignmentReleased || !person.supervisor) return [];
	const students = studentsOf(person).filter(hasApplied);
	return students.length > 0
		? [
				email({
					kind: 'SUPERVISOR_ASSIGNMENT_SUMMARY',
					person,
					subjectKey: 'summary',
					extra: { students }
				})
			]
		: [];
};

/** Postal registration and payment: unlocked while open, received once done. */
const paperworkSteps: Rule = ({ conference, postalDone }, person) => {
	const postal = postalDone(person);
	return [
		...(conference.unlockPostals && !postal
			? [email({ kind: 'POSTAL_UNLOCKED', person, subjectKey: 'postal' })]
			: []),
		...(conference.unlockPayments && !paid(person)
			? [email({ kind: 'PAYMENT_UNLOCKED', person, subjectKey: 'payment' })]
			: []),
		...(postal ? [email({ kind: 'POSTAL_RECEIVED', person, subjectKey: 'postal' })] : []),
		...(paid(person) ? [email({ kind: 'PAYMENT_RECEIVED', person, subjectKey: 'payment' })] : [])
	];
};

const paperworkProblems: Rule = ({ ofAge }, person) => {
	const fields: PaperworkField[] = ['paymentStatus', 'termsAndConditions', 'mediaConsent'];
	if (!ofAge(person)) fields.push('guardianConsent');
	return fields
		.filter((field) => person[field] === 'PROBLEM')
		.map((field) =>
			email({ kind: 'PAPERWORK_PROBLEM', person, subjectKey: field, extra: { field } })
		);
};

/**
 * The reminders to pay the fee before the payment deadline, every few days (`reminderRounds.ts`)
 * while payments are open, the fee has not arrived and nobody said they transferred it. Keyed by
 * the deadline: a deadline moved later reminds again.
 */
const paymentReminder: Rule = ({ conference, now, remindBefore }, person) => {
	const deadline = conference.paymentDeadline;
	return conference.unlockPayments &&
		deadline &&
		paymentOwed({ person, now }) &&
		remindBefore({ date: deadline, days: PAYMENT_REMINDER_DAYS })
		? [
				email({
					kind: 'PAYMENT_DEADLINE_REMINDER',
					person,
					subjectKey: currentRoundKey({
						key: deadline.toISOString().slice(0, 10),
						now,
						date: deadline,
						days: PAYMENT_REMINDER_DAYS
					}),
					extra: { remindsOf: deadline }
				})
			]
		: [];
};

/**
 * The reminders to send the documents before the postal deadline, every few days while postal
 * registration is open and the person still owes them (`postalOwed`: not while they are reported
 * as posted, again once possibly lost). Keyed by the deadline: a deadline moved later reminds again.
 */
const postalReminder: Rule = ({ conference, now, remindBefore, postalOwed }, person) => {
	const deadline = conference.postalDeadline;
	return conference.unlockPostals &&
		deadline &&
		postalOwed(person) &&
		remindBefore({ date: deadline, days: POSTAL_REMINDER_DAYS })
		? [
				email({
					kind: 'POSTAL_DEADLINE_REMINDER',
					person,
					subjectKey: currentRoundKey({
						key: deadline.toISOString().slice(0, 10),
						now,
						date: deadline,
						days: POSTAL_REMINDER_DAYS
					}),
					extra: { remindsOf: deadline }
				})
			]
		: [];
};

/** The reminders before the conference: open tasks (every few days while open), then the phone. */
const conferenceReminders: Rule = ({ conference, now, remindBefore, postalOwed }, person) => {
	const openIssues =
		(conference.unlockPostals && postalOwed(person)) ||
		(conference.unlockPayments && paymentOwed({ person, now }));
	const remindsOf = conference.startConference;
	const within = (days: number) => remindBefore({ date: remindsOf, days });
	return [
		...(openIssues && within(OPEN_ISSUES_REMINDER_DAYS)
			? [
					email({
						kind: 'OPEN_ISSUES_REMINDER',
						person,
						subjectKey: currentRoundKey({
							key: 'open-issues',
							now,
							date: remindsOf,
							days: OPEN_ISSUES_REMINDER_DAYS
						}),
						extra: { remindsOf }
					})
				]
			: []),
		...(within(PHONE_READY_REMINDER_DAYS)
			? [email({ kind: 'PHONE_READY_REMINDER', person, subjectKey: 'phone', extra: { remindsOf } })]
			: [])
	];
};

/**
 * The invitation to look around the linked MUNify CHASE before the conference: to everyone with a
 * part there (`chaseRoleOf`), only while an instance is linked. Keyed by the start: a conference
 * moved later invites again.
 */
const chaseIntro: Rule = ({ conference, remindBefore }, person) => {
	if (!conference.chaseUrl || !conference.assignmentReleased) return [];
	const role = chaseRoleOf({
		role: seatOf(person),
		committeeId: person.delegation?.role ? person.delegation.committeeId : null
	});
	const remindsOf = conference.startConference;
	return role && remindBefore({ date: remindsOf, days: CHASE_INTRO_REMINDER_DAYS })
		? [
				email({
					kind: 'CHASE_INTRO_REMINDER',
					person,
					subjectKey: remindsOf.toISOString().slice(0, 10),
					extra: { remindsOf }
				})
			]
		: [];
};

/** Each survey that is open and the person has not answered yet, to the same people as the reminder. */
const surveyPublished: Rule = ({ conference, now, surveys }, person) =>
	conference.assignmentReleased && seatOf(person)
		? surveys
				.filter(
					({ survey, answeredBy }) =>
						!answeredBy.has(person.participantId) && now.getTime() < survey.deadline.getTime()
				)
				.map(({ survey }) =>
					email({ kind: 'SURVEY_PUBLISHED', person, subjectKey: survey.id, extra: { survey } })
				)
		: [];

/**
 * Every survey the person has not answered, every few days before its deadline. Only those
 * holding a seat owe an answer - the same people the results page lists as not having answered.
 */
const surveyReminders: Rule = ({ conference, now, remindBefore, surveys }, person) =>
	conference.assignmentReleased && seatOf(person)
		? surveys
				.filter(
					({ survey, answeredBy }) =>
						!answeredBy.has(person.participantId) &&
						remindBefore({ date: survey.deadline, days: SURVEY_REMINDER_DAYS })
				)
				// keyed by the deadline: a deadline moved later gets its own reminder
				.map(({ survey }) =>
					email({
						kind: 'SURVEY_REMINDER',
						person,
						subjectKey: currentRoundKey({
							key: `${survey.id}:${survey.deadline.toISOString().slice(0, 10)}`,
							now,
							date: survey.deadline,
							days: SURVEY_REMINDER_DAYS
						}),
						extra: { survey, remindsOf: survey.deadline }
					})
				)
		: [];

/** Everything an accepted person gets once the assignment is released. */
const acceptedEmails: Rule = (ctx, person) =>
	ctx.conference.assignmentReleased && ctx.accepted(person)
		? [
				paperworkSteps,
				paperworkProblems,
				paymentReminder,
				postalReminder,
				conferenceReminders
			].flatMap((rule) => rule(ctx, person))
		: [];

/** Every few days before the application deadline, while the person's application is not sent. */
const applicationReminder: Rule = ({ conference, now, remindBefore }, person) =>
	conference.state === 'PARTICIPANT_REGISTRATION' &&
	hasUnsentApplication(person) &&
	remindBefore({ date: conference.applicationDeadline, days: APPLICATION_REMINDER_DAYS })
		? // keyed by the deadline: a deadline moved later gets its own reminder
			[
				email({
					kind: 'APPLICATION_DEADLINE_REMINDER',
					person,
					subjectKey: currentRoundKey({
						key: conference.applicationDeadline.toISOString().slice(0, 10),
						now,
						date: conference.applicationDeadline,
						days: APPLICATION_REMINDER_DAYS
					}),
					extra: { remindsOf: conference.applicationDeadline }
				})
			]
		: [];

const certificate: Rule = ({ conference }, person) =>
	conference.state === 'POST' && conference.certificateAvailable && person.didAttend
		? [email({ kind: 'CERTIFICATE_AVAILABLE', person, subjectKey: 'certificate' })]
		: [];

const studentsLinked: Rule = ({ studentsOf }, person) =>
	studentsOf(person).map((student) =>
		email({
			kind: 'SUPERVISOR_STUDENT_LINKED',
			person,
			subjectKey: student.participantId,
			extra: { student }
		})
	);

/** Every review of a paper the person wrote, whenever it is written. */
const paperReviewed: Rule = ({ reviewsOf }, person) =>
	reviewsOf(person).map((review) =>
		email({ kind: 'PAPER_REVIEWED', person, subjectKey: review.id, extra: { review } })
	);

/**
 * Whether the mail about a reader's oldest unread message is due: a participant once it waited
 * `UNREAD_MESSAGE_MAIL_MINUTES`, a team member once it waited their own delay and the pause after
 * their last such mail is over (`notifyTiming`).
 */
function unreadMailDue({
	writtenAt,
	timing,
	now
}: {
	writtenAt: Date;
	timing: TeamNotifyTiming | undefined;
	now: Date;
}) {
	return (
		waitedLongEnough({
			since: writtenAt,
			now,
			delayMinutes: timing?.delayMinutes ?? UNREAD_MESSAGE_MAIL_MINUTES
		}) &&
		cooledDown({
			lastToldAt: timing?.lastUnreadMailAt ?? null,
			now,
			cooldownMinutes: timing?.cooldownMinutes ?? 0
		})
	);
}

/**
 * One mail per reader once their oldest unread chat message is due (`unreadMailDue`), keyed by
 * that message: no second mail while they have not read, and a new one when something else is
 * left unread after they did.
 */
function unreadMessages({ snapshot, now }: { snapshot: EmailSnapshot; now: Date }): DueEmail[] {
	const people = new Map(snapshot.people.map((person) => [person.participantId, person]));
	const team = new Map(snapshot.team.map((member) => [member.id, member]));
	return snapshot.unreadMessages.flatMap((unread): DueEmail[] => {
		const base = { kind: 'UNREAD_MESSAGES' as const, subjectKey: unread.messageId };
		if ('participantId' in unread.reader) {
			const person = people.get(unread.reader.participantId);
			return person && unreadMailDue({ writtenAt: unread.writtenAt, timing: undefined, now })
				? [{ ...base, recipient: person.user, person }]
				: [];
		}
		const teamMember = team.get(unread.reader.teamMemberId);
		return teamMember &&
			unreadMailDue({ writtenAt: unread.writtenAt, timing: teamMember.notifyTiming, now })
			? [{ ...base, recipient: teamMember.user, teamMember }]
			: [];
	});
}

/** One mail per open report to each member of participant care, keyed by the report. */
function chatReported(snapshot: EmailSnapshot): DueEmail[] {
	const team = new Map(snapshot.team.map((member) => [member.id, member]));
	return snapshot.openReports.flatMap((report): DueEmail[] => {
		const teamMember = team.get(report.teamMemberId);
		return teamMember
			? [
					{
						kind: 'CHAT_REPORTED',
						subjectKey: report.reportId,
						recipient: teamMember.user,
						teamMember
					}
				]
			: [];
	});
}

/** An announcement's mail, keyed by the announcement and its `mailRevision`. */
export const announcementMail = ({
	announcement,
	recipient
}: SnapshotAnnouncementMail): DueEmail => ({
	kind: 'ANNOUNCEMENT',
	subjectKey: `${announcement.id}:${announcement.mailRevision}`,
	recipient,
	announcement
});

/** In the order a person's mails are listed. */
const RULES: Rule[] = [
	delegationRegistration,
	applicationSent,
	assignmentResult,
	supervisorSummary,
	acceptedEmails,
	chaseIntro,
	applicationReminder,
	surveyPublished,
	surveyReminders,
	certificate,
	studentsLinked,
	supervisorConnected,
	paperReviewed
];

/** Everybody on the team, once per membership: someone who leaves and comes back is welcomed again. */
const teamWelcome = (member: SnapshotTeamMember): DueEmail => ({
	kind: 'TEAM_WELCOME',
	subjectKey: member.id,
	recipient: member.user,
	teamMember: member
});

/** Everybody on the waiting list who has no seat yet, once per entry. */
const waitingListRegistered = (entry: SnapshotWaitingEntry): DueEmail => ({
	kind: 'WAITING_LIST_REGISTERED',
	subjectKey: entry.id,
	recipient: entry.user,
	waitingListEntry: entry
});

/**
 * Every mail the conference owes right now, whether or not it was sent already. `anyTimeBefore`
 * owes each reminder any time before its date rather than only in its last days: what the team
 * may send by hand.
 */
export function dueEmails({
	snapshot,
	now,
	anyTimeBefore = false
}: {
	snapshot: EmailSnapshot;
	now: Date;
	anyTimeBefore?: boolean;
}): DueEmail[] {
	const ctx = ruleContext({ snapshot, now, anyTimeBefore });
	return [
		...snapshot.people.flatMap((person) => RULES.flatMap((rule) => rule(ctx, person))),
		...snapshot.waitingList.map(waitingListRegistered),
		...snapshot.team.map(teamWelcome),
		...unreadMessages({ snapshot, now }),
		...chatReported(snapshot),
		...snapshot.announcementMails.map(announcementMail)
	];
}

/** The log key of a mail: unique per conference, kind, person and subject. */
export const emailKey = (email: { kind: EmailKind; userId: string | null; subjectKey: string }) =>
	`${email.kind}:${email.userId}:${email.subjectKey}`;
