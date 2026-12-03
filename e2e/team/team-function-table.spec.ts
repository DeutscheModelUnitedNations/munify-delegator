import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { teamFunctionTableFixture as fixture } from '../seed/teamFunctionTable';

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
