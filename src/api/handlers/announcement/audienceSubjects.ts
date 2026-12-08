import { db } from '#api/db/db';
import type * as schema from '#api/db/schema/index';
import { ofAgeAtConference } from '#lib/helpers/ageChecker';
import { postalStatusOfDocuments, type DocumentStatus } from '#lib/documents/status';
import {
	documentStatusesOf,
	summaryByParticipant
} from '#api/handlers/documentSignature/documentStatusService';
import {
	inAudience,
	type Audience,
	type AudiencePart,
	type AudienceSubject
} from '#lib/helpers/announcements';

/**
 * The people of a conference as the announcements' audiences see them (`AudienceSubject`): every
 * participant, everybody waiting and the team. One loader for the feed (one person), the
 * recipient counts and the mails, so they agree on who an announcement is for.
 */

type Status = (typeof schema.administrativeStatus.enumValues)[number];

/** A person an announcement can reach, with who they are to the mails. */
export interface AudiencePerson {
	userId: string;
	/** Their participant row, for a participant. */
	participantId: string | null;
	/** Their membership, for somebody on the team. */
	teamMemberId: string | null;
	subject: AudienceSubject;
}

/** A participant row as the subjects are built from it. */
export interface ParticipantFacts {
	id: string;
	userId: string;
	birthday: Date | null;
	paymentStatus: Status;
	/** All their documents in one status; undefined while the conference published none. */
	documents: DocumentStatus | undefined;
	delegation: { roleId: string | null; committeeId: string | null } | null;
	single: { roleId: string | null } | null;
	/** Whether a supervisor comes along themselves, and whether any of their students holds a seat. */
	supervisor: { plansOwnAttendance: boolean; studentSeated: boolean } | null;
	surveyOptionIds: readonly string[];
}

const seatOf = (person: ParticipantFacts) => person.delegation?.roleId ?? person.single?.roleId;

type ConferenceState = (typeof schema.conferenceState.enumValues)[number];
type Conference = {
	state: ConferenceState;
	assignmentReleased: boolean;
	startConference: Date;
	ageOfMajority: number;
};

const SEATS_SETTLED: readonly ConferenceState[] = ['PREPARATION', 'ACTIVE', 'POST'];

/**
 * Whether "everyone" has narrowed to the people with a part in the conference: once it prepares
 * and the assignment is released. Before the release it stays everybody, or getting an
 * announcement would tell who holds a seat.
 */
export const everyoneIsSeated = ({
	state,
	assignmentReleased
}: Pick<Conference, 'state' | 'assignmentReleased'>) =>
	assignmentReleased && SEATS_SETTLED.includes(state);

/** Holds a seat, or supervises somebody who does (coming along or not). */
const hasPart = ({ person, seated }: { person: ParticipantFacts; seated: boolean }) =>
	seated || !!person.supervisor?.studentSeated;

/** How a participant row takes part; `undefined` for one that outlived its registration. */
function partOf(person: ParticipantFacts) {
	if (person.delegation) return 'DELEGATE' as const;
	if (person.single) return 'SINGLE' as const;
	if (person.supervisor) return 'SUPERVISOR' as const;
	return undefined;
}

/** Whether the person still has documents to sign or a problem with them. */
const paperworkOpen = (person: ParticipantFacts) =>
	!!person.documents && postalStatusOfDocuments(person.documents) !== 'DONE';

const WITHOUT_SEAT = { seated: false, roleId: null, committeeId: null } as const;

/** A supervisor who comes to the conference themselves, with a student who holds a seat. */
function comesAlong({ supervisor }: ParticipantFacts) {
	return !!supervisor && supervisor.plansOwnAttendance && supervisor.studentSeated;
}

/** What the audiences ask about a seat, all empty until the assignment is released. */
function seatFacts({ person, released }: { person: ParticipantFacts; released: boolean }) {
	if (!released) return WITHOUT_SEAT;
	const roleId = seatOf(person);
	if (!roleId) return { ...WITHOUT_SEAT, seated: comesAlong(person) };
	return { seated: true, roleId, committeeId: person.delegation?.committeeId ?? null };
}

