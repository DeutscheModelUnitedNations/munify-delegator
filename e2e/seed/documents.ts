/**
 * Fixtures for the application documents spec (e2e/authorization/documents.spec.ts).
 *
 * Conference A has a published contract (SIGNED, with a required checkbox) linking a published
 * terms document (REFERENCE), a content lead, a reviewer and a delegate who signed the contract.
 * Conference B has a content lead and an unpublished document of its own, and the paper
 * registration's record (asking nobody) with a PAPER signature of its delegate holding a photo status,
 * which participant care reads on the delegate's card (e2e/documents/paper-record.spec.ts).
 *
 * Every run puts documents, versions and signatures back as they are here.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import {
	PAPER_RECORD_CONTENT,
	PAPER_RECORD_PHOTO,
	PAPER_RECORD_TITLE,
	paperRecordAnswer,
	paperRecordFieldId
} from '../../src/api/db/seed-data/paperRecord';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertConference, upsertSeatedDelegations } from './conference';
import { upsertParticipant } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_DOCUMENTS = {
	conferenceA: 'e2e00000conference0000040',
	conferenceB: 'e2e00000conference0000041',
	/** Unlocked, for the signing spec (e2e/documents/signing.spec.ts), which signs in it. */
	conferenceC: 'e2e00000conference0000042',
	/** Conference C's label on the sign button (`conference.signButtonLabel`). */
	signButtonLabelC: 'Zahlungspflichtig anmelden',
	documents: {
		contract: 'e2e00000document000000001',
		terms: 'e2e00000document000000002',
		draftB: 'e2e00000document000000003',
		contractC: 'e2e00000document000000004',
		recordB: 'e2e00000document000000005'
	},
	versions: {
		contract: 'e2e00000docversion0000001',
		terms: 'e2e00000docversion0000002',
		contractC: 'e2e00000docversion0000003',
		recordB: 'e2e00000docversion0000004'
	},
	signature: 'e2e00000docsignature00001',
	recordSignatureB: 'e2e00000docsignature00002',
	fields: {
		accepted: '7e2e0000-0000-4000-8000-000000000001'
	},
	people: {
		contentLeadA: 'e2e-documents-content-lead-a',
		reviewerA: 'e2e-documents-reviewer-a',
		delegateA: 'e2e-documents-delegate-a',
		otherDelegateA: 'e2e-documents-other-delegate-a',
		contentLeadB: 'e2e-documents-content-lead-b',
		delegateB: 'e2e-documents-delegate-b',
		careB: 'e2e-documents-care-b',
		signerC: 'e2e-documents-signer-c'
	}
} as const;

const d = E2E_DOCUMENTS;

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

/** The contract: the required "terms accepted" checkbox and a link to the terms. */
export const E2E_CONTRACT_CONTENT = {
	type: 'doc',
	content: [
		paragraph('Ich melde mich verbindlich an.'),
		{
			type: 'paragraph',
			content: [
				{ type: 'text', text: 'Es gelten die ' },
				{ type: 'documentLink', attrs: { documentId: d.documents.terms, label: 'Bedingungen' } }
			]
		},
		{
			type: 'documentField',
			attrs: {
				fieldId: d.fields.accepted,
				fieldType: 'checkbox',
				label: 'Ich nehme die Bedingungen an.',
				required: true
			}
		}
	]
};

const TERMS_CONTENT = { type: 'doc', content: [paragraph('§ 1 Geltung')] };

