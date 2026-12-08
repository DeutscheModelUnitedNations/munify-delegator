import { describe, expect, it } from 'vitest';
import { signableOf, signingRefusal, situationAnswer } from './signable';

const facts = { minor: false, participation: 'DELEGATE' as const };
const document = {
	kind: 'SIGNED' as const,
	audience: ['DELEGATE' as const],
	conditionFacts: null,
	paperOnly: false,
	currentVersion: 'v2'
};

describe('signableOf', () => {
	it('answers the current version for the people it asks', () => {
		expect(signableOf({ byTeam: false, unlocked: true, document, facts })).toEqual({
			version: 'v2',
			facts
		});
	});

	it('names why a person cannot sign', () => {
		expect(signableOf({ byTeam: false, unlocked: false, document, facts })).toEqual({
			refusal: 'locked'
		});
		expect(signableOf({ byTeam: false, unlocked: true, document: undefined, facts })).toEqual({
			refusal: 'missing'
		});
		expect(
			signableOf({
				byTeam: false,
				unlocked: true,
				document: { ...document, currentVersion: null },
				facts
			})
		).toEqual({ refusal: 'notForYou' });
		expect(signableOf({ byTeam: false, unlocked: true, document, facts: undefined })).toEqual({
			refusal: 'notForYou'
		});
		expect(
			signableOf({
				byTeam: false,
				unlocked: true,
				document: { ...document, audience: ['SINGLE'] },
				facts
			})
		).toEqual({ refusal: 'notForYou' });
	});

	it('lets only the team record a paper-only document', () => {
		const paperOnly = { ...document, paperOnly: true };
		expect(signableOf({ byTeam: false, unlocked: true, document: paperOnly, facts })).toEqual({
			refusal: 'paperOnly'
		});
		expect(signableOf({ byTeam: true, unlocked: true, document: paperOnly, facts })).toEqual({
			version: 'v2',
			facts
		});
	});
});

describe('situationAnswer', () => {
	it('answers null for what is not known', () => {
		expect(
			situationAnswer({
				unlocked: true,
				participation: undefined,
				facts: undefined,
				birthdayKnown: false,
				placeholders: {}
			})
		).toEqual({
			unlocked: true,
			participation: null,
			minor: null,
			birthdayKnown: false,
			placeholders: {}
		});
		expect(
			situationAnswer({
				unlocked: false,
				participation: 'DELEGATE',
				facts: { minor: true, participation: 'DELEGATE' },
				birthdayKnown: true,
				placeholders: { Name: 'Ada' }
			})
		).toMatchObject({ participation: 'DELEGATE', minor: true });
	});
});

describe('signingRefusal', () => {
	const fine = { outdated: false, detailsComplete: true, answersValid: true, nameMatches: true };

	it('signs when everything fits', () => {
		expect(signingRefusal(fine)).toBeUndefined();
	});

	it('names the first problem', () => {
		expect(signingRefusal({ ...fine, outdated: true, nameMatches: false })).toBe('outdated');
		expect(signingRefusal({ ...fine, detailsComplete: false, answersValid: false })).toBe(
			'details'
		);
		expect(signingRefusal({ ...fine, answersValid: false, nameMatches: false })).toBe('answers');
		expect(signingRefusal({ ...fine, nameMatches: false })).toBe('name');
	});
});
