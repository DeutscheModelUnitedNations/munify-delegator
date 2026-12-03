/**
 * Fixture for handing out functions in the team table (e2e/team/team-function-table.spec.ts).
 *
 * A conference of its own in PREPARATION with two committees (TFGV, TFSR) and the press as a
 * custom role. The team: project management, Chris Chair chairing TFGV, and Milan Mitglied without
 * any function. Every run starts with just that one function.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../src/api/db/schema';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertConference, upsertGvAndSr } from './conference';
import { upsertPressRole } from './conferenceRole';
import { resetTeam } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

const user = (name: string) => `e2e-tft-${name}`;

export const teamFunctionTableFixture = {
	conferenceId: 'e2e00000conference0000tft',
	gvId: 'e2e00000tftcommittee00001',
	srId: 'e2e00000tftcommittee00002',
	gv: 'TFGV',
	sr: 'TFSR',
	pressRoleId: 'e2e00000tftrole0000000001',
	pressName: 'E2E Funktionspresse',
	team: {
		management: { id: user('pm'), given: 'Petra', family: 'Projekt', role: 'PROJECT_MANAGEMENT' },
		chair: { id: user('chair'), given: 'Chris', family: 'Chair', role: 'MEMBER' },
		member: { id: user('member'), given: 'Milan', family: 'Mitglied', role: 'MEMBER' }
	}
} as const;

export async function seedTeamFunctionTable(db: NodePgDatabase) {
	const fixture = teamFunctionTableFixture;
	const { conferenceId } = fixture;
	await upsertConference(db, {
		id: conferenceId,
		title: 'E2E Team Functions Conference',
		state: 'PREPARATION',
		nations: { deu: 'de' }
	});
	await upsertGvAndSr(db, { fixture, nations: ['deu'] });
	const team = Object.values(fixture.team);
	await upsertUsers(
		db,
		team.map((person) => ({
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: person.id,
			givenName: person.given,
			familyName: person.family
		}))
	);
	await upsertPressRole(db, { conferenceId, id: fixture.pressRoleId, name: fixture.pressName });
	// drops every function a run handed out
	await resetTeam(db, { conferenceId, team });
	await db.insert(schema.teamFunction).values({
		teamMemberId: `e2e-team-${fixture.team.chair.id}`,
		committeeId: fixture.gvId,
		kind: 'CHAIR'
	});
}
