import { faker } from '@faker-js/faker';
import { makeSeedConference } from '../seed-data/conference';
import { conferenceImageJpeg } from '../seed-data/conferenceImage';
import { addSeedFile } from './files';
import { seedSchoolId } from './schools';
import type { DevAccountSub } from '../seed-data/devAccounts';
import { createConferenceSeed, type ConferenceSeed, type SeedWorld } from './context';
import {
	addAttendance,
	addDelegation,
	addPayment,
	addSingle,
	addStatus,
	addSupervisor,
	allDone,
	type RolePreference,
	type StatusPlan
} from './participants';
import {
	COMMITTEE_CATALOG,
	CUSTOM_ROLE_CATALOG,
	NSA_CATALOG,
	seedConferenceId,
	type ConferencePlan
} from './plans';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The nation every participant persona's delegation represents in the assigned conferences. */
export const PERSONA_NATION = 'deu';
/** How many committees seat the persona nation, so each of its three delegates gets one. */
const PERSONA_COMMITTEES = 3;

/** The points for discussion of each committee's first agenda item. */
const DISCUSSION_POINTS = [
	'Welche Lösungen haben sich in anderen Regionen bewährt?',
	'Wer trägt die Kosten, und wie werden sie fair verteilt?',
	'Welche Rolle spielen nichtstaatliche Akteure bei der Umsetzung?'
];

const AGENDA_TOPICS = [
	'Klimaschutz und Anpassung',
	'Cybersicherheit',
	'Zugang zu sauberem Wasser',
	'Schutz von Geflüchteten',
	'Nukleare Abrüstung',
	'Bildung für alle',
	'Pandemievorsorge',
	'Sicherheit auf See',
	'Künstliche Intelligenz',
	'Ernährungssicherheit',
	'Pressefreiheit',
	'Rechte indigener Völker'
] as const;

const REVIEW_HELP = ['UNSPECIFIED', 'HELP_NEEDED', 'NO_HELP_WANTED'] as const;

/** The PDF templates a conference prints its documents on. */
export interface ConferenceTemplates {
	contract: Uint8Array;
	guardianConsent: Uint8Array;
	mediaConsent: Uint8Array;
	termsAndConditions: Uint8Array;
	certificate: Uint8Array;
}

