import type { LetterFacts } from './invitationLetterText';

/** A letter from a teacher's card: herself, two students, one without a birthday or seat yet. */
export function letterFixture(overrides: Partial<LetterFacts> = {}): LetterFacts {
	return {
		kind: 'INVITATION',
		conference: {
			title: 'MUNBW 2027',
			longTitle: 'Model United Nations Baden-Württemberg 2027',
			location: 'Stuttgart',
			website: 'https://munbw.de',
			startConference: new Date(Date.UTC(2027, 4, 13, 8)),
			endConference: new Date(Date.UTC(2027, 4, 17, 14)),
			timezone: 'Europe/Berlin',
			participantMinAge: 15,
			participantMaxAge: 21
		},
		offeredSeats: 327,
		committees: ['General Assembly', 'Security Council'],
		customRoles: ['Press'],
		recipient: {
			userId: 'teacher',
			givenName: 'Maria',
			familyName: 'Kowalska',
			gender: 'FEMALE',
			addressLines: ['Maria Kowalska', 'Liceum nr 1', 'ul. Marszałkowska 12', '00-001 Warszawa']
		},
		people: [
			{
				userId: 'student-b',
				givenName: 'Zoë',
				familyName: 'Yılmaz',
				birthday: null,
				role: null
			},
			{
				userId: 'teacher',
				givenName: 'Maria',
				familyName: 'Kowalska',
				birthday: new Date(Date.UTC(1980, 1, 2)),
				role: 'Supervisor'
			},
			{
				userId: 'student-a',
				givenName: 'Aiko',
				familyName: 'Tanaka',
				birthday: new Date(Date.UTC(2009, 2, 14)),
				role: 'France, General Assembly'
			}
		],
		signer: { name: 'Felix Beispiel', role: 'Participant Care', email: 'care@munbw.de' },
		today: new Date(Date.UTC(2026, 11, 17, 12)),
		...overrides
	};
}
