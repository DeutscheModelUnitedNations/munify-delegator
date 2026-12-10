import pg from 'pg';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { E2E_CONTRACT_CONTENT, E2E_DOCUMENTS } from '../seed/documents';
import { graphql, type GraphQLResult } from '../support/graphql';

// Application documents (src/api/handlers/conferenceDocument/, documentTemplate/,
// documentSignature/, docs/plans/digital-documents.md): the content roles of a conference edit
// and publish its documents; participants read published versions but never drafts; templates are
// written by system admins and read by content roles; a signature is read by its signer and
// participant care, never by other participants. The database keeps every row in its conference.

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(browser: import('@playwright/test').Browser, id: string) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id));
	return page;
}

async function sql<Row extends Record<string, unknown>>(text: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		return (await client.query<Row>(text, values)).rows;
	} finally {
		await client.end();
	}
}

const d = E2E_DOCUMENTS;

const PUBLISHED = `query ($c: ID!) {
	conferenceDocuments(conferenceId: $c) { id title currentVersion { number content } }
}`;
const DRAFTS = `query ($c: ID!) { conferenceDocuments(conferenceId: $c) { id draftContent } }`;
const UPDATE = `mutation ($id: ID!, $title: String, $draftContent: JSON, $expected: DateTime) {
	updateConferenceDocument(id: $id, title: $title, draftContent: $draftContent, expectedDraftUpdatedAt: $expected) {
		id title draftUpdatedAt
	}
}`;
const CREATE = `mutation ($c: ID!) {
	createConferenceDocument(conferenceId: $c, title: "E2E created", kind: SIGNED) { id }
}`;
const PUBLISH = `mutation ($id: ID!, $resign: Boolean!) {
	publishConferenceDocument(id: $id, requiresResign: $resign) { id currentVersionId }
}`;
const TEMPLATES = `query { documentTemplates { id title } }`;
const CREATE_TEMPLATE = `mutation { createDocumentTemplate(title: "E2E template", kind: SIGNED) { id } }`;
const SIGNATURES = `query ($c: ID!) {
	conferenceDocuments(conferenceId: $c) { id signatures { id answers signerName } }
}`;