/** The conference row and what every conference has: committees, agenda, actors and roles. */
export function buildConferenceStructure({
	world,
	plan,
	templates
}: {
	world: SeedWorld;
	plan: ConferencePlan;
	templates: ConferenceTemplates;
}): ConferenceSeed {
	const at = (days: number) => new Date(Date.now() + days * DAY_MS);
	const startConference = at(plan.days.startConference);
	startConference.setHours(9, 0, 0, 0);
	const endConference = at(plan.days.endConference);
	endConference.setHours(17, 0, 0, 0);

	const conferenceId = seedConferenceId(plan.key);
	const file = ({
		field,
		bytes,
		mimeType = 'application/pdf'
	}: {
		field: string;
		bytes: Uint8Array;
		mimeType?: string;
	}) =>
		addSeedFile({
			batch: world.batch,
			file: {
				conferenceId,
				kind: 'conference',
				field,
				bytes,
				mimeType,
				fileName: `${field}.${mimeType === 'application/pdf' ? 'pdf' : 'jpg'}`
			}
		});
	const template = (field: keyof ConferenceTemplates) =>
		plan.with.templates ? file({ field, bytes: templates[field] }) : null;

	const conference = {
		...makeSeedConference({
			state: plan.conference.state,
			applicationDeadline: at(plan.days.applicationDeadline),
			startConference,
			endConference
		}),
		id: conferenceId,
		location: 'Hannover',
		language: 'deu',
		website: 'https://example.org',
		currency: 'EUR',
		feeAmount: 85,
		linkToPreparationGuide: 'https://example.org/vorbereitung',
		imageFileId: file({ field: 'image', bytes: conferenceImageJpeg, mimeType: 'image/jpeg' }),
		contractFileId: template('contract'),
		guardianConsentFileId: template('guardianConsent'),
		mediaConsentFileId: template('mediaConsent'),
		termsAndConditionsFileId: template('termsAndConditions'),
		certificateFileId: template('certificate'),
		unlockPayments: false,
		unlockPostals: false,
		assignmentReleased: plan.assigned,
		assignmentReleasedAt: plan.assigned ? at(plan.days.applicationDeadline) : null,
		paymentDeadline: plan.days.paymentDeadline === undefined ? null : at(plan.days.paymentDeadline),
		postalDeadline: plan.days.postalDeadline === undefined ? null : at(plan.days.postalDeadline),
		...plan.conference
	};
	world.batch.conference.push(conference);
	const cs = createConferenceSeed({ world, plan, conference, startConference });

	COMMITTEE_CATALOG.slice(0, plan.crowd.committees).forEach((entry, index) => {
		const committeeId = cs.rowId(`committee-${entry.abbreviation.toLowerCase()}`);
		const others = world.nations.filter((nation) => nation !== PERSONA_NATION);
		const nations = faker.helpers.arrayElements(others, {
			min: plan.crowd.nationsPerCommittee[0],
			max: plan.crowd.nationsPerCommittee[1]
		});
		if (index < PERSONA_COMMITTEES) nations.push(PERSONA_NATION);

		world.batch.committee.push({
			id: committeeId,
			conferenceId: cs.id,
			name: entry.name,
			abbreviation: entry.abbreviation,
			numOfSeatsPerDelegation: index === 0 ? 1 : faker.number.int({ min: 1, max: 2 }),
			resolutionHeadline: faker.helpers.maybe(() => `Resolution der ${entry.name}`) ?? null
		});
		world.batch.committeeToRole.push(
			...nations.map((nation) => ({ a: committeeId, b: cs.nationRoleId(nation) }))
		);

		const agendaItemIds = [0, 1].map((item) => {
			const agendaItemId = `${committeeId}-agenda-${item}`;
			world.batch.committeeAgendaItem.push({
				id: agendaItemId,
				committeeId,
				title: AGENDA_TOPICS[(index * 2 + item) % AGENDA_TOPICS.length],
				teaserText: item === 0 ? faker.lorem.sentence() : null,
				reviewHelpStatus: REVIEW_HELP[(index * 2 + item) % REVIEW_HELP.length],
				// the first topic has points for discussion, the second none (its guide page lists
				// them in its text, as pages taken over from the old guide do)
				discussionPoints: item === 0 ? DISCUSSION_POINTS : []
			});
			return agendaItemId;
		});

		cs.committees.push({
			id: committeeId,
			name: entry.name,
			abbreviation: entry.abbreviation,
			nations,
			agendaItemIds
		});
	});

	NSA_CATALOG.slice(0, plan.crowd.nonStateActors).forEach((entry, index) => {
		const nonStateActorId = cs.rowId(`nsa-${entry.abbreviation.toLowerCase()}`);
		world.batch.conferenceRole.push({
			id: nonStateActorId,
			conferenceId: cs.id,
			kind: 'NON_STATE_ACTOR',
			name: entry.name,
			abbreviation: entry.abbreviation,
			description: faker.lorem.sentence(),
			icon: entry.icon,
			// The persona actor seats a full delegation, so applying never trims it away.
			seatAmount: index === 0 ? 3 : faker.number.int({ min: 2, max: 3 })
		});
		cs.nonStateActorIds.push(nonStateActorId);
	});

	CUSTOM_ROLE_CATALOG.slice(0, plan.crowd.customRoles).forEach((entry, index) => {
		const roleId = cs.rowId(`role-${index}`);
		world.batch.conferenceRole.push({
			id: roleId,
			conferenceId: cs.id,
			kind: 'CUSTOM',
			name: entry.name,
			description: entry.description,
			icon: entry.icon,
			seatAmount: faker.number.int({ min: 2, max: 5 })
		});
		cs.customRoleIds.push(roleId);
	});

	return cs;
}

/** Seats a delegation of `size` would have as a nation: summed over the committees it sits in. */
export function nationSeats({ cs, nation }: { cs: ConferenceSeed; nation: string }) {
	return cs.committees
		.filter((committee) => committee.nations.includes(nation))
		.reduce((sum, committee) => {
			const row = cs.batch.committee.find((candidate) => candidate.id === committee.id);
			return sum + (row?.numOfSeatsPerDelegation ?? 1);
		}, 0);
}

/**
 * Role preferences a delegation of `size` can keep when it applies: the server drops every
 * nation or actor with fewer seats than members, so only roomy ones are offered.
 */
export function roomyPreferences({
	cs,
	size,
	count,
	options = {}
}: {
	cs: ConferenceSeed;
	size: number;
	count: number;
	options?: { withNonStateActor?: boolean; skip?: number };
}): RolePreference[] {
	const nations = [...new Set(cs.committees.flatMap((committee) => committee.nations))]
		.filter((nation) => nation !== PERSONA_NATION && nationSeats({ cs, nation }) >= size)
		.sort(
			(a, b) =>
				nationSeats({ cs, nation: b }) - nationSeats({ cs, nation: a }) || a.localeCompare(b)
		);
	const picked: RolePreference[] = nations
		.slice(options.skip ?? 0, (options.skip ?? 0) + count)
		.map((nation) => ({ nation }));
	if (options.withNonStateActor && cs.nonStateActorIds[0]) {
		picked[picked.length - 1] = { nonStateActorId: cs.nonStateActorIds[0] };
	}
	return picked;
}

