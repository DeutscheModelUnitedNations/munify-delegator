/**
 * Fixture for the public seat overview's filters (e2e/dashboard/seats-overview.spec.ts).
 *
 * A conference in the registration phase with two committees: "Filter Alpha" (FAL) seats Germany,
 * France and Kenya, "Filter Beta" (FBE) Germany and Brazil, one seat each. So Germany holds two
 * seats, the others one, and only Germany sits in both committees.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { upsertAgendaItems, upsertCommittee, upsertConference } from './conference';
import { seatNations } from './conferenceRole';

export const E2E_SEAT_OVERVIEW = {
	conference: 'e2e00000conference0000sov',
	alpha: 'e2e00000seatoverviewalpha',
	beta: 'e2e00000seatoverviewbeta0',
	agendaItem: 'e2e00000seatoverviewitem1'
} as const;

export async function seedSeatOverview(db: NodePgDatabase) {
	const e = E2E_SEAT_OVERVIEW;
	await upsertConference(db, {
		id: e.conference,
		title: 'E2E Seat Overview',
		state: 'PARTICIPANT_REGISTRATION',
		nations: { DEU: 'DE', FRA: 'FR', KEN: 'KE', BRA: 'BR' }
	});
	const alpha = await upsertCommittee(
		db,
		e.conference,
		{ id: e.alpha, name: 'Filter Alpha', abbreviation: 'FAL' },
		0
	);
	const beta = await upsertCommittee(
		db,
		e.conference,
		{ id: e.beta, name: 'Filter Beta', abbreviation: 'FBE' },
		1
	);
	await upsertAgendaItems(db, {
		committeeId: alpha.id,
		items: [[e.agendaItem, 'Sauberes Wasser']]
	});
	await seatNations(db, alpha, ['DEU', 'FRA', 'KEN']);
	await seatNations(db, beta, ['DEU', 'BRA']);
}
