/**
 * Fixtures for the supervised papers spec (e2e/dashboard/supervised-papers.spec.ts).
 *
 * A conference of its own in preparation, with one delegation for Germany: Paula Penned and Sven
 * Supervised. Theo Teacher supervises only Sven, so Paula is a hidden member to him. Each of them
 * handed in a position paper, and Theo reads both (the submitted papers of a delegation he
 * supervises) but not who Paula is.
 *
 * Nothing changes these rows, so reruns only write them again.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertCommittee, upsertConference } from './conference';
import { seatNations, upsertNationRole } from './conferenceRole';
import { upsertSubmittedPaper } from './paper';
import { upsertParticipant } from './participant';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_SUPERVISED_PAPERS_CONFERENCE_ID = 'e2e00000conference0000043';

export const E2E_SUPERVISED_PAPERS_PEOPLE = {
	paula: { id: 'e2e-suppapers-paula', given: 'Paula', family: 'Penned' },
	sven: { id: 'e2e-suppapers-sven', given: 'Sven', family: 'Supervised' },
	theo: { id: 'e2e-suppapers-theo', given: 'Theo', family: 'Teacher' }
} as const;

const DELEGATION_ID = 'e2e00000suppapersdelegati1';
const PAPER_IDS = { paula: 'e2e00000suppaperspaper0001', sven: 'e2e00000suppaperspaper0002' };

const contentOf = (text: string) =>
	JSON.stringify({
		type: 'doc',
		content: [{ type: 'paragraph', content: [{ type: 'text', text }] }]
	});

export async function seedSupervisedPapers(db: NodePgDatabase) {
	const conferenceId = E2E_SUPERVISED_PAPERS_CONFERENCE_ID;
	await upsertConference(db, {
		id: conferenceId,
		title: 'E2E Supervised Papers Conference',
		state: 'PREPARATION',
		nations: { DEU: 'DE' }
	});
	await db
		.update(schema.conference)
		.set({ assignmentReleased: true, assignmentReleasedAt: new Date() })
		.where(eq(schema.conference.id, conferenceId));

	const { paula, sven, theo } = E2E_SUPERVISED_PAPERS_PEOPLE;
	await upsertUsers(
		db,
		[paula, sven, theo].map((person) => ({
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: person.id,
			givenName: person.given,
			familyName: person.family
		}))
	);

	const committee = await upsertCommittee(
		db,
		conferenceId,
		{ id: 'e2e00000suppaperscommittee', name: 'Generalversammlung', abbreviation: 'GV' },
		0
	);
	await seatNations(db, committee, ['DEU']);
	const agendaItem = {
		id: 'e2e00000suppapersagendaite',
		title: 'E2E Supervised Papers Topic',
		committeeId: committee.id
	};
	await db
		.insert(schema.committeeAgendaItem)
		.values(agendaItem)
		.onConflictDoUpdate({ target: schema.committeeAgendaItem.id, set: agendaItem });

	const delegation = {
		...makeSeedDelegation({ conferenceId, applied: true }),
		id: DELEGATION_ID,
		entryCode: 'SUPPAPDEU',
		assignedRoleId: await upsertNationRole(db, conferenceId, 'DEU')
	};
	await db
		.insert(schema.delegation)
		.values(delegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: delegation });

	const participantIds = { paula: '', sven: '' };
	for (const [key, person, isHeadDelegate] of [
		['paula', paula, true],
		['sven', sven, false]
	] as const) {
		participantIds[key] = await upsertParticipant(db, conferenceId, person.id);
		const member = {
			...makeSeedDelegationMember({
				delegationId: DELEGATION_ID,
				conferenceParticipantId: participantIds[key],
				assignedCommitteeId: committee.id,
				isHeadDelegate
			}),
			id: `e2e-suppapers-member-${key}`
		};
		await db
			.insert(schema.delegationMember)
			.values(member)
			.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });
	}

	// Theo supervises Sven, not Paula
	const supervisor = {
		id: 'e2e00000suppaperssupervis1',
		conferenceParticipantId: await upsertParticipant(db, conferenceId, theo.id),
		plansOwnAttendenceAtConference: true,
		connectionCode: 'SUPPAPTHEO'
	};
	await db
		.insert(schema.conferenceSupervisor)
		.values(supervisor)
		.onConflictDoUpdate({ target: schema.conferenceSupervisor.id, set: supervisor });
	await db
		.insert(schema.supervision)
		.values({ a: supervisor.id, b: participantIds.sven })
		.onConflictDoNothing();

	await db
		.delete(schema.paperVersion)
		.where(inArray(schema.paperVersion.paperId, Object.values(PAPER_IDS)));
	for (const key of ['paula', 'sven'] as const) {
		await upsertSubmittedPaper(db, {
			id: PAPER_IDS[key],
			authorParticipantId: participantIds[key],
			delegationId: DELEGATION_ID,
			agendaItemId: agendaItem.id,
			content: contentOf(`The position ${key} handed in.`)
		});
	}
}
