import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {} }));

const { statusesOfPerson, summaryByParticipant } = await import('./documentStatusService');

const contract = {
	id: 'contract',
	audience: ['DELEGATE', 'SINGLE'] as const,
	conditionFacts: null,
	needsGuardianSignature: true,
	guardianCount: 2
};
const media = { ...contract, id: 'media', needsGuardianSignature: false };
const supervisorsOnly = { ...contract, id: 'supervisors', audience: ['SUPERVISOR'] as const };
const documents = [contract, media, supervisorsOnly];

type Person = Parameters<typeof statusesOfPerson>[0]['person'];

const person: Person = {
	participantId: 'p',
	participation: 'DELEGATE' as const,
	minor: false,
	signatures: [],
	progress: [],
	reviews: [],
	sheet: undefined
};
const statuses = (overrides: Partial<Person>) =>
	Object.fromEntries(
		statusesOfPerson({ documents, person: { ...person, ...overrides } }).map((entry) => [
			entry.documentId,
			entry.status
		])
	);

describe('statusesOfPerson', () => {
	it('tells open, started, signed and taken back documents apart', () => {
		expect(
			statuses({
				signatures: [{ documentId: 'contract', invalidatedAt: null, invalidatedReason: null }],
				progress: [{ documentId: 'media' }]
			})
		).toEqual({ contract: 'COMPLETE', media: 'IN_PROGRESS', supervisors: 'NOT_REQUIRED' });
		expect(
			statuses({
				signatures: [{ documentId: 'media', invalidatedAt: new Date(), invalidatedReason: 'TEAM' }]
			}).media
		).toBe('RESIGN');
	});

	it('starts a document over that the person reset themselves', () => {
		const reset = { documentId: 'media', invalidatedAt: new Date(), invalidatedReason: 'RESET' };
		expect(statuses({ signatures: [reset] }).media).toBe('OPEN');
	});

	it('waits for both guardians on a minor’s sheet', () => {
		const signed = [{ documentId: 'contract', invalidatedAt: null, invalidatedReason: null }];
		const sheet = (readings: { guardianIndex: number; signed: 'YES' | 'UNCLEAR' }[]) => ({
			guardianCount: 2,
			documentIds: ['contract'],
			readings: readings.map((reading) => ({ ...reading, documentId: 'contract' }))
		});
		expect(statuses({ minor: true, signatures: signed }).contract).toBe('AWAITING_GUARDIAN');
		expect(
			statuses({
				minor: true,
				signatures: signed,
				sheet: sheet([
					{ guardianIndex: 0, signed: 'YES' },
					{ guardianIndex: 1, signed: 'UNCLEAR' }
				])
			}).contract
		).toBe('AWAITING_GUARDIAN');
		expect(
			statuses({
				minor: true,
				signatures: signed,
				sheet: sheet([
					{ guardianIndex: 0, signed: 'YES' },
					{ guardianIndex: 1, signed: 'YES' }
				])
			}).contract
		).toBe('COMPLETE');
	});

	it('says which documents the guardians sign: a minor’s that ask them and apply', () => {
		const guardiansSign = (minor: boolean) =>
			Object.fromEntries(
				statusesOfPerson({ documents, person: { ...person, minor } }).map((entry) => [
					entry.documentId,
					entry.guardiansSign
				])
			);
		expect(guardiansSign(true)).toEqual({ contract: true, media: false, supervisors: false });
		expect(guardiansSign(false)).toEqual({ contract: false, media: false, supervisors: false });
	});

	it('puts the team’s review first', () => {
		expect(statuses({ reviews: [{ documentId: 'contract', review: 'PROBLEM' }] }).contract).toBe(
			'PROBLEM'
		);
	});
});

describe('summaryByParticipant', () => {
	it('gives each person their weightiest status', () => {
		const summary = summaryByParticipant([
			{ participantId: 'a', documentId: 'x', status: 'COMPLETE', guardiansSign: false },
			{ participantId: 'a', documentId: 'y', status: 'OPEN', guardiansSign: false },
			{ participantId: 'b', documentId: 'x', status: 'COMPLETE', guardiansSign: false }
		]);
		expect(summary.get('a')).toBe('OPEN');
		expect(summary.get('b')).toBe('COMPLETE');
	});
});