export async function seedDocuments(db: NodePgDatabase) {
	await upsertUsers(
		db,
		Object.values(d.people).map((id) => ({
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id,
			...(id === d.people.signerC
				? { givenName: 'Sina', familyName: 'Signer', birthday: new Date('1990-05-01T00:00:00Z') }
				: {})
		}))
	);
	await upsertConference(db, {
		id: d.conferenceA,
		title: 'E2E Documents A',
		state: 'PREPARATION',
		nations: { DEU: 'DE' }
	});
	await upsertConference(db, {
		id: d.conferenceB,
		title: 'E2E Documents B',
		state: 'PREPARATION',
		nations: { DEU: 'DE' }
	});

	// a run starts without the documents of the last one (signatures and versions first: restrict)
	await upsertConference(db, {
		id: d.conferenceC,
		title: 'E2E Documents C',
		state: 'PREPARATION',
		nations: { DEU: 'DE' }
	});
	await db
		.update(schema.conference)
		// its own sign button label, which the signing spec presses
		.set({ unlockDocuments: true, signButtonLabel: d.signButtonLabelC })
		.where(eq(schema.conference.id, d.conferenceC));
	// the label spec sets B's label; a run starts with the default
	await db
		.update(schema.conference)
		.set({ signButtonLabel: null })
		.where(eq(schema.conference.id, d.conferenceB));
	const conferences = [d.conferenceA, d.conferenceB, d.conferenceC];
	const documentIds = (
		await db
			.select({ id: schema.conferenceDocument.id })
			.from(schema.conferenceDocument)
			.where(inArray(schema.conferenceDocument.conferenceId, conferences))
	).map(({ id }) => id);
	if (documentIds.length > 0) {
		await db
			.delete(schema.documentSignature)
			.where(inArray(schema.documentSignature.documentId, documentIds));
		await db
			.delete(schema.documentProgress)
			.where(inArray(schema.documentProgress.documentId, documentIds));
		await db
			.update(schema.conferenceDocument)
			.set({ currentVersionId: null })
			.where(inArray(schema.conferenceDocument.id, documentIds));
		await db
			.delete(schema.conferenceDocumentVersion)
			.where(inArray(schema.conferenceDocumentVersion.documentId, documentIds));
		await db
			.delete(schema.conferenceDocument)
			.where(inArray(schema.conferenceDocument.id, documentIds));
	}

	await upsertTeamMember(db, d.conferenceA, d.people.contentLeadA, 'CONTENT_LEAD');
	await upsertTeamMember(db, d.conferenceA, d.people.reviewerA, 'REVIEWER');
	await upsertTeamMember(db, d.conferenceB, d.people.contentLeadB, 'CONTENT_LEAD');
	await upsertTeamMember(db, d.conferenceB, d.people.careB, 'PARTICIPANT_CARE');
	// delegates, registered (a participant row alone reads none of the conference's documents)
	await upsertSeatedDelegations(db, {
		conferenceId: d.conferenceA,
		delegations: [[A_DELEGATION, 'deu']]
	});
	await upsertSeatedDelegations(db, {
		conferenceId: d.conferenceB,
		delegations: [[B_DELEGATION, 'deu']]
	});
	const delegate = await upsertDelegate(db, {
		conferenceId: d.conferenceA,
		userId: d.people.delegateA,
		delegationId: A_DELEGATION,
		memberId: A_MEMBER,
		isHeadDelegate: true
	});
	await upsertDelegate(db, {
		conferenceId: d.conferenceA,
		userId: d.people.otherDelegateA,
		delegationId: A_DELEGATION,
		memberId: A_OTHER_MEMBER,
		isHeadDelegate: false
	});
	const delegateB = await upsertDelegate(db, {
		conferenceId: d.conferenceB,
		userId: d.people.delegateB,
		delegationId: B_DELEGATION,
		memberId: B_MEMBER,
		isHeadDelegate: true
	});

	await db.insert(schema.conferenceDocument).values([
		{
			id: d.documents.terms,
			conferenceId: d.conferenceA,
			title: 'Vertragsbedingungen',
			kind: 'REFERENCE',
			draftContent: TERMS_CONTENT,
			sortOrder: 2
		},
		{
			id: d.documents.contract,
			conferenceId: d.conferenceA,
			title: 'Verbindliche Anmeldung',
			kind: 'SIGNED',
			audience: ['DELEGATE', 'SINGLE'],
			guardiansSign: true,
			needsGuardianSignature: true,
			draftContent: E2E_CONTRACT_CONTENT,
			sortOrder: 1
		},
		{
			id: d.documents.draftB,
			conferenceId: d.conferenceB,
			title: 'Entwurf B',
			kind: 'SIGNED',
			audience: ['DELEGATE'],
			draftContent: { type: 'doc', content: [paragraph('Nur ein Entwurf.')] }
		}
	]);
	await db.insert(schema.conferenceDocumentVersion).values([
		{
			id: d.versions.terms,
			documentId: d.documents.terms,
			number: 1,
			title: 'Vertragsbedingungen',
			content: TERMS_CONTENT,
			hash: 'e2e-terms',
			requiresResign: false
		},
		{
			id: d.versions.contract,
			documentId: d.documents.contract,
			number: 1,
			title: 'Verbindliche Anmeldung',
			content: E2E_CONTRACT_CONTENT,
			hash: 'e2e-contract',
			requiresResign: false,
			needsGuardianSignature: true,
			referencedVersionIds: [d.versions.terms]
		}
	]);
	for (const [documentId, versionId] of [
		[d.documents.terms, d.versions.terms],
		[d.documents.contract, d.versions.contract]
	] as const) {
		await db
			.update(schema.conferenceDocument)
			.set({ currentVersionId: versionId })
			.where(inArray(schema.conferenceDocument.id, [documentId]));
	}

	await db.insert(schema.documentSignature).values({
		id: d.signature,
		participantId: delegate,
		documentId: d.documents.contract,
		versionId: d.versions.contract,
		via: 'DIGITAL',
		answers: { [d.fields.accepted]: true },
		signerName: 'E2E Delegate',
		signedAt: new Date(),
		ip: '203.0.113.7',
		userAgent: 'e2e',
		detailsSnapshot: { placeholders: {}, minor: false }
	});

	await seedPaperRecord(db, delegateB);
	await seedSigningConference(db);
}