function subjectOf({
	person,
	part,
	conference
}: {
	person: ParticipantFacts;
	part: NonNullable<ReturnType<typeof partOf>>;
	conference: Conference;
}): AudienceSubject {
	// without a birthday a minor, as everywhere
	const ofAge = ofAgeAtConference({
		startConference: conference.startConference,
		dateOfBirth: person.birthday,
		ageOfMajority: conference.ageOfMajority
	});
	const seat = seatFacts({ person, released: conference.assignmentReleased });
	return {
		part,
		everyone: !everyoneIsSeated(conference) || hasPart({ person, seated: seat.seated }),
		...seat,
		surveyOptionIds: person.surveyOptionIds,
		paymentOpen: seat.seated && person.paymentStatus !== 'DONE',
		paperworkOpen: seat.seated && paperworkOpen(person),
		ofAge,
		teamRoles: []
	};
}

/**
 * The subjects of a conference's participants. Before the assignment is released nobody holds a
 * seat as far as the audiences are concerned.
 */
export function participantSubjects({
	participants,
	conference
}: {
	participants: readonly ParticipantFacts[];
	conference: Conference;
}): AudiencePerson[] {
	return participants.flatMap((person) => {
		const part = partOf(person);
		return part
			? [
					{
						userId: person.userId,
						participantId: person.id,
						teamMemberId: null,
						subject: subjectOf({ person, part, conference })
					}
				]
			: [];
	});
}

/** A participant row as it is loaded, for `participantFacts`. */
export interface ParticipantRow {
	id: string;
	userId: string;
	paymentStatus: Status;
	user: { birthday: Date | null };
	delegationMember: {
		assignedCommitteeId: string | null;
		delegation: { assignedRoleId: string | null };
	} | null;
	singleParticipant: { assignedRoleId: string | null } | null;
	conferenceSupervisor: {
		plansOwnAttendenceAtConference: boolean;
		supervised: {
			delegationMember: { delegation: { assignedRoleId: string | null } } | null;
			singleParticipant: { assignedRoleId: string | null } | null;
		}[];
	} | null;
}

const holdsSeat = (
	student: NonNullable<ParticipantRow['conferenceSupervisor']>['supervised'][number]
) =>
	!!student.delegationMember?.delegation.assignedRoleId ||
	!!student.singleParticipant?.assignedRoleId;

/** The row as the subjects are built from it, with the survey options the person picked. */
export function participantFacts({
	row,
	surveyOptionIds,
	documents
}: {
	row: ParticipantRow;
	surveyOptionIds: readonly string[];
	documents?: DocumentStatus;
}): ParticipantFacts {
	const { delegationMember: member, singleParticipant: single, conferenceSupervisor } = row;
	return {
		id: row.id,
		userId: row.userId,
		birthday: row.user.birthday,
		paymentStatus: row.paymentStatus,
		documents,
		delegation: member && {
			roleId: member.delegation.assignedRoleId,
			committeeId: member.assignedCommitteeId
		},
		single: single && { roleId: single.assignedRoleId },
		supervisor: conferenceSupervisor && {
			plansOwnAttendance: conferenceSupervisor.plansOwnAttendenceAtConference,
			studentSeated: conferenceSupervisor.supervised.some(holdsSeat)
		},
		surveyOptionIds
	};
}

const NO_SEAT = {
	seated: false,
	committeeId: null,
	roleId: null,
	surveyOptionIds: [],
	paymentOpen: false,
	paperworkOpen: false
} as const;

/**
 * Everybody the conference's announcements can reach; with `userId` only that person. Undefined
 * for a conference that does not exist.
 */