/** A crowd participant's status: mostly fine, sometimes stuck, more settled the later it is. */
function crowdStatus(cs: ConferenceSeed): StatusPlan {
	const running = cs.plan.conference.state !== 'PREPARATION';
	const pick = () =>
		faker.helpers.weightedArrayElement([
			{ weight: running ? 18 : 6, value: 'DONE' as const },
			{ weight: running ? 1 : 3, value: 'PENDING' as const },
			{ weight: 1, value: 'PROBLEM' as const }
		]);
	const didAttend = cs.plan.with.attendance ? faker.datatype.boolean(0.9) : false;
	return {
		paymentStatus: pick(),
		termsAndConditions: pick(),
		guardianConsent: pick(),
		mediaConsent: pick(),
		mediaConsentStatus: faker.helpers.arrayElement([
			'NOT_SET',
			'ALLOWED_ALL',
			'PARTIALLY_ALLOWED',
			'NOT_ALLOWED'
		] as const),
		didAttend,
		// Whoever showed up got a card at the door
		withAccessCard: didAttend,
		withDocumentNumber: running || faker.datatype.boolean(0.5)
	};
}

/** How many of the crowd's registrations have applied, by the stage the conference is in. */
function crowdAppliedShare(plan: ConferenceSeed['plan']) {
	if (plan.key === 'registration') return 0.5;
	if (plan.key === 'pre') return 0;
	return plan.assigned ? 1 : 0.8;
}

interface CrowdDelegation {
	headId: string;
	userIds: string[];
	memberIds: string[];
}

/** The nations and non-state actors left for the crowd, in the order they hand them out. */
interface CrowdRolePools {
	nations: string[];
	actors: string[];
}

/** One delegation of the crowd: the `index`th, which decides its seat and its oddities. */
function addCrowdDelegation({
	cs,
	index,
	pools,
	appliedShare
}: {
	cs: ConferenceSeed;
	index: number;
	pools: CrowdRolePools;
	appliedShare: number;
}): CrowdDelegation {
	const { plan, world } = cs;
	// Three in four applicants get a seat; two in three of those a nation.
	const seated = plan.assigned && index % 4 !== 3;
	const nation = seated && index % 3 !== 2 ? pools.nations.pop() : undefined;
	const nonStateActorId = seated && !nation ? pools.actors.pop() : undefined;
	const committees = nation
		? cs.committees.filter((committee) => committee.nations.includes(nation))
		: [];

	const size = faker.number.int({ min: 2, max: 5 });
	// The first delegate of the first delegation is 27: the plausibility check flags them.
	const userIds = Array.from({ length: size }, (_unused, memberIndex) =>
		world.crowdUser({
			kind: 'participant',
			options: {
				ages: index === 0 && memberIndex === 1 ? [27, 27] : undefined,
				incomplete: index === 1 && memberIndex === 1
			}
		})
	);
	const { memberIds } = addDelegation({
		cs,
		plan: {
			applied: faker.datatype.boolean(appliedShare),
			members: userIds.map((userId, memberIndex) => ({
				userId,
				committeeId: committees.length > 0 ? committees[memberIndex % committees.length].id : null
			})),
			nation,
			nonStateActorId,
			preferences: roomyPreferences({
				cs,
				size: Math.min(size, 3),
				count: faker.number.int({ min: 3, max: 5 }),
				options: {
					withNonStateActor: faker.datatype.boolean(),
					skip: index % 4
				}
			})
		}
	});

	if ((nation || nonStateActorId) && plan.with.participantStatus) {
		addSeatedCrowdStatuses({ cs, index, userIds });
	}
	return { headId: userIds[0], userIds, memberIds: [...memberIds.values()] };
}

