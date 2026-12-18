import type { Browser } from '@playwright/test';
import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { INVITATION_LETTERS as ids } from '../seed/invitationLetters';

// Invitation letters for visa applications (`docs/architecture/invitation-letters.md`): issued by
// participant care only, naming only people of the conference, checkable by anybody through the
// signed code on the letter. Letters store nothing; the conference's text template is the one
// thing they write, so the tests run one after the other.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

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
const PDF = `mutation ($c: ID!, $r: ID!, $p: [ID!]!, $b: String, $k: LetterKind) {
	invitationLetterPdf(conferenceId: $c, recipientUserId: $r, userIds: $p, locale: "en", addressSource: SCHOOL, body: $b, kind: $k)
}`;
const TEXTS = `query ($c: ID!, $u: ID!) { invitationLetterOptions(conferenceId: $c, userId: $u) {
	texts { kind locale template generated }
	schoolHeadAddress { lines missing }
} }`;
const SET_TEMPLATE = `mutation ($c: ID!, $l: String!, $b: String) {
	setInvitationLetterTemplate(conferenceId: $c, kind: INVITATION, locale: $l, body: $b)
}`;
type Texts = {
	invitationLetterOptions: {
		texts: { kind: string; locale: string; template: string | null; generated: string }[];
		schoolHeadAddress: { lines: string[]; missing: boolean };
	};
};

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

test('the rest of the team gets no letter and writes no template', async ({ browser }) => {
	const page = await signedIn(browser, ids.moId);
	const variables = { c: ids.conferenceId, u: ids.taraId, r: ids.taraId, p: [ids.taraId] };
	expect(codeOf(await gql(page, OPTIONS, variables))).toBe('FORBIDDEN');
	expect(codeOf(await gql(page, PDF, variables))).toBe('FORBIDDEN');
	expect(codeOf(await gql(page, SET_TEMPLATE, { c: ids.conferenceId, l: 'de', b: 'Hallo' }))).toBe(
		'FORBIDDEN'
	);
	await page.close();
});

test('participant care keeps a template per kind and language and writes a text for one letter', async ({
	browser
}) => {
	const page = await signedIn(browser, ids.caraId);
	const texts = async () =>
		(
			(await gql<Texts>(page, TEXTS, { c: ids.conferenceId, u: ids.taraId })).data
				?.invitationLetterOptions.texts ?? []
		).filter((entry) => entry.kind === 'INVITATION');

	// without a template, the dialog starts from the generated text, for every kind
	const all = (await gql<Texts>(page, TEXTS, { c: ids.conferenceId, u: ids.taraId })).data
		?.invitationLetterOptions;
	expect(all?.texts.map((entry) => entry.template)).toEqual(Array(6).fill(null));
	expect(
		all?.texts.find((entry) => entry.kind === 'EXEMPTION_REQUEST' && entry.locale === 'de')
			?.generated
	).toContain('Freistellung');
	expect(all?.schoolHeadAddress.lines).toEqual(
		expect.arrayContaining(['To the head of school', 'E2E Liceum nr 1'])
	);
	const before = await texts();
	expect(before.find((entry) => entry.locale === 'en')?.generated).toContain('Stuttgart');

	const body = 'Für das Ministerium: {conference} in {place}.';
	expect((await gql(page, SET_TEMPLATE, { c: ids.conferenceId, l: 'de', b: body })).errors).toBe(
		undefined
	);
	const after = await texts();
	expect(after.find((entry) => entry.locale === 'de')?.template).toBe(body);
	expect(after.find((entry) => entry.locale === 'en')?.template).toBeNull();

	const own = await gql<{ invitationLetterPdf: string }>(page, PDF, {
		c: ids.conferenceId,
		r: ids.taraId,
		p: [ids.taraId],
		b: 'Only for this letter.\nWith a second line.'
	});
	expect(own.errors).toBeUndefined();
	expect(own.data?.invitationLetterPdf).toBeTruthy();

	// the template is the invitation's: an exemption request keeps its generated text
	const exemption = await gql<{ invitationLetterPdf: string }>(page, PDF, {
		c: ids.conferenceId,
		r: ids.taraId,
		p: [ids.svenId, ids.sinaId],
		k: 'EXEMPTION_REQUEST'
	});
	expect(exemption.errors).toBeUndefined();
	expect(exemption.data?.invitationLetterPdf).toBeTruthy();

	// an address typed in, here naming the head of school, replaces the school's
	const typed = await gql<{ invitationLetterPdf: string }>(
		page,
		`mutation ($c: ID!, $r: ID!, $p: [ID!]!, $a: [String!]) {
			invitationLetterPdf(conferenceId: $c, recipientUserId: $r, userIds: $p, locale: "de", addressSource: CUSTOM, customAddress: $a, kind: EXEMPTION_REQUEST)
		}`,
		{
			c: ids.conferenceId,
			r: ids.taraId,
			p: [ids.svenId],
			a: ['Frau Dr. Anna Nowak', 'Schulleitung', 'E2E Liceum nr 1']
		}
	);
	expect(typed.errors).toBeUndefined();

	// an empty text goes back to the generated one
	await gql(page, SET_TEMPLATE, { c: ids.conferenceId, l: 'de', b: '' });
	expect((await texts()).find((entry) => entry.locale === 'de')?.template).toBeNull();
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
	await page.getByRole('button', { name: 'Schreiben erstellen' }).click();

	const dialog = page.getByRole('dialog', { name: 'Schreiben erstellen' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByText('E2E Liceum nr 1')).toBeVisible();
	await expect(dialog.getByText('kein Geburtsdatum', { exact: true })).toBeVisible();
	await expect(dialog.getByRole('textbox', { name: 'Text nach der Tabelle' })).toHaveValue(
		/Stuttgart/
	);

	const download = page.waitForEvent('download');
	await dialog.getByRole('button', { name: 'PDF herunterladen' }).click();
	expect((await download).suggestedFilename()).toBe('invitation_letter_Tara_Teacher.pdf');

	// an exemption request goes to the head of the school, with its own text
	await dialog.getByRole('tab', { name: 'Befreiungsersuch an die Schulleitung' }).click();
	await expect(dialog.getByText('An die Schulleitung', { exact: true })).toBeVisible();
	// the conference is held in English, so the letter starts in English
	await expect(dialog.getByRole('textbox', { name: 'Text nach der Tabelle' })).toHaveValue(
		/excusing them from classes/
	);
	const exemption = page.waitForEvent('download');
	await dialog.getByRole('button', { name: 'PDF herunterladen' }).click();
	expect((await exemption).suggestedFilename()).toBe('exemption_request_Tara_Teacher.pdf');
});