/** Conference B: the paper registration's record, as the migration left it, for its delegate. */
async function seedPaperRecord(db: NodePgDatabase, participantId: string) {
	await db.insert(schema.conferenceDocument).values({
		id: d.documents.recordB,
		conferenceId: d.conferenceB,
		title: PAPER_RECORD_TITLE,
		kind: 'SIGNED',
		draftContent: PAPER_RECORD_CONTENT,
		sortOrder: 1000
	});
	await db.insert(schema.conferenceDocumentVersion).values({
		id: d.versions.recordB,
		documentId: d.documents.recordB,
		number: 1,
		title: PAPER_RECORD_TITLE,
		content: PAPER_RECORD_CONTENT,
		hash: 'e2e-record',
		requiresResign: false
	});
	await db
		.update(schema.conferenceDocument)
		.set({ currentVersionId: d.versions.recordB })
		.where(eq(schema.conferenceDocument.id, d.documents.recordB));
	await db.insert(schema.documentSignature).values({
		id: d.recordSignatureB,
		participantId,
		documentId: d.documents.recordB,
		versionId: d.versions.recordB,
		via: 'PAPER',
		answers: {
			[paperRecordFieldId(PAPER_RECORD_PHOTO.n)]: paperRecordAnswer({
				field: PAPER_RECORD_PHOTO,
				value: 'PARTIALLY_ALLOWED'
			})
		},
		signedAt: new Date(),
		detailsSnapshot: { placeholders: {}, minor: false }
	});
}

const A_DELEGATION = 'e2e00000docdelegation0002';
const A_MEMBER = 'e2e00000docmember00000002';
const A_OTHER_MEMBER = 'e2e00000docmember00000003';
const B_DELEGATION = 'e2e00000docdelegation0003';
const B_MEMBER = 'e2e00000docmember00000004';

/** The person's participant row, registered as a member of the delegation. Returns its id. */
async function upsertDelegate(
	db: NodePgDatabase,
	{
		conferenceId,
		userId,
		delegationId,
		memberId,
		isHeadDelegate
	}: {
		conferenceId: string;
		userId: string;
		delegationId: string;
		memberId: string;
		isHeadDelegate: boolean;
	}
) {
	const participantId = await upsertParticipant(db, conferenceId, userId);
	const member = {
		...makeSeedDelegationMember({
			delegationId,
			conferenceParticipantId: participantId,
			isHeadDelegate
		}),
		id: memberId
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });
	return participantId;
}

