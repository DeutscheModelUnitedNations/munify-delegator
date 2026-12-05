import { describe, expect, it, vi } from 'vitest';
import { parseDocumentContent } from '#lib/documents/schema';
import {
	DOCUMENT_TEMPLATES,
	TEMPLATE_FIELD_ID,
	TEMPLATE_ID
} from '#api/db/seed-data/documentTemplates';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({}));
vi.mock('./conferenceDocumentService', () => ({}));

const { conversionOf, guardianSignedOf, withPaperRecords } = await import('./documentConversion');

const templateDocument = (id: string, part: 'termsAndConditions' | 'mediaConsent') => {
	const template = DOCUMENT_TEMPLATES.find((candidate) => candidate.id === id);
	if (!template) throw new Error(`no template ${id}`);
	return {
		id,
		versionId: `${id}-v1`,
		content: parseDocumentContent(template.content),
		audience: template.audience,
		needsGuardianSignature: template.needsGuardianSignature,
		part
	};
};
const documents = [
	templateDocument(TEMPLATE_ID.contract, 'termsAndConditions'),
	templateDocument(TEMPLATE_ID.media, 'mediaConsent')
];
const startConference = new Date('2027-03-01');

type Participant = Parameters<typeof conversionOf>[0]['participant'];

const participant = (overrides: Partial<Participant> = {}): Participant => ({
	id: 'p',
	termsAndConditions: 'DONE',
	mediaConsent: 'DONE',
	guardianConsent: 'PENDING',
	mediaConsentStatus: 'ALLOWED_ALL',
	postalArrivedAt: null,
	updatedAt: new Date(),
	user: { birthday: new Date('1990-01-01') },
	delegationMember: null,
	singleParticipant: { id: 's' },
	conferenceSupervisor: null,
	agreementDetails: [],
	postalScans: [],
	documentSignatures: [],
	...overrides
});

describe('conversionOf', () => {
	it('signs what the paper flow has done, with the media details read off the paper', () => {
		const plan = conversionOf({
			participant: participant({
				agreementDetails: [{ conferenceParticipantId: 'p', field: 'mediaPhoto', state: 'no' }]
			}),
			documents,
			startConference
		});
		expect(plan.signatures.map((s) => s.documentId)).toEqual([
			TEMPLATE_ID.contract,
			TEMPLATE_ID.media
		]);
		expect(plan.signatures[0].answers[TEMPLATE_FIELD_ID.termsAccepted]).toBe(true);
		expect(plan.signatures[1].answers[TEMPLATE_FIELD_ID.mediaPhoto]).toBe(false);
		expect(plan.signatures[1].answers[TEMPLATE_FIELD_ID.mediaVideo]).toBe(true);
	});

	it('leaves what is open open, turns problems into reviews, skips what is signed', () => {
		const plan = conversionOf({
			participant: participant({
				mediaConsent: 'PROBLEM',
				documentSignatures: [{ documentId: TEMPLATE_ID.contract }]
			}),
			documents,
			startConference
		});
		expect(plan.signatures).toEqual([]);
		expect(plan.reviews).toEqual([TEMPLATE_ID.media]);
	});

	it('completes a minor’s guardian part only with their consent done', () => {
		const minor = { user: { birthday: new Date('2012-01-01') } };
		expect(
			conversionOf({ participant: participant(minor), documents, startConference }).guardianDone
		).toBe(false);
		expect(
			conversionOf({
				participant: participant({ ...minor, guardianConsent: 'DONE' }),
				documents,
				startConference
			}).guardianDone
		).toBe(true);
	});
});

describe('guardianSignedOf', () => {
	const inserted = [
		{ id: 's1', documentId: 'contract' },
		{ id: 's2', documentId: 'media' }
	];
	const signatures = [
		{ documentId: 'contract', needsGuardian: true },
		{ documentId: 'media', needsGuardian: false }
	];

	it('takes the signatures of documents the guardians signed', () => {
		expect(guardianSignedOf({ inserted, plan: { guardianDone: true, signatures } })).toEqual([
			{ id: 's1', documentId: 'contract' }
		]);
	});

	it('takes none while the guardians had not signed', () => {
		expect(guardianSignedOf({ inserted, plan: { guardianDone: false, signatures } })).toEqual([]);
	});
});

describe('withPaperRecords', () => {
	it('gives each person their statuses and details, all pending without a row', () => {
		const people = withPaperRecords({
			participants: [{ id: 'a' }, { id: 'b' }],
			statuses: [
				{
					conferenceParticipantId: 'a',
					termsAndConditions: 'DONE',
					mediaConsent: 'PROBLEM',
					guardianConsent: 'DONE'
				}
			],
			details: [{ conferenceParticipantId: 'a', field: 'termsAccepted' }]
		});
		expect(people).toEqual([
			{
				id: 'a',
				termsAndConditions: 'DONE',
				mediaConsent: 'PROBLEM',
				guardianConsent: 'DONE',
				agreementDetails: [{ conferenceParticipantId: 'a', field: 'termsAccepted' }]
			},
			{
				id: 'b',
				termsAndConditions: 'PENDING',
				mediaConsent: 'PENDING',
				guardianConsent: 'PENDING',
				agreementDetails: []
			}
		]);
	});
});