export async function loadAudiencePeople({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId?: string;
}): Promise<AudiencePerson[] | undefined> {
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: { state: true, assignmentReleased: true, startConference: true, ageOfMajority: true }
	});
	if (!conference) return undefined;
	const own = userId ? { userId } : {};

	const [participants, answers, waiting, team, documentStatuses] = await Promise.all([
		db.query.conferenceParticipant.findMany({
			where: { conferenceId, ...own },
			columns: {
				id: true,
				userId: true,
				paymentStatus: true
			},
			with: {
				user: { columns: { birthday: true } },
				delegationMember: {
					columns: { assignedCommitteeId: true },
					with: { delegation: { columns: { assignedRoleId: true } } }
				},
				singleParticipant: { columns: { assignedRoleId: true } },
				conferenceSupervisor: {
					columns: { plansOwnAttendenceAtConference: true },
					// a supervisor who comes along is seated once one of their students is
					with: {
						supervised: {
							columns: { id: true },
							with: {
								delegationMember: {
									columns: { id: true },
									with: { delegation: { columns: { assignedRoleId: true } } }
								},
								singleParticipant: { columns: { assignedRoleId: true } }
							}
						}
					}
				}
			}
		}),
		db.query.surveyAnswer.findMany({
			where: { question: { conferenceId }, ...(userId ? { user: { id: userId } } : {}) },
			columns: { conferenceParticipantId: true, optionId: true }
		}),
		db.query.waitingListEntry.findMany({
			where: { conferenceId, assignedAt: { isNull: true }, ...own },
			columns: { userId: true },
			with: { user: { columns: { birthday: true } } }
		}),
		db.query.teamMember.findMany({
			where: { conferenceId, ...own },
			columns: { id: true, userId: true, role: true }
		}),
		documentStatusesOf({ conferenceId })
	]);
	const documents = summaryByParticipant(documentStatuses);

	const optionsOf = Map.groupBy(answers, (answer) => answer.conferenceParticipantId);
	const people = participantSubjects({
		conference,
		participants: participants.map((row) =>
			participantFacts({
				row,
				surveyOptionIds: (optionsOf.get(row.id) ?? []).map((answer) => answer.optionId),
				documents: documents.get(row.id)
			})
		)
	});

	// somebody with a registration is a participant, whatever the waiting list still says
	const registered = new Set(people.map((person) => person.userId));
	const teamByUser = Map.groupBy(team, (member) => member.userId);
	return [
		...people,
		...waiting
			.filter((entry) => !registered.has(entry.userId))
			.map((entry) => ({
				userId: entry.userId,
				participantId: null,
				teamMemberId: null,
				subject: {
					...NO_SEAT,
					part: 'WAITING_LIST' as const,
					// whoever still waits holds no seat
					everyone: !everyoneIsSeated(conference),
					ofAge: ofAgeAtConference({
						startConference: conference.startConference,
						dateOfBirth: entry.user.birthday,
						ageOfMajority: conference.ageOfMajority
					}),
					teamRoles: []
				}
			})),
		...[...teamByUser].map(([memberUserId, memberships]) => ({
			userId: memberUserId,
			participantId: null,
			teamMemberId: memberships[0].id,
			subject: {
				...NO_SEAT,
				part: 'TEAM' as const,
				everyone: false,
				ofAge: null,
				teamRoles: memberships.map((membership) => membership.role)
			}
		}))
	];
}

/** How many people an audience reaches, by how they take part. */
export interface AudienceCounts {
	total: number;
	delegates: number;
	singleParticipants: number;
	supervisors: number;
	waitingList: number;
	team: number;
}

const COUNTED_AS: Record<AudiencePart, Exclude<keyof AudienceCounts, 'total'>> = {
	DELEGATE: 'delegates',
	SINGLE: 'singleParticipants',
	SUPERVISOR: 'supervisors',
	WAITING_LIST: 'waitingList',
	TEAM: 'team'
};

/** Counts the people of `people` the audiences reach, each person once. */
export function countAudience({
	people,
	audiences: given
}: {
	people: readonly AudiencePerson[];
	audiences: readonly Audience[];
}): AudienceCounts {
	const counts: AudienceCounts = {
		total: 0,
		delegates: 0,
		singleParticipants: 0,
		supervisors: 0,
		waitingList: 0,
		team: 0
	};
	const seen = new Set<string>();
	for (const { userId, subject } of people) {
		if (seen.has(userId) || !inAudience({ subject, audiences: given })) continue;
		seen.add(userId);
		counts.total++;
		counts[COUNTED_AS[subject.part]]++;
	}
	return counts;
}
