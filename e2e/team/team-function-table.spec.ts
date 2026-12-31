import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { teamFunctionTableFixture as fixture } from '../seed/teamFunctionTable';
import { codeOf } from '../support/errors';

// Handing out functions right in the team table: project management switches on the column set
// "Funktionen", makes a member consultant of a committee and looks after the press, and the
// summary column, sorting and the "no function" filter follow. The fixture
// (e2e/seed/teamFunctionTable.ts) starts every run with Chris Chair chairing TFGV only.
test.describe.configure({ mode: 'serial' });

const MEMBERS = `/dashboard/${fixture.conferenceId}/team/members`;
const { management } = fixture.team;

async function openWithFunctions(page: Page) {
	await loginAs(
		page,
		fixedTestUser(management.id, { given_name: management.given, family_name: management.family }),
		{ startUrl: MEMBERS }
	);
	await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 20_000 });
	await page.getByRole('button', { name: 'Spalten', exact: true }).click();
	await page.getByTestId('column-set-@teamFunctions').check();
	// the summary column; its name carries its description, the set switch above is named alike
	await page.getByRole('checkbox', { name: /^Funktionen Alle Funktionen der Person/ }).check();
	await page.keyboard.press('Escape');
}

// by given name: the family name "Mitglied" is also what the role column says
const rowOf = (page: Page, given: string) =>
	page.locator('tbody tr').filter({ has: page.getByText(given, { exact: true }) });

test('the function columns show who holds what and switch it in place', async ({ page }) => {
	await openWithFunctions(page);
	await expect(page.getByRole('columnheader', { name: fixture.gv })).toBeVisible();
	await expect(page.getByRole('columnheader', { name: fixture.pressName })).toBeVisible();

	const chair = rowOf(page, 'Chris');
	await expect(chair.getByRole('checkbox', { name: `Vorsitz · ${fixture.gv}` })).toBeChecked();
	await expect(chair.getByText(`${fixture.gv} Vorsitz`)).toBeVisible();

	const member = rowOf(page, 'Milan');
	const consultant = member.getByRole('checkbox', { name: `Gremienberatung · ${fixture.sr}` });
	await expect(consultant).not.toBeChecked();
	await consultant.check();
	await expect(member.getByText(`${fixture.sr} Beratung`)).toBeVisible();

	const press = member.getByRole('checkbox', { name: `Betreuung ${fixture.pressName}` });
	await press.check();
	await expect(member.getByText(fixture.pressName, { exact: true })).toBeVisible();

	// saved: the functions dialog shows them too
	await member.getByTestId('team-functions-open').click();
	await expect(
		page.getByTestId('team-functions').getByRole('checkbox', {
			name: `Gremienberatung · ${fixture.sr}`
		})
	).toBeChecked();
});

test('the summary column finds everyone without a function', async ({ page }) => {
	const state = {
		v: 1,
		visibility: { functions: true },
		order: [],
		sizes: {},
		sorting: [],
		filter: {
			type: 'group',
			op: 'and',
			items: [{ type: 'condition', column: 'functions', operator: 'empty' }]
		},
		grouping: [],
		groups: { collapsed: false, toggled: [] },
		pageSize: 50
	};
	const encoded = Buffer.from(JSON.stringify(state)).toString('base64url');
	await loginAs(
		page,
		fixedTestUser(management.id, { given_name: management.given, family_name: management.family }),
		{ startUrl: `${MEMBERS}?state=${encoded}` }
	);
	await expect(rowOf(page, 'Petra')).toBeVisible({ timeout: 20_000 });
	await expect(rowOf(page, 'Chris')).toHaveCount(0);
});

test('the paper plane sends a member the overview of their notifications', async ({ page }) => {
	await loginAs(
		page,
		fixedTestUser(management.id, { given_name: management.given, family_name: management.family }),
		{ startUrl: MEMBERS }
	);
	const chair = rowOf(page, 'Chris');
	await expect(chair).toBeVisible({ timeout: 20_000 });
	await chair.getByTestId('team-kickoff-send').click();
	const dialog = page.getByRole('alertdialog');
	await expect(dialog).toContainText('Chris Chair');
	await dialog.getByRole('button', { name: 'Kickoff zu Benachrichtigungen senden' }).click();
	// whether the mail server took it depends on the environment; the count is told either way
	await expect(page.getByText(/^Kickoff verschickt: \d per E-Mail/)).toBeVisible();
});

test('the selection gets the overview in one go', async ({ page }) => {
	await loginAs(
		page,
		fixedTestUser(management.id, { given_name: management.given, family_name: management.family }),
		{ startUrl: MEMBERS }
	);
	await expect(rowOf(page, 'Chris')).toBeVisible({ timeout: 20_000 });
	await expect(page.getByTestId('team-kickoff-selection')).toHaveCount(0);
	for (const given of ['Chris', 'Milan']) {
		await rowOf(page, given).getByRole('checkbox').first().check();
	}
	await page.getByTestId('team-kickoff-selection').click();
	await expect(page.getByRole('alertdialog')).toContainText('2 Teammitglieder');
	await page
		.getByRole('alertdialog')
		.getByRole('button', { name: 'Kickoff zu Benachrichtigungen senden' })
		.click();
	await expect(page.getByText(/^Kickoff verschickt:/)).toBeVisible();
	// sent: the selection is cleared
	await expect(page.getByTestId('team-kickoff-selection')).toHaveCount(0);
});

test('only who manages the team sends the overview, and only to its own members', async ({
	browser
}) => {
	const send = async (as: { id: string; given: string; family: string }, ids: string[]) => {
		const page = await (await browser.newContext()).newPage();
		await loginAs(page, fixedTestUser(as.id, { given_name: as.given, family_name: as.family }));
		const res = await page.request.post('/api/graphql', {
			headers: { 'x-locale': 'en' },
			data: {
				query: `mutation($c: ID!, $ids: [ID!]!) {
					sendTeamKickoff(conferenceId: $c, teamMemberIds: $ids) { mailed onSlack failed }
				}`,
				variables: { c: fixture.conferenceId, ids }
			}
		});
		const body = (await res.json()) as { errors?: { extensions?: object }[] };
		await page.context().close();
		return codeOf(body);
	};
	// a member without the right to manage the team
	expect(await send(fixture.team.chair, ['e2e-anything'])).toBe('FORBIDDEN');
	// a member of no team of this conference
	expect(await send(management, ['e2e-not-a-member-here'])).toBe('NOT_FOUND');
	// nobody at all
	expect(await send(management, [])).toBe('INVALID_INPUT');
});
