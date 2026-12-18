/**
 * Fixtures for invitation letters (e2e/authorization/invitation-letters.spec.ts).
 *
 * A conference of its own in Stuttgart: Tara, a teacher from a school in Poland, supervises Sven
 * (with a birthday) and Sina (without); Cara is participant care, Mo a plain team member, and Otto
 * takes part in another conference only. Letters store nothing; the spec's templates are removed
 * on every run.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertConference } from './conference';
import { upsertParticipant, upsertSupervisorOf } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const INVITATION_LETTERS = {
	conferenceId: 'e2e00000conference0000ivl',
	otherConferenceId: 'e2e00000conference000ivlo',
	schoolId: 'e2e00000ivlschool00000001',
	supervisorId: 'e2e00000ivlsupervisor0001',
	taraId: 'e2e-ivl-tara',
	svenId: 'e2e-ivl-sven',
	sinaId: 'e2e-ivl-sina',
	caraId: 'e2e-ivl-cara',
	moId: 'e2e-ivl-mo',
	ottoId: 'e2e-ivl-otto'
} as const;

export async function seedInvitationLetters(db: NodePgDatabase) {
	const ids = INVITATION_LETTERS;
	for (const [id, title] of [
		[ids.conferenceId, 'E2E Invitation Letters Conference'],
		[ids.otherConferenceId, 'E2E Invitation Letters Other Conference']
	] as const) {
		await upsertConference(db, { id, title, state: 'PREPARATION', nations: {} });
	}
	await db
		.update(schema.conference)
		.set({ location: 'Stuttgart', language: 'eng', website: 'https://munbw.de' })
		.where(eq(schema.conference.id, ids.conferenceId));
	await db
		.delete(schema.letterTemplate)
		.where(eq(schema.letterTemplate.conferenceId, ids.conferenceId));

	const person = (id: string, givenName: string, familyName: string) => ({
		...makeSeedUser(),
		...COMPLETE_PROFILE,
		apartment: null,
		id,
		givenName,
		familyName,
		gender: null,
		birthday: new Date('2009-03-14')
	});
	await upsertUsers(db, [
		{
			...person(ids.taraId, 'Tara', 'Teacher'),
			gender: 'FEMALE',
			birthday: new Date('1980-02-02')
		},
		person(ids.svenId, 'Sven', 'Student'),
		{ ...person(ids.sinaId, 'Sina', 'Student'), birthday: null },
		person(ids.caraId, 'Cara', 'Care'),
		person(ids.moId, 'Mo', 'Member'),
		person(ids.ottoId, 'Otto', 'Other')
	]);
	await upsertTeamMember(db, ids.conferenceId, ids.caraId, 'PARTICIPANT_CARE');
	await upsertTeamMember(db, ids.conferenceId, ids.moId, 'MEMBER');

	const school = {
		id: ids.schoolId,
		name: 'E2E Liceum nr 1',
		street: 'ul. Marszałkowska 12',
		zip: '00-001',
		city: 'Warszawa',
		country: 'POL',
		isForeignSchool: true
	};
	await db
		.insert(schema.school)
		.values(school)
		.onConflictDoUpdate({ target: schema.school.id, set: school });

	const students = [
		await upsertParticipant(db, ids.conferenceId, ids.svenId),
		await upsertParticipant(db, ids.conferenceId, ids.sinaId)
	];
	for (const supervisedParticipantId of students) {
		await upsertSupervisorOf(db, {
			id: ids.supervisorId,
			conferenceId: ids.conferenceId,
			userId: ids.taraId,
			connectionCode: 'IVLSUPTARA',
			supervisedParticipantId
		});
	}
	const tara = await upsertParticipant(db, ids.conferenceId, ids.taraId);
	await db
		.update(schema.conferenceParticipant)
		.set({ schoolId: ids.schoolId })
		.where(eq(schema.conferenceParticipant.id, tara));
	await upsertParticipant(db, ids.otherConferenceId, ids.ottoId);
}