/** Statuses, attendance and (for every other delegation) a payment of a seated delegation. */
function addSeatedCrowdStatuses({
	cs,
	index,
	userIds
}: {
	cs: ConferenceSeed;
	index: number;
	userIds: string[];
}) {
	const review =
		cs.plan.conference.state === 'PREPARATION' ? CROWD_REVIEW_CASES.get(index) : undefined;
	for (const userId of userIds) {
		const plan = crowdStatus(cs);
		const statusId = addStatus({
			cs,
			userId,
			plan: review ? { ...plan, paymentStatus: 'NEEDS_HUMAN_REVIEW' } : plan
		});
		if (cs.plan.with.attendance && faker.datatype.boolean(0.9)) {
			addAttendance({
				cs,
				statusId,
				recordedById: 'dev-team-member',
				occasions: ['Check-in Tag 1']
			});
		}
	}
	if (review) {
		addReviewCase({ cs, kind: review, userIds });
	} else if (index % 2 === 0) {
		const received = faker.datatype.boolean(0.7);
		addPayment({
			cs,
			payerId: userIds[0],
			forUserIds: userIds,
			received,
			// most arrive through the bank payment sync, the rest were confirmed by hand
			bankTransfers:
				received && faker.datatype.boolean(0.8)
					? [{ amount: (cs.conference.feeAmount ?? 0) * userIds.length, result: 'RECEIVED' }]
					: []
		});
	}
}

type CrowdReviewCase = 'tooLow' | 'paidTwice' | 'twoReferencesTooHigh';

/**
 * Delegations of a conference in preparation whose payment the bank payment sync left for the
 * payments page to decide, one of each kind of case it shows. Their transfers have ids of their own
 * (51 on, above the random ones), since the page makes one case of each transfer.
 */
const CROWD_REVIEW_CASES = new Map<number, CrowdReviewCase>([
	[2, 'tooLow'],
	[4, 'paidTwice'],
	[6, 'twoReferencesTooHigh']
]);

/** A review case: the delegation's payment(s) and the transfer that flagged them. */
function addReviewCase({
	cs,
	kind,
	userIds
}: {
	cs: ConferenceSeed;
	kind: CrowdReviewCase;
	userIds: string[];
}) {
	const fee = cs.conference.feeAmount ?? 0;
	if (kind === 'tooLow') {
		// one fee short: somebody of the delegation was left out of the transfer
		addPayment({
			cs,
			payerId: userIds[0],
			forUserIds: userIds,
			received: false,
			bankTransfers: [
				{ externalId: 51, amount: fee * (userIds.length - 1), result: 'AMOUNT_MISMATCH' }
			]
		});
	} else if (kind === 'paidTwice') {
		const amount = fee * userIds.length;
		addPayment({
			cs,
			payerId: userIds[0],
			forUserIds: userIds,
			received: true,
			bankTransfers: [
				{ amount, result: 'RECEIVED' },
				{ externalId: 52, amount, result: 'ALREADY_RECEIVED' }
			]
		});
	} else {
		// two references paid in one transfer, with a little more than both ask for
		const [first, ...others] = userIds;
		const shared = {
			externalId: 53,
			amount: fee * userIds.length + 5,
			result: 'AMOUNT_MISMATCH' as const
		};
		addPayment({
			cs,
			payerId: first,
			forUserIds: [first],
			received: false,
			bankTransfers: [shared]
		});
		addPayment({
			cs,
			payerId: first,
			forUserIds: others,
			received: false,
			bankTransfers: [shared]
		});
		// one transfer: one sender, and a purpose naming both references
		const rows = cs.batch.bankTransfer.slice(-2);
		const purpose = `Beiträge ${rows.map((row) => row.paymentTransactionId).join(' ')}`;
		for (const row of rows) Object.assign(row, { counterparty: rows[0].counterparty, purpose });
	}
}

/** The crowd's single participants; returns their ids. */
function addCrowdSingles({ cs, appliedShare }: { cs: ConferenceSeed; appliedShare: number }) {
	const { plan, world } = cs;
	const singleIds: string[] = [];
	for (let index = 0; index < plan.crowd.singles; index++) {
		const userId = world.crowdUser({ kind: 'participant' });
		const roleId =
			plan.assigned && index % 4 !== 3 ? faker.helpers.arrayElement(cs.customRoleIds) : undefined;
		singleIds.push(
			addSingle({
				cs,
				plan: {
					userId,
					applied: faker.datatype.boolean(appliedShare),
					roleId,
					preferences: faker.helpers.arrayElements(cs.customRoleIds, { min: 1, max: 3 })
				}
			})
		);
		if (roleId && plan.with.participantStatus) addStatus({ cs, userId, plan: crowdStatus(cs) });
	}
	return singleIds;
}