test.describe('conference documents', () => {
	test('participants read published versions, never drafts', async ({ browser }) => {
		const delegate = await signedIn(browser, d.people.delegateA);
		const published = await graphql({
			page: delegate,
			query: PUBLISHED,
			variables: { c: d.conferenceA },
			locale: 'en'
		});
		expect(published.errors).toBeUndefined();
		const documents = published.data?.conferenceDocuments;
		expect(documents).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					id: d.documents.contract,
					currentVersion: expect.objectContaining({ number: 1, content: E2E_CONTRACT_CONTENT })
				})
			])
		);
		// the draft is masked for readers outside the content roles: selecting it fails
		expect(
			(
				await graphql({
					page: delegate,
					query: DRAFTS,
					variables: { c: d.conferenceA },
					locale: 'en'
				})
			).errors
		).toBeDefined();
	});

	test('other conferences’ content leads and reviewers change nothing', async ({ browser }) => {
		const leadB = await signedIn(browser, d.people.contentLeadB);
		expect(
			await graphql({
				page: leadB,
				query: PUBLISHED,
				variables: { c: d.conferenceA },
				locale: 'en'
			})
		).toMatchObject({
			data: { conferenceDocuments: [] }
		});
		expect(
			codeOf(
				await graphql({
					page: leadB,
					query: UPDATE,
					variables: { id: d.documents.contract, title: 'x' },
					locale: 'en'
				})
			)
		).toBe('NOT_FOUND');
		expect(
			codeOf(
				await graphql({ page: leadB, query: CREATE, variables: { c: d.conferenceA }, locale: 'en' })
			)
		).toBe('FORBIDDEN');

		const reviewer = await signedIn(browser, d.people.reviewerA);
		expect(
			codeOf(
				await graphql({
					page: reviewer,
					query: UPDATE,
					variables: { id: d.documents.contract, title: 'x' },
					locale: 'en'
				})
			)
		).toBe('NOT_FOUND');
		expect(
			codeOf(
				await graphql({
					page: reviewer,
					query: PUBLISH,
					variables: { id: d.documents.contract, resign: false },
					locale: 'en'
				})
			)
		).toBe('NOT_FOUND');
	});

	test('the content lead edits the draft and is told when it changed meanwhile', async ({
		browser
	}) => {
		const lead = await signedIn(browser, d.people.contentLeadA);
		const drafts = await graphql({
			page: lead,
			query: DRAFTS,
			variables: { c: d.conferenceA },
			locale: 'en'
		});
		expect(drafts.errors).toBeUndefined();

		const first = await graphql({
			page: lead,
			query: UPDATE,
			variables: { id: d.documents.contract, title: 'Anmeldung' },
			locale: 'en'
		});
		expect(first.errors).toBeUndefined();
		// back as the fixture has it: the team editor's spec reads the titles
		const restored = await graphql({
			page: lead,
			query: UPDATE,
			variables: { id: d.documents.contract, title: 'Verbindliche Anmeldung' },
			locale: 'en'
		});
		expect(restored.errors).toBeUndefined();
		const stale = new Date(Date.now() - 60_000).toISOString();
		expect(
			codeOf(
				await graphql({
					page: lead,
					query: UPDATE,
					variables: {
						id: d.documents.contract,
						draftContent: E2E_CONTRACT_CONTENT,
						expected: stale
					},
					locale: 'en'
				})
			)
		).toBe('CONFLICT');
		// a draft that is not a document at all is refused before it is stored
		expect(
			codeOf(
				await graphql({
					page: lead,
					query: UPDATE,
					variables: {
						id: d.documents.contract,
						draftContent: { type: 'doc', content: [{ type: 'script' }] }
					},
					locale: 'en'
				})
			)
		).toBe('INVALID_INPUT');
	});

	test('publishing with re-sign invalidates earlier signatures', async ({ browser }) => {
		const lead = await signedIn(browser, d.people.contentLeadA);
		const published = await graphql({
			page: lead,
			query: PUBLISH,
			variables: { id: d.documents.contract, resign: true },
			locale: 'en'
		});
		expect(published.errors).toBeUndefined();
		// the version itself is read afterwards: a mutation's nested selections are planned (and
		// their filters resolved) before it writes, so the new version is not among them yet
		const { currentVersionId } = published.data?.publishConferenceDocument as {
			currentVersionId: string;
		};
		const [version] = await sql<{ number: number }>(
			'select number from conference_document_version where id = $1',
			[currentVersionId]
		);
		expect(version.number).toBe(2);
		const [signature] = await sql<{ invalidated_reason: string | null }>(
			'select invalidated_reason from document_signature where id = $1',
			[d.signature]
		);
		expect(signature.invalidated_reason).toBe('NEW_VERSION');
	});

	test('a link to an unpublished document stops publishing', async ({ browser }) => {
		const lead = await signedIn(browser, d.people.contentLeadA);
		const created = await graphql({
			page: lead,
			query: CREATE,
			variables: { c: d.conferenceA },
			locale: 'en'
		});
		const id = (created.data?.createConferenceDocument as { id: string }).id;
		const linking = {
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [{ type: 'documentLink', attrs: { documentId: d.documents.draftB } }]
				}
			]
		};
		expect(
			(
				await graphql({
					page: lead,
					query: UPDATE,
					variables: { id, draftContent: linking },
					locale: 'en'
				})
			).errors
		).toBeUndefined();
		expect(
			codeOf(
				await graphql({
					page: lead,
					query: PUBLISH,
					variables: { id, resign: false },
					locale: 'en'
				})
			)
		).toBe('INVALID_INPUT');
		// gone again, never published: the team editor's spec reads the conference's list
		expect(
			(
				await graphql({
					page: lead,
					query: `mutation ($id: ID!) { deleteConferenceDocument(id: $id) }`,
					variables: { id },
					locale: 'en'
				})
			).errors
		).toBeUndefined();
	});
});