const C_DELEGATION = 'e2e00000docdelegation0001';
const C_MEMBER = 'e2e00000docmember00000001';

/** Conference C: unlocked, its contract published, and a delegate of age who has signed nothing. */
async function seedSigningConference(db: NodePgDatabase) {
	await upsertSeatedDelegations(db, {
		conferenceId: d.conferenceC,
		delegations: [[C_DELEGATION, 'deu']]
	});
	const participantId = await upsertParticipant(db, d.conferenceC, d.people.signerC);
	await db
		.update(schema.conferenceParticipant)
		.set({ postalInfoRead: false, postalConfirmedDetails: null, postalConfirmedOfAge: null })
		.where(eq(schema.conferenceParticipant.id, participantId));
	const member = {
		...makeSeedDelegationMember({
			delegationId: C_DELEGATION,
			conferenceParticipantId: participantId,
			isHeadDelegate: true
		}),
		id: C_MEMBER
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });
	await db.insert(schema.conferenceDocument).values({
		id: d.documents.contractC,
		conferenceId: d.conferenceC,
		title: 'Verbindliche Anmeldung C',
		kind: 'SIGNED',
		audience: ['DELEGATE', 'SINGLE'],
		draftContent: E2E_CONTRACT_C_CONTENT
	});
	await db.insert(schema.conferenceDocumentVersion).values({
		id: d.versions.contractC,
		documentId: d.documents.contractC,
		number: 1,
		title: 'Verbindliche Anmeldung C',
		content: E2E_CONTRACT_C_CONTENT,
		hash: 'e2e-contract-c',
		requiresResign: false
	});
	await db
		.update(schema.conferenceDocument)
		.set({ currentVersionId: d.versions.contractC })
		.where(eq(schema.conferenceDocument.id, d.documents.contractC));
}

/** Conference C's contract: the name printed and a required checkbox. */
const E2E_CONTRACT_C_CONTENT = {
	type: 'doc',
	content: [
		{
			type: 'paragraph',
			content: [
				{ type: 'text', text: 'Ich, ' },
				{ type: 'placeholder', attrs: { name: 'Name' } },
				{ type: 'text', text: ', melde mich verbindlich an.' }
			]
		},
		{
			type: 'documentField',
			attrs: {
				fieldId: '7e2e0000-0000-4000-8000-000000000004',
				fieldType: 'checkbox',
				label: 'Ich nehme die Bedingungen an.',
				required: true
			}
		}
	]
};

const GUARDIAN_CONTRACT = {
	type: 'doc',
	content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ich melde mich an.' }] }]
};

/**
 * A published contract for single participants that the guardians of minors sign as well, as the
 * fixtures of guardian sheets need it. Inserted once, kept as it is on later runs.
 */
export async function publishGuardianContract({
	db,
	conferenceId,
	documentId,
	versionId
}: {
	db: NodePgDatabase;
	conferenceId: string;
	documentId: string;
	versionId: string;
}) {
	const document = {
		id: documentId,
		conferenceId,
		title: 'Verbindliche Anmeldung',
		kind: 'SIGNED' as const,
		audience: ['SINGLE' as const],
		guardiansSign: true,
		needsGuardianSignature: true,
		draftContent: GUARDIAN_CONTRACT
	};
	await db
		.insert(schema.conferenceDocument)
		.values(document)
		.onConflictDoUpdate({ target: schema.conferenceDocument.id, set: document });
	await db
		.insert(schema.conferenceDocumentVersion)
		.values({
			id: versionId,
			documentId,
			number: 1,
			title: document.title,
			content: GUARDIAN_CONTRACT,
			hash: `e2e-guardian-contract-${documentId}`,
			requiresResign: false,
			needsGuardianSignature: true
		})
		.onConflictDoNothing();
	await db
		.update(schema.conferenceDocument)
		.set({ currentVersionId: versionId })
		.where(eq(schema.conferenceDocument.id, documentId));
}
