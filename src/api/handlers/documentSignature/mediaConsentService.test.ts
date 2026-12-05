import { describe, expect, it, vi } from 'vitest';
import { ID, mediaDocument } from '#lib/documents/testContent';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ conferenceParticipantPubsub: {} }));

const { mediaStatusOfSignatures } = await import('./mediaConsentService');

const content = mediaDocument();
const signed = (answers: Record<string, unknown>, invalidatedAt: Date | null = null) => ({
	invalidatedAt,
	answers,
	content
});

describe('mediaStatusOfSignatures', () => {
	it('leaves people without a media document to the old flow', () => {
		expect(mediaStatusOfSignatures([])).toBeUndefined();
	});

	it('maps what the valid signature agreed to', () => {
		expect(mediaStatusOfSignatures([signed({ [ID.photo]: false })])).toBe('NOT_ALLOWED');
		expect(
			mediaStatusOfSignatures([
				signed({ [ID.photo]: true, [ID.press]: true, [ID.channel]: [ID.optSocial] })
			])
		).toBe('PARTIALLY_ALLOWED');
	});

	it('counts a taken back signature as no consent', () => {
		expect(mediaStatusOfSignatures([signed({ [ID.photo]: true }, new Date())])).toBe('NOT_SET');
	});
});
