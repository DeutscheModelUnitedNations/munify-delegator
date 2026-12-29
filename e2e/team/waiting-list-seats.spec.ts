import type { Page } from '@playwright/test';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_WAITING_SEATS_CONFERENCE_ID,
	E2E_WAITING_SEATS_PARTICIPANT_CARE_ID,
	E2E_WAITING_SEATS_PEOPLE,
	E2E_WAITING_SEATS_PRESS_ROLE_ID,
	E2E_WAITING_SEATS_SCHOOL
} from '../seed/waitingListSeats';
import { codeOf } from '../support/errors';

// Rejected applicants keep their registration and may join the waiting list; participant care
// seats them from there into a custom role. The fixture (e2e/seed/waitingListSeats.ts) is reset
// on every run, and each spec seats somebody else.

const conferenceId = E2E_WAITING_SEATS_CONFERENCE_ID;
const { rejectedSingle, rejectedDelegate, roleHolder } = E2E_WAITING_SEATS_PEOPLE;

interface GraphQLResponse<T> {
	data?: T | null;
	errors?: { message: string; extensions?: object }[];
}

async function graphql<T = unknown>(page: Page, query: string): Promise<GraphQLResponse<T>> {
	const res = await page.request.post('/api/graphql', { data: { query } });
	return await res.json();
}

function seat(page: Page, userId: string) {
	return graphql<{ createAppliedSingleParticipant: { id: string } }>(
		page,
		`mutation { createAppliedSingleParticipant(conferenceId: "${conferenceId}", userId: "${userId}", roleId: "${E2E_WAITING_SEATS_PRESS_ROLE_ID}") { id } }`
	);
}

/** The person's waiting list entry, single registrations, delegation memberships and school */
async function partOf(page: Page, userId: string) {
	const { data } = await graphql<{
		waitingListEntries: { assignedAt: string | null }[];
		singleParticipants: { assignedRole: { id: string } | null }[];
		delegationMembers: { id: string }[];
		conferenceParticipants: { school: { name: string } | null }[];
	}>(
		page,
		`query {
			waitingListEntries(where: { conferenceId: { eq: "${conferenceId}" }, userId: { eq: "${userId}" } }) { assignedAt }
			singleParticipants(where: { conference: { id: { eq: "${conferenceId}" } }, user: { id: { eq: "${userId}" } } }) { assignedRole { id } }
			delegationMembers(where: { conference: { id: { eq: "${conferenceId}" } }, user: { id: { eq: "${userId}" } } }) { id }
			conferenceParticipants(where: { conferenceId: { eq: "${conferenceId}" }, userId: { eq: "${userId}" } }) { school { name } }
		}`
	);
	return data;
}

test.beforeEach(async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_WAITING_SEATS_PARTICIPANT_CARE_ID));
});

test('a rejected single applicant is seated from the waiting list', async ({ page }) => {
	const res = await seat(page, rejectedSingle.id);
	expect(res.errors, JSON.stringify(res)).toBeUndefined();

	const part = await partOf(page, rejectedSingle.id);
	expect(part?.waitingListEntries[0]?.assignedAt).toBeTruthy();
	// the rejected registration is replaced by the seated one
	expect(part?.singleParticipants).toEqual([
		{ assignedRole: { id: E2E_WAITING_SEATS_PRESS_ROLE_ID } }
	]);
	expect(part?.conferenceParticipants[0]?.school?.name).toBe(E2E_WAITING_SEATS_SCHOOL);
});

test('a rejected delegate is seated as a single participant', async ({ page }) => {
	const res = await seat(page, rejectedDelegate.id);
	expect(res.errors, JSON.stringify(res)).toBeUndefined();

	const part = await partOf(page, rejectedDelegate.id);
	expect(part?.waitingListEntries[0]?.assignedAt).toBeTruthy();
	expect(part?.delegationMembers).toEqual([]);
	expect(part?.singleParticipants).toEqual([
		{ assignedRole: { id: E2E_WAITING_SEATS_PRESS_ROLE_ID } }
	]);
});

test('somebody holding a role is not seated again', async ({ page }) => {
	const res = await seat(page, roleHolder.id);
	expect(codeOf(res), JSON.stringify(res)).toBe('CONFLICT');
});
