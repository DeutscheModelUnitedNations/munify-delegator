import { beforeEach, describe, expect, it, vi } from 'vitest';

const scanLookup = vi.fn();
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { query: { scanLookup } } }));

const { loadScannedPerson } = await import('./scanLoad');

const answer = {
	found: true,
	userId: 'u1',
	givenName: 'Ada',
	familyName: undefined,
	birthday: '2010-05-01T00:00:00.000Z',
	inConference: true,
	isHeadDelegate: false,
	isSupervisor: false,
	isTeamMember: false,
	isWaitingList: false,
	nationAlpha2Code: 'de',
	nationAlpha3Code: 'deu',
	nonStateActorName: null,
	nonStateActorIcon: null,
	committeeAbbreviation: 'GA',
	singleRoleName: null,
	accessCardId: null,
	didAttend: false,
	paymentStatus: 'DONE',
	documentsStatus: 'AWAITING_GUARDIAN',
	missingSurveyOptions: ['Workshop'],
	issues: ['documentsOpen'],
	checkPassed: false,
	mayRecordAnyway: true
};

beforeEach(() => scanLookup.mockReset());

describe('loadScannedPerson', () => {
	it('answers nobody when the code leads nowhere', async () => {
		scanLookup.mockResolvedValue({ ...answer, found: false });
		expect(await loadScannedPerson({ conferenceId: 'c', code: 'x' })).toBeNull();
	});

	it('shapes the answer, missing values as null', async () => {
		scanLookup.mockResolvedValue(answer);
		const person = await loadScannedPerson({ conferenceId: 'c', code: 'x', sessionId: 's' });
		expect(scanLookup.mock.calls[0]?.[0].__args).toEqual({
			conferenceId: 'c',
			code: 'x',
			sessionId: 's',
			asScan: false
		});
		expect(person?.user).toEqual({
			id: 'u1',
			givenName: 'Ada',
			familyName: null,
			birthday: new Date('2010-05-01T00:00:00.000Z')
		});
		expect(person?.status).toEqual({
			didAttend: false,
			paymentStatus: 'DONE',
			documentsStatus: 'AWAITING_GUARDIAN'
		});
		expect(person?.check).toEqual({
			issues: ['documentsOpen'],
			passed: false,
			mayRecordAnyway: true
		});
	});

	it('knows no documents status or birthday without them', async () => {
		scanLookup.mockResolvedValue({ ...answer, birthday: null, documentsStatus: null });
		const person = await loadScannedPerson({ conferenceId: 'c', code: 'x', asScan: true });
		expect(person?.user.birthday).toBeNull();
		expect(person?.status.documentsStatus).toBeNull();
	});
});
