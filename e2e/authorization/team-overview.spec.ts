import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { TEAM_OVERVIEW } from '../seed/teamOverview';
import { graphql } from '../support/graphql';

// The figures the team overview's widgets added to the API: the entrance today and the
// certificates for participant care only, and how many have not answered a survey only for those
// who manage the participants (null for anybody else reading the question).

const ENTRANCE = `query ($id: ID!, $since: DateTime!) {
	entranceSummary(conferenceId: $id, since: $since) { expected checkedIn minorsWithoutConsent }
}`;
const CERTIFICATES = `query ($id: ID!) { certificateHoldersCount(conferenceId: $id) }`;
const SURVEYS = `query ($id: ID!) {
	surveyQuestions(where: { conferenceId: { eq: $id } }) { id unansweredCount }
}`;

const startOfToday = () => {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
};

test('participant care reads the entrance, the certificates and the open answers', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(TEAM_OVERVIEW.careId));

	const entrance = await graphql({
		page,
		query: ENTRANCE,
		variables: { id: TEAM_OVERVIEW.activeId, since: startOfToday() },
		locale: 'en'
	});
	expect(entrance.data?.entranceSummary, JSON.stringify(entrance)).toEqual({
		expected: 2,
		checkedIn: 1,
		minorsWithoutConsent: 1
	});

	const certificates = await graphql({
		page,
		query: CERTIFICATES,
		variables: { id: TEAM_OVERVIEW.postId },
		locale: 'en'
	});
	expect(certificates.data?.certificateHoldersCount, JSON.stringify(certificates)).toBe(1);

	const surveys = await graphql({
		page,
		query: SURVEYS,
		variables: { id: TEAM_OVERVIEW.preparationId },
		locale: 'en'
	});
	expect(surveys.data?.surveyQuestions, JSON.stringify(surveys)).toEqual([
		{ id: TEAM_OVERVIEW.surveyId, unansweredCount: 1 }
	]);
});

test('a reviewer reads neither the entrance nor the certificates', async ({ page }) => {
	await loginAs(page, fixedTestUser(TEAM_OVERVIEW.reviewerId));

	const entrance = await graphql({
		page,
		query: ENTRANCE,
		variables: { id: TEAM_OVERVIEW.activeId, since: startOfToday() },
		locale: 'en'
	});
	expect(entrance.errors?.[0]?.message, JSON.stringify(entrance)).toMatch(/Access denied/);

	const certificates = await graphql({
		page,
		query: CERTIFICATES,
		variables: { id: TEAM_OVERVIEW.postId },
		locale: 'en'
	});
	expect(certificates.errors?.[0]?.message, JSON.stringify(certificates)).toMatch(/Access denied/);
});

test('a participant reads the survey, but not how many have not answered', async ({ page }) => {
	await loginAs(page, fixedTestUser('e2e-ovw-delegate'));

	const surveys = await graphql({
		page,
		query: SURVEYS,
		variables: { id: TEAM_OVERVIEW.preparationId },
		locale: 'en'
	});
	expect(surveys.data?.surveyQuestions, JSON.stringify(surveys)).toEqual([
		{ id: TEAM_OVERVIEW.surveyId, unansweredCount: null }
	]);
});
