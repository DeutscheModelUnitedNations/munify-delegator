import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('#lib/components/chat/MessagesLinkInfo.svelte', () => ({ default: {} }));

const { getLinksForUserType } = await import('./dashboardLinks');

const formalities = ({
	userType,
	owesOwnFormalities
}: {
	userType: 'delegation' | 'singleParticipant' | 'supervisor';
	owesOwnFormalities?: boolean;
}) =>
	getLinksForUserType({
		userType,
		ctx: { conferenceId: 'c', userType, unlockDocuments: true, owesOwnFormalities }
	})
		.map((link) => link.id)
		.filter((id) => id === 'documents' || id === 'postalRegistration' || id === 'studentDocuments');

describe('the documents link', () => {
	it('is the one way to the application documents, no postal registration beside it', () => {
		expect(formalities({ userType: 'delegation' })).toEqual(['documents']);
		expect(formalities({ userType: 'singleParticipant' })).toEqual(['documents']);
	});

	it('gives supervisors their students’ page, and their own documents only while they attend', () => {
		expect(formalities({ userType: 'supervisor', owesOwnFormalities: false })).toEqual([
			'studentDocuments'
		]);
		expect(formalities({ userType: 'supervisor' })).toEqual(['documents', 'studentDocuments']);
	});
});
