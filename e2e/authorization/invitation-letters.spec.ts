import type { Browser } from '@playwright/test';
import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { INVITATION_LETTERS as ids } from '../seed/invitationLetters';

// Invitation letters for visa applications (`docs/architecture/invitation-letters.md`): issued by
// participant care only, naming only people of the conference, checkable by anybody through the
// signed code on the letter. Letters store nothing, so these tests only read.
test.describe.configure({ timeout: 90_000 });

type GraphQLResult<T = Record<string, unknown>> = {
	data?: T | null;
	errors?: { message: string; extensions?: { code?: string } }[];
};

async function gql<T = Record<string, unknown>>(
	page: Page,
	query: string,
	variables: Record<string, unknown> = {}
) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query, variables }
	});
	return (await res.json()) as GraphQLResult<T>;
}

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(browser: Browser, id: string) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id));
	return page;
}

const OPTIONS = `query ($c: ID!, $u: ID!) { invitationLetterOptions(conferenceId: $c, userId: $u) {
	defaultLocale defaultAddressSource
	schoolAddress { lines missing }
	people { userId name hasBirthday ticked }
} }`;
const PDF = `mutation ($c: ID!, $r: ID!, $p: [ID!]!) {
	invitationLetterPdf(conferenceId: $c, recipientUserId: $r, userIds: $p, locale: "en", addressSource: SCHOOL)
}`;

test('participant care gets the teacher, her students and her school', async ({ browser }) => {
	const page = await signedIn(browser, ids.caraId);
	const result = await gql<{
		invitationLetterOptions: {
			defaultLocale: string;
			defaultAddressSource: string;
			schoolAddress: { lines: string[]; missing: boolean };
			people: { userId: string; name: string; hasBirthday: boolean; ticked: boolean }[];
		};
	}>(page, OPTIONS, { c: ids.conferenceId, u: ids.taraId });
	expect(result.errors).toBeUndefined();
	const options = result.data?.invitationLetterOptions;
	expect(options?.defaultLocale).toBe('en');
	expect(options?.defaultAddressSource).toBe('SCHOOL');
	expect(options?.schoolAddress.lines).toEqual(
		expect.arrayContaining(['E2E Liceum nr 1', 'ul. Marszałkowska 12', '00-001 Warszawa'])
	);
	expect(options?.people.map((person) => [person.userId, person.ticked]).sort()).toEqual(
		[
			[ids.sinaId, true],
			[ids.svenId, true],
			[ids.taraId, true]
		].sort()
	);
	expect(options?.people.find((person) => person.userId === ids.sinaId)?.hasBirthday).toBe(false);
	await page.close();
});

test('participant care downloads a signed letter that anybody can check', async ({
	browser,
	page
}) => {
	const care = await signedIn(browser, ids.caraId);
	const result = await gql<{ invitationLetterPdf: string }>(care, PDF, {
		c: ids.conferenceId,
		r: ids.taraId,
		p: [ids.taraId, ids.svenId, ids.sinaId]
	});
	expect(result.errors).toBeUndefined();
	const pdf = Buffer.from(result.data?.invitationLetterPdf ?? '', 'base64');
	expect(pdf.subarray(0, 4).toString('latin1')).toBe('%PDF');
	await care.close();

	// a code that is not a letter is refused publicly, without a login
	await page.goto('/validateInvitationLetter/not-a-letter');
	await expect(page.getByText(/nicht gültig|not valid/i).first()).toBeVisible({ timeout: 15_000 });
});

test('the rest of the team gets no letter', async ({ browser }) => {
	const page = await signedIn(browser, ids.moId);
	const variables = { c: ids.conferenceId, u: ids.taraId, r: ids.taraId, p: [ids.taraId] };
	expect(codeOf(await gql(page, OPTIONS, variables))).toBe('FORBIDDEN');
	expect(codeOf(await gql(page, PDF, variables))).toBe('FORBIDDEN');
	await page.close();
});

test('a letter names nobody from another conference', async ({ browser }) => {
	const page = await signedIn(browser, ids.caraId);
	const result = await gql(page, PDF, {
		c: ids.conferenceId,
		r: ids.taraId,
		p: [ids.taraId, ids.ottoId]
	});
	expect(codeOf(result)).toBe('NOT_FOUND');
	expect(codeOf(await gql(page, OPTIONS, { c: ids.conferenceId, u: ids.ottoId }))).toBe(
		'NOT_FOUND'
	);
	await page.close();
});

test('the person card builds the letter and downloads it', async ({ page }) => {
	await loginAs(page, fixedTestUser(ids.caraId));
	await page.goto(`/dashboard/${ids.conferenceId}/team/user/${ids.taraId}`);
	await waitForHydration(page);

	const menu = page.locator('summary[aria-label="Weitere Aktionen"]').first();
	await expect(menu).toBeVisible({ timeout: 30_000 });
	await menu.click();
	await page.getByRole('button', { name: 'Einladungsschreiben (Visum)' }).click();

	const dialog = page.getByRole('dialog', { name: 'Einladungsschreiben' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByText('E2E Liceum nr 1')).toBeVisible();
	await expect(dialog.getByText('kein Geburtsdatum', { exact: true })).toBeVisible();

	const download = page.waitForEvent('download');
	await dialog.getByRole('button', { name: 'PDF herunterladen' }).click();
	expect((await download).suggestedFilename()).toBe('invitation_letter_Tara_Teacher.pdf');
});
