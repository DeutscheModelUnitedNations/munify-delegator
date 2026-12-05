import { describe, expect, it } from 'vitest';
import { mediaConsentOf } from './meanings';

describe('mediaConsentOf', () => {
	it('summarises the media meanings asked', () => {
		const asked = ['termsAccepted', 'mediaPhoto', 'mediaPress'] as const;
		expect(mediaConsentOf({ asked: ['termsAccepted'], agreed: ['termsAccepted'] })).toBeUndefined();
		expect(mediaConsentOf({ asked, agreed: ['termsAccepted'] })).toBe('NONE');
		expect(mediaConsentOf({ asked, agreed: ['mediaPhoto'] })).toBe('PARTIAL');
		expect(mediaConsentOf({ asked, agreed: ['mediaPhoto', 'mediaPress'] })).toBe('ALL');
	});
});