test.describe('document templates', () => {
	test('content roles read the templates, only system admins write them', async ({ browser }) => {
		const lead = await signedIn(browser, d.people.contentLeadA);
		expect((await graphql({ page: lead, query: TEMPLATES, locale: 'en' })).errors).toBeUndefined();
		expect(codeOf(await graphql({ page: lead, query: CREATE_TEMPLATE, locale: 'en' }))).toBe(
			'FORBIDDEN'
		);

		const delegate = await signedIn(browser, d.people.delegateA);
		expect(await graphql({ page: delegate, query: TEMPLATES, locale: 'en' })).toMatchObject({
			data: { documentTemplates: [] }
		});
	});
});

test.describe('signatures', () => {
	test('reach their signer, not other participants', async ({ browser }) => {
		const reset = () =>
			sql(
				'update document_signature set invalidated_at = null, invalidated_reason = null where id = $1',
				[d.signature]
			);
		await reset();
		const signaturesOf = (result: GraphQLResult) =>
			(result.data?.conferenceDocuments as { signatures: { id: string }[] }[] | undefined)?.flatMap(
				(document) => document.signatures.map((signature) => signature.id)
			);

		const signer = await signedIn(browser, d.people.delegateA);
		expect(
			signaturesOf(
				await graphql({
					page: signer,
					query: SIGNATURES,
					variables: { c: d.conferenceA },
					locale: 'en'
				})
			)
		).toEqual([d.signature]);
		const other = await signedIn(browser, d.people.otherDelegateA);
		expect(
			signaturesOf(
				await graphql({
					page: other,
					query: SIGNATURES,
					variables: { c: d.conferenceA },
					locale: 'en'
				})
			)
		).toEqual([]);
	});

	test('the database keeps a signature in its document’s conference', async () => {
		const [participant] = await sql<{ id: string }>(
			'select id from conference_participant where conference_id = $1 and user_id = $2',
			[d.conferenceB, d.people.delegateB]
		);
		await expect(
			sql(
				`insert into document_signature (id, participant_id, document_id, version_id, via, answers,
					signer_name, signed_at, details_snapshot)
				 values ('e2e-cross-signature', $1, $2, $3, 'DIGITAL', '{}', 'X', now(), '{}')`,
				[participant.id, d.documents.contract, d.versions.contract]
			)
		).rejects.toMatchObject({ constraint: 'document_signature_same_conference' });
	});
});

test.describe('sign button label', () => {
	const SET_LABEL = `mutation ($id: ID!, $label: String) {
		updateConference(id: $id, signButtonLabel: $label) { id signButtonLabel }
	}`;
	const LABEL = `query ($id: ID!) { conference(id: $id) { id signButtonLabel } }`;
	type Label = { conference: { signButtonLabel: string | null } | null };

	test('content roles set it, participants read it but cannot change it', async ({ browser }) => {
		const delegate = await signedIn(browser, d.people.delegateB);
		const refused = await graphql({
			page: delegate,
			query: SET_LABEL,
			variables: { id: d.conferenceB, label: 'Mein Knopf' }
		});
		expect(codeOf(refused)).toBe('FORBIDDEN');

		const contentLead = await signedIn(browser, d.people.contentLeadB);
		const set = await graphql({
			page: contentLead,
			query: SET_LABEL,
			variables: { id: d.conferenceB, label: '  Zahlungspflichtig anmelden ' }
		});
		expect(set.errors).toBeUndefined();

		// stored trimmed, and read by the participants whose button it labels
		const read = await graphql<Label>({
			page: delegate,
			query: LABEL,
			variables: { id: d.conferenceB }
		});
		expect(read.data?.conference?.signButtonLabel).toBe('Zahlungspflichtig anmelden');

		const tooLong = await graphql({
			page: contentLead,
			query: SET_LABEL,
			variables: { id: d.conferenceB, label: 'x'.repeat(61) }
		});
		expect(codeOf(tooLong)).toBe('INVALID_INPUT');

		// emptied, the default is back
		const cleared = await graphql({
			page: contentLead,
			query: SET_LABEL,
			variables: { id: d.conferenceB, label: '' }
		});
		expect(cleared.errors).toBeUndefined();
		const after = await graphql<Label>({
			page: delegate,
			query: LABEL,
			variables: { id: d.conferenceB }
		});
		expect(after.data?.conference?.signButtonLabel).toBeNull();
	});
});
