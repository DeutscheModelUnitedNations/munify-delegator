import { afterEach, describe, expect, test } from 'vitest';
import { overwriteGetLocale } from '#lib/paraglide/runtime';
import { defaultLetterLocale, letterClaim, roleOf, type ParticipantRoles } from './letterFacts';
import { letterFixture } from './letterFixture';

afterEach(() => overwriteGetLocale(() => 'de'));

const none: ParticipantRoles = {
	conferenceSupervisor: null,
	delegationMember: null,
	singleParticipant: null
};
const delegate: ParticipantRoles = {
	...none,
	delegationMember: {
		assignedCommittee: { name: 'Generalversammlung' },
		delegation: { assignedRole: { nationAlpha3Code: 'FRA', name: null } }
	}
};

describe('roleOf', () => {
	test('names a seat only once the assignment is released', () => {
		overwriteGetLocale(() => 'de');
		expect(roleOf({ participant: delegate, released: false })).toBeNull();
		expect(roleOf({ participant: delegate, released: true })).toMatch(
			/Frankreich.*, Generalversammlung/
		);
	});

	test('names custom roles and non-state actors by name, supervisors always', () => {
		overwriteGetLocale(() => 'en');
		const single = {
			...none,
			singleParticipant: { assignedRole: { nationAlpha3Code: null, name: 'Press' } }
		};
		expect(roleOf({ participant: single, released: true })).toBe('Press');
		expect(roleOf({ participant: { ...none, conferenceSupervisor: {} }, released: false })).toBe(
			'Supervisor'
		);
		expect(roleOf({ participant: none, released: true })).toBeNull();
	});
});

describe('defaultLetterLocale', () => {
	test('German for German conferences and those without a language, English for the rest', () => {
		expect(defaultLetterLocale('deu')).toBe('de');
		expect(defaultLetterLocale(null)).toBe('de');
		expect(defaultLetterLocale('fra')).toBe('en');
	});
});

describe('letterClaim', () => {
	test('states the conference, both names and everybody with their birthday', () => {
		const claim = letterClaim(letterFixture());
		expect(claim).toMatchObject({
			t: 'Model United Nations Baden-Württemberg 2027',
			r: 'Maria Kowalska',
			g: 'Felix Beispiel'
		});
		expect(claim.p).toEqual([['Zoë Yılmaz'], ['Maria Kowalska', 3684], ['Aiko Tanaka', 14317]]);
		// an invitation writes no kind, as codes did before there were others
		expect(claim).not.toHaveProperty('d');
		expect(letterClaim(letterFixture({ kind: 'EXEMPTION_REQUEST' })).d).toBe('x');
	});
});
