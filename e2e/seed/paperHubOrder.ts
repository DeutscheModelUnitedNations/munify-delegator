/**
 * Fixtures for the paper hub's loading and default order (e2e/papers/paper-hub-order.spec.ts).
 *
 * A conference in preparation with one committee and two agenda items: nobody wrote on the second,
 * five delegations wrote a position paper each on the first, in every review status. Their latest
 * submissions are spread over January so the reviewers' default order is unambiguous:
 * submitted (Italy, then Germany), revised (Spain, revised after its first version was sent back),
 * changes requested (Poland), accepted (France, submitted first of all).
 *
 * Every run puts the papers back as they are here.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertCommittee, upsertConference, upsertSeatedDelegations } from './conference';
import { seatNations } from './conferenceRole';
import { upsertParticipant } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

type PaperStatus = (typeof schema.paper.$inferInsert)['status'] & string;

/** Each delegation's nation and paper: its status, and its versions' dates and statuses */
const PAPERS = [
	{ nation: 'FRA', alpha2: 'FR', status: 'ACCEPTED', versions: [['2026-01-01', 'ACCEPTED']] },
	{ nation: 'DEU', alpha2: 'DE', status: 'SUBMITTED', versions: [['2026-01-05', 'SUBMITTED']] },
	{ nation: 'ITA', alpha2: 'IT', status: 'SUBMITTED', versions: [['2026-01-02', 'SUBMITTED']] },
	{
		nation: 'ESP',
		alpha2: 'ES',
		status: 'REVISED',
		versions: [
			['2026-01-01', 'CHANGES_REQUESTED'],
			['2026-01-08', 'REVISED']
		]
	},
	{
		nation: 'POL',
		alpha2: 'PL',
		status: 'CHANGES_REQUESTED',
		versions: [['2026-01-03', 'CHANGES_REQUESTED']]
	}
] as const satisfies readonly {
	nation: string;
	alpha2: string;
	status: PaperStatus;
	versions: readonly (readonly [string, PaperStatus])[];
}[];

const idOf = (kind: string, nation: string): string => `e2e0000order${kind}${nation.toLowerCase()}`;

export const E2E_PAPER_ORDER = {
	conference: 'e2e00000conference0000044',
	committee: 'e2e00000ordercommittee001',
	agendaItems: { withPapers: 'e2e00000orderagendaitem01', empty: 'e2e00000orderagendaitem02' },
	reviewer: 'e2e-order-reviewer',
	/** The delegations' nations in the reviewers' default order */
	expectedOrder: ['ITA', 'DEU', 'ESP', 'POL', 'FRA']
} as const;

/** The paper of the delegation of `nation` (alpha-3) */
export const e2ePaperOrderPaperId = (nation: string) => idOf('paper00', nation);

export const E2E_PAPER_ORDER_TITLES = {
	withPapers: 'E2E Order Topic With Papers',
	empty: 'E2E Order Topic Without Papers'
} as const;

export async function seedPaperHubOrder(db: NodePgDatabase) {
	const p = E2E_PAPER_ORDER;
	const authors = PAPERS.map(({ nation }) => `e2e-order-author-${nation.toLowerCase()}`);
	await upsertUsers(
		db,
		[p.reviewer, ...authors].map((id) => ({ ...makeSeedUser(), ...COMPLETE_PROFILE, id }))
	);

	await upsertConference(db, {
		id: p.conference,
		title: 'E2E Paper Hub Order',
		state: 'PREPARATION',
		nations: Object.fromEntries(PAPERS.map(({ nation, alpha2 }) => [nation, alpha2]))
	});

	const committee = await upsertCommittee(
		db,
		p.conference,
		{ id: p.committee, name: 'E2E Order Committee', abbreviation: 'EOC' },
		0
	);
	for (const [id, title] of [
		[p.agendaItems.withPapers, E2E_PAPER_ORDER_TITLES.withPapers],
		[p.agendaItems.empty, E2E_PAPER_ORDER_TITLES.empty]
	] as const) {
		const row = { id, title, committeeId: committee.id };
		await db
			.insert(schema.committeeAgendaItem)
			.values(row)
			.onConflictDoUpdate({ target: schema.committeeAgendaItem.id, set: row });
	}
	await seatNations(
		db,
		committee,
		PAPERS.map(({ nation }) => nation)
	);
	await upsertSeatedDelegations(db, {
		conferenceId: p.conference,
		delegations: PAPERS.map(({ nation }) => [idOf('delegation', nation), nation] as const)
	});
	await upsertTeamMember(db, p.conference, p.reviewer, 'REVIEWER');

	const paperIds = PAPERS.map(({ nation }) => e2ePaperOrderPaperId(nation));
	await db.delete(schema.paperVersion).where(inArray(schema.paperVersion.paperId, paperIds));

	for (const [index, { nation, status, versions }] of PAPERS.entries()) {
		const delegationId = idOf('delegation', nation);
		const authorParticipantId = await upsertParticipant(db, p.conference, authors[index]);
		const member = {
			...makeSeedDelegationMember({
				delegationId,
				conferenceParticipantId: authorParticipantId,
				isHeadDelegate: true
			}),
			id: idOf('member0', nation),
			assignedCommitteeId: committee.id
		};
		await db
			.insert(schema.delegationMember)
			.values(member)
			.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });

		const paper = {
			id: paperIds[index],
			authorParticipantId,
			delegationId,
			agendaItemId: p.agendaItems.withPapers,
			status,
			type: 'POSITION_PAPER' as const,
			firstSubmittedAt: new Date(versions[0][0])
		};
		await db
			.insert(schema.paper)
			.values(paper)
			.onConflictDoUpdate({ target: schema.paper.id, set: paper });
		for (const [number, [date, versionStatus]] of versions.entries()) {
			await db.insert(schema.paperVersion).values({
				id: `${paper.id}v${number + 1}`,
				version: number + 1,
				content: { type: 'doc', content: [] },
				paperId: paper.id,
				status: versionStatus,
				createdAt: new Date(date)
			});
		}
	}
}