/** The crowd's supervisors, each with a delegation or two and a few single participants. */
function addCrowdSupervisors({
	cs,
	crowdDelegations,
	singleIds
}: {
	cs: ConferenceSeed;
	crowdDelegations: CrowdDelegation[];
	singleIds: string[];
}) {
	const { plan, world } = cs;
	for (let index = 0; index < plan.crowd.supervisors; index++) {
		const students = faker.helpers.arrayElements(crowdDelegations, { min: 1, max: 2 });
		const userId = world.crowdUser({
			kind: 'supervisor',
			options: {
				// The first supervisor is 19: the plausibility check flags them as too young.
				ages: index === 0 ? [19, 19] : undefined
			}
		});
		addSupervisor({
			cs,
			plan: {
				userId,
				attends: faker.datatype.boolean(0.7),
				memberIds: students.flatMap((delegation) => delegation.memberIds),
				singleIds: faker.helpers.arrayElements(singleIds, { min: 0, max: 2 })
			}
		});
		if (plan.with.participantStatus) addStatus({ cs, userId, plan: crowdStatus(cs) });
	}
}

/**
 * Anonymous participants around the personas, so tables, statistics, the assignment tools and
 * the seat overview have volume. Runs after the personas, whose fixed codes and nation are then
 * already taken.
 */
export function addCrowd(cs: ConferenceSeed) {
	const pools: CrowdRolePools = {
		nations: faker.helpers.shuffle(
			[...new Set(cs.committees.flatMap((committee) => committee.nations))].filter(
				(nation) => nation !== PERSONA_NATION
			)
		),
		actors: faker.helpers.shuffle(cs.nonStateActorIds.slice(1))
	};
	const appliedShare = crowdAppliedShare(cs.plan);

	const crowdDelegations = Array.from({ length: cs.plan.crowd.delegations }, (_unused, index) =>
		addCrowdDelegation({ cs, index, pools, appliedShare })
	);
	const singleIds = addCrowdSingles({ cs, appliedShare });
	addCrowdSupervisors({ cs, crowdDelegations, singleIds });

	cs.crowdDelegations = crowdDelegations;
}

export interface WaitingListEntryPlan {
	assigned?: boolean;
	hidden?: boolean;
	/** When the person signed up; their place on the list follows from it. */
	createdAt?: Date;
}

export function addWaitingListEntry({
	cs,
	userId,
	plan = {}
}: {
	cs: ConferenceSeed;
	userId: string;
	plan?: WaitingListEntryPlan;
}) {
	cs.batch.waitingListEntry.push({
		conferenceId: cs.id,
		userId,
		schoolId: faker.helpers.maybe(() => seedSchoolId(cs.batch), { probability: 0.9 }) ?? null,
		experience: faker.lorem.sentence(),
		motivation: faker.lorem.sentences(2),
		requests: faker.helpers.maybe(() => 'Gerne zusammen mit meiner Freundin') ?? null,
		assignedAt: plan.assigned ? faker.date.recent({ days: 20 }) : null,
		hidden: plan.hidden ?? false,
		...(plan.createdAt ? { createdAt: plan.createdAt, updatedAt: plan.createdAt } : {})
	});
}

/**
 * The waiting list, sized from the seats and participants so the status light shows `target`:
 * a few entries leave vacancies, more than twenty beyond the free seats make the list long.
 */
export function addWaitingList({
	cs,
	personaUserId
}: {
	cs: ConferenceSeed;
	personaUserId: DevAccountSub;
}) {
	const target = cs.plan.with.waitingList;
	if (!target) return;

	const seats =
		cs.committees.reduce((sum, committee) => sum + committee.nations.length, 0) +
		cs.nonStateActorIds.length;
	const freeSeats = Math.max(seats - cs.acceptedUsers.length, 0);
	const entries = target === 'VACANCIES' ? 5 : freeSeats + 25;
	const entry = ({
		userId,
		overrides = {}
	}: {
		userId: string;
		overrides?: WaitingListEntryPlan;
	}) => addWaitingListEntry({ cs, userId, plan: overrides });

	entry({ userId: personaUserId });
	// Two who already got a seat from the list, and two hidden as duplicates or no-shows.
	const seatedFromList = cs.crowdDelegations.flatMap((delegation) => delegation.userIds).slice(-2);
	for (const userId of seatedFromList) entry({ userId, overrides: { assigned: true } });
	for (let index = 0; index < 2; index++)
		entry({ userId: cs.world.crowdUser({ kind: 'participant' }), overrides: { hidden: true } });
	for (let index = 5; index < entries; index++)
		entry({ userId: cs.world.crowdUser({ kind: 'participant' }) });
}

/** Everyone signed, paid and present, apart from what `overrides` says. */
export const doneAndPresent = (overrides: StatusPlan = {}): StatusPlan => ({
	...allDone,
	didAttend: true,
	...overrides
});
