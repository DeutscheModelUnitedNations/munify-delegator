/**
 * Fixtures for the messages section of the statistics (e2e/dashboard/message-statistics.spec.ts).
 *
 * A conference of its own with the roles released: Pia and Paul hold a custom role each. Pia
 * wrote participant care six times (answered once), Paul the trusted persons once, and the two
 * wrote each other five times; Cara of participant care is on its team. A second conference has
 * no chats at all, with Cleo of participant care. The statistics views are refreshed after seeding, as the
 * `refresh-statistics` job would.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, sql } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedCustomConferenceRole } from '../../src/api/db/seed-data/conferenceRole';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { STATISTICS_VIEWS } from '../../src/api/db/statisticsViews';
import { upsertConference } from './conference';
import { upsertParticipant } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const MESSAGE_STATISTICS = {
	conferenceId: 'e2e00000conference0000mst',
	emptyConferenceId: 'e2e00000conference0000mse',
	roleId: 'e2e00000mstrole0000000001',
	piaId: 'e2e-mst-pia',
	paulId: 'e2e-mst-paul',
	caraId: 'e2e-mst-cara',
	cleoId: 'e2e-mst-cleo'
} as const;

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export async function seedMessageStatistics(db: NodePgDatabase) {
	const { conferenceId, emptyConferenceId, roleId, piaId, paulId, caraId, cleoId } =
		MESSAGE_STATISTICS;
	for (const [id, title] of [
		[conferenceId, 'E2E Message Statistics Conference'],
		[emptyConferenceId, 'E2E Message Statistics Empty Conference']
	] as const) {
		await upsertConference(db, { id, title, state: 'PREPARATION', nations: {} });
		await db
			.update(schema.conference)
			.set({ messagingEnabled: true, assignmentReleased: true })
			.where(eq(schema.conference.id, id));
	}

	const person = (id: string, givenName: string, familyName: string) => ({
		...makeSeedUser(),
		...COMPLETE_PROFILE,
		id,
		givenName,
		familyName
	});
	await upsertUsers(db, [
		person(piaId, 'Pia', 'Plauder'),
		person(paulId, 'Paul', 'Plauder'),
		person(caraId, 'Cara', 'Care'),
		person(cleoId, 'Cleo', 'Care')
	]);
	await upsertTeamMember(db, conferenceId, caraId, 'PARTICIPANT_CARE');
	await upsertTeamMember(db, emptyConferenceId, cleoId, 'PARTICIPANT_CARE');

	const role = {
		...makeSeedCustomConferenceRole({ conferenceId }),
		id: roleId,
		name: 'E2E Message Statistics Role'
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	const pia = await upsertParticipant(db, conferenceId, piaId);
	const paul = await upsertParticipant(db, conferenceId, paulId);
	for (const [name, participantId] of [
		['pia', pia],
		['paul', paul]
	] as const) {
		const single = {
			...makeSeedSingleParticipant({ conferenceParticipantId: participantId, applied: true }),
			id: `e2e00000mstsingle00${name}`,
			assignedRoleId: roleId
		};
		await db
			.insert(schema.singleParticipant)
			.values(single)
			.onConflictDoUpdate({ target: schema.singleParticipant.id, set: single });
	}

	await db.delete(schema.chat).where(eq(schema.chat.conferenceId, conferenceId));
	const start = Date.now() - 3 * DAY;
	const at = (minutes: number) => new Date(start + minutes * MINUTE);
	const chats = {
		care: 'e2e00000mstchat0000000care',
		trusted: 'e2e00000mstchat00000trusted',
		direct: 'e2e00000mstchat000000direct'
	};
	const [participantId, otherParticipantId] = [pia, paul].sort();
	await db.insert(schema.chat).values([
		{
			id: chats.care,
			conferenceId,
			kind: 'TEAM',
			inbox: 'PARTICIPANT_CARE',
			participantId: pia,
			lastMessageAt: at(70),
			lastParticipantMessageAt: at(70)
		},
		{
			id: chats.trusted,
			conferenceId,
			kind: 'TEAM',
			inbox: 'TRUSTED_PERSON',
			participantId: paul,
			lastMessageAt: at(5),
			lastParticipantMessageAt: at(5)
		},
		{ id: chats.direct, conferenceId, kind: 'DIRECT', participantId, otherParticipantId }
	]);
	const fromParticipant = (chatId: string, author: string, minutes: number) => ({
		chatId,
		authorParticipantId: author,
		fromTeam: false,
		body: 'Hallo',
		createdAt: at(minutes)
	});
	await db.insert(schema.chatMessage).values([
		fromParticipant(chats.care, pia, 0),
		{
			chatId: chats.care,
			teamAuthorUserId: caraId,
			fromTeam: true,
			body: 'Hi',
			createdAt: at(20)
		},
		...[30, 40, 50, 60, 70].map((minutes) => fromParticipant(chats.care, pia, minutes)),
		fromParticipant(chats.trusted, paul, 5),
		...[0, 10, 20, 30, 40].map((minutes, index) =>
			fromParticipant(chats.direct, index % 2 === 0 ? pia : paul, minutes)
		)
	]);

	for (const view of STATISTICS_VIEWS) {
		await db.execute(sql.raw(`REFRESH MATERIALIZED VIEW "${view}"`));
	}
}
