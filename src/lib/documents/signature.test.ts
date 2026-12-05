import { describe, expect, it } from 'vitest';
import {
	participationKindOf,
	signatureStrokesSchema,
	signatureSvg,
	signerNameMatches,
	strokePath
} from './signature';

describe('signatureStrokesSchema', () => {
	it('takes points inside the pad only', () => {
		expect(signatureStrokesSchema.safeParse([[[10, 20]]]).success).toBe(true);
		expect(signatureStrokesSchema.safeParse([[[700, 20]]]).success).toBe(false);
		expect(signatureStrokesSchema.safeParse([]).success).toBe(false);
		expect(signatureStrokesSchema.safeParse([['<script>', 1]]).success).toBe(false);
	});
});

describe('signatureSvg', () => {
	it('draws every stroke as a path of numbers', () => {
		const svg = signatureSvg([
			[
				[1, 2],
				[3.14159, 4]
			],
			[[5, 6]]
		]);
		expect(svg).toContain('d="M1 2 L3.1 4"');
		expect(svg).toContain('d="M5 6 l0.1 0"');
		expect(svg.match(/<path/g)).toHaveLength(2);
	});

	it('makes a dot of a single point', () => {
		expect(strokePath([[1, 1]])).toBe('M1 1 l0.1 0');
	});
});

describe('signerNameMatches', () => {
	const person = { givenName: 'Ada Marie', familyName: 'Lovelace' };
	it('accepts the name in either order, whatever the case and spacing', () => {
		expect(signerNameMatches({ typed: 'ada marie  LOVELACE', ...person })).toBe(true);
		expect(signerNameMatches({ typed: 'Lovelace Ada Marie', ...person })).toBe(true);
	});

	it('refuses another name or a part missing', () => {
		expect(signerNameMatches({ typed: 'Ada Lovelace', ...person })).toBe(false);
		expect(signerNameMatches({ typed: 'Ada Marie Byron', ...person })).toBe(false);
		expect(
			signerNameMatches({ typed: 'Ada Marie Lovelace', givenName: null, familyName: 'X' })
		).toBe(false);
	});
});

describe('participationKindOf', () => {
	it('names what the person takes part as', () => {
		const none = { delegationMember: null, singleParticipant: null, conferenceSupervisor: null };
		expect(participationKindOf({ ...none, delegationMember: {} })).toBe('DELEGATE');
		expect(participationKindOf({ ...none, singleParticipant: {} })).toBe('SINGLE');
		expect(
			participationKindOf({
				...none,
				conferenceSupervisor: { plansOwnAttendenceAtConference: true }
			})
		).toBe('SUPERVISOR');
		expect(
			participationKindOf({
				...none,
				conferenceSupervisor: { plansOwnAttendenceAtConference: false }
			})
		).toBeUndefined();
		expect(participationKindOf(none)).toBeUndefined();
	});
});
