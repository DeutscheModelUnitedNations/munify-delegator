import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_AGENDA_ITEM_ID,
	E2E_PAPER_DELEGATE_USER_ID,
	E2E_PAPER_DELEGATION_ID,
	E2E_PAPER_REVIEWER_ID
} from '../seed/seed';
import { graphql, type GraphQLResult } from '../support/graphql';

// A review published under a team name (`anonymousAs`) keeps its reviewer from the paper's
// author: the review's `reviewer` resolves to nothing for them, and filtering by `reviewerId`
// does not find it. The paper team still sees who wrote it.

const content = (text: string) => ({
	type: 'doc',
	content: [{ type: 'paragraph', content: [{ type: 'text', text }] }]
});

const CREATE_PAPER = `mutation ($delegationId: ID!, $agendaItemId: ID!, $content: JSON!) {
	createPaper(delegationId: $delegationId, agendaItemId: $agendaItemId, type: WORKING_PAPER, content: $content, status: SUBMITTED) { id }
}`;
const REVIEW = `mutation ($paperId: ID!, $comments: JSON!) {
	createPaperReview(paperId: $paperId, comments: $comments, newStatus: CHANGES_REQUESTED, anonymousAs: RESEARCH_SERVICE) { reviewId }
}`;
const REVIEW_CUSTOM = `mutation ($paperId: ID!, $comments: JSON!, $name: String) {
	createPaperReview(paperId: $paperId, comments: $comments, newStatus: CHANGES_REQUESTED, anonymousAs: CUSTOM, anonymousName: $name) { reviewId }
}`;
const HISTORY = `query ($id: ID!) {
	paper(id: $id) { versions { reviews { id anonymousAs anonymousName reviewer { id givenName familyName } } } }
}`;
const BY_REVIEWER = `query ($id: ID!, $reviewerId: ID!) {
	paper(id: $id) { versions { reviews(where: { reviewerId: { eq: $reviewerId } }) { id anonymousAs reviewer { id } } } }
}`;

type History = {
	paper: {
		versions: {
			reviews: {
				id: string;
				anonymousAs: string | null;
				anonymousName?: string | null;
				reviewer: { id: string } | null;
			}[];
		}[];
	};
};
const reviewsOf = (result: GraphQLResult) => {
	expect(result.errors, JSON.stringify(result)).toBeUndefined();
	// TYPE-SAFETY-EXCEPTION: a raw GraphQL response, shaped by the query above
	return (result.data as unknown as History).paper.versions.flatMap((version) => version.reviews);
};

test('the author of an anonymously reviewed paper never learns who reviewed it', async ({
	browser
}) => {
	const author = await (await browser.newContext()).newPage();
	await loginAs(author, fixedTestUser(E2E_PAPER_DELEGATE_USER_ID));
	const created = await graphql({
		page: author,
		query: CREATE_PAPER,
		variables: {
			delegationId: E2E_PAPER_DELEGATION_ID,
			agendaItemId: E2E_AGENDA_ITEM_ID,
			content: content('E2E anonymous review paper.')
		},
		locale: 'en'
	});
	expect(created.errors, JSON.stringify(created)).toBeUndefined();
	const paperId = (created.data?.createPaper as { id: string }).id;

	const reviewer = await (await browser.newContext()).newPage();
	await loginAs(reviewer, fixedTestUser(E2E_PAPER_REVIEWER_ID));
	const reviewed = await graphql({
		page: reviewer,
		query: REVIEW,
		variables: { paperId, comments: content('Please revise.') },
		locale: 'en'
	});
	expect(reviewed.errors, JSON.stringify(reviewed)).toBeUndefined();
	const reviewId = (reviewed.data?.createPaperReview as { reviewId: string }).reviewId;

	// The team sees the reviewer and the name the review went out under.
	const teamView = reviewsOf(
		await graphql({ page: reviewer, query: HISTORY, variables: { id: paperId }, locale: 'en' })
	);
	expect(teamView.find((review) => review.id === reviewId)).toMatchObject({
		anonymousAs: 'RESEARCH_SERVICE',
		reviewer: { id: E2E_PAPER_REVIEWER_ID }
	});

	// The author reads the review, under the team name only.
	const authorView = reviewsOf(
		await graphql({ page: author, query: HISTORY, variables: { id: paperId }, locale: 'en' })
	);
	expect(authorView.find((review) => review.id === reviewId)).toEqual({
		id: reviewId,
		anonymousAs: 'RESEARCH_SERVICE',
		anonymousName: null,
		reviewer: null
	});

	const filtered = reviewsOf(
		await graphql({
			page: author,
			query: BY_REVIEWER,
			variables: { id: paperId, reviewerId: E2E_PAPER_REVIEWER_ID },
			locale: 'en'
		})
	);
	expect(filtered).toEqual([]);
});

test('a review can go out under a name the reviewer types', async ({ browser }) => {
	const author = await (await browser.newContext()).newPage();
	await loginAs(author, fixedTestUser(E2E_PAPER_DELEGATE_USER_ID));
	const created = await graphql({
		page: author,
		query: CREATE_PAPER,
		variables: {
			delegationId: E2E_PAPER_DELEGATION_ID,
			agendaItemId: E2E_AGENDA_ITEM_ID,
			content: content('E2E custom name review paper.')
		},
		locale: 'en'
	});
	expect(created.errors, JSON.stringify(created)).toBeUndefined();
	const paperId = (created.data?.createPaper as { id: string }).id;

	const reviewer = await (await browser.newContext()).newPage();
	await loginAs(reviewer, fixedTestUser(E2E_PAPER_REVIEWER_ID));
	const comments = content('Please revise.');

	// CUSTOM needs a name
	const nameless = await graphql({
		page: reviewer,
		query: REVIEW_CUSTOM,
		variables: { paperId, comments, name: null },
		locale: 'en'
	});
	expect(nameless.errors?.length).toBeGreaterThan(0);

	const reviewed = await graphql({
		page: reviewer,
		query: REVIEW_CUSTOM,
		variables: {
			paperId,
			comments,
			name: '  Vorsitz der Generalversammlung '
		},
		locale: 'en'
	});
	expect(reviewed.errors, JSON.stringify(reviewed)).toBeUndefined();
	const reviewId = (reviewed.data?.createPaperReview as { reviewId: string }).reviewId;

	const authorView = reviewsOf(
		await graphql({ page: author, query: HISTORY, variables: { id: paperId }, locale: 'en' })
	);
	expect(authorView.find((review) => review.id === reviewId)).toEqual({
		id: reviewId,
		anonymousAs: 'CUSTOM',
		anonymousName: 'Vorsitz der Generalversammlung',
		reviewer: null
	});
});
