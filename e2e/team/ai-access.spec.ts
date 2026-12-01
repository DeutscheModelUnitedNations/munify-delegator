import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { aiAccessFixture as fixture } from '../seed/aiAccess';

// The personal AI access page (`my-account/ai-access`): every team member and system admin connects
// their assistant there, sees the conferences it is about with the switch of each (changeable by
// project management) and only what their own assistant did. The conference's whole log stays on
// the team page `team/ai-log`.

const { content, management } = fixture.team;

async function signedIn(page: Page, id: string, roles?: string[]) {
	// not as `startUrl`: `loginAs` takes landing under /my-account for the mandatory profile form
	await loginAs(page, fixedTestUser(id, { ...fixture.claims(id), ...(roles ? { roles } : {}) }));
	await page.goto('/my-account/ai-access');
	await waitForHydration(page);
}

async function gql<T>(page: Page, query: string) {
	const response = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query }
	});
	return (await response.json()) as { data?: T; errors?: { message: string }[] };
}

const row = (page: Page) =>
	page.getByTestId('ai-access-conference').filter({ hasText: fixture.title });

test.describe('personal AI access', () => {
	test('a team member sees the tab, the conference read-only and only their own calls', async ({
		page
	}) => {
		await signedIn(page, content.id);
		await expect(page.getByRole('tab', { name: 'KI-Zugang' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect(row(page)).toContainText('Leitung Inhalt');
		await expect(row(page)).toContainText('Erreichbar');
		await expect(row(page).getByRole('checkbox')).toBeChecked();
		await expect(row(page).getByRole('checkbox')).toBeDisabled();

		// the log stays closed until asked for
		await expect(page.getByText(fixture.tools.content)).toHaveCount(0);
		await page.getByText('Was dein Assistent getan hat').click();
		await expect(page.getByText(fixture.tools.content)).toBeVisible();
		await expect(page.getByText(fixture.tools.management)).toHaveCount(0);
	});

	test('the guides show the steps of the chosen app, the address filled in', async ({ page }) => {
		await signedIn(page, content.id);
		const url = (await page.getByTestId('ai-access-server-url').innerText()).trim();
		const guide = page.getByTestId('ai-access-guide');
		await expect(page.getByRole('button', { name: 'Claude', exact: true })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(guide).toContainText('Benutzerdefinierten Konnektor hinzufügen');

		await page.getByRole('button', { name: 'Claude Code' }).click();
		await expect(page.getByRole('button', { name: 'Claude Code' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(guide).toContainText(
			`claude mcp add --transport http --scope user delegator ${url}`
		);

		await page.getByRole('button', { name: 'Anderes Programm' }).click();
		await expect(guide).toContainText('mcp-remote');
		await expect(guide).toContainText(url);
	});

	test('project management may switch it', async ({ page }) => {
		await signedIn(page, management.id);
		await expect(row(page).getByRole('checkbox')).toBeEnabled();
	});

	test('somebody on no team gets no tab', async ({ page }) => {
		await signedIn(page, fixture.outsider.id);
		await expect(
			page.getByText('Du bist in keinem Team einer Konferenz', { exact: false })
		).toBeVisible();
		await page.goto('/my-account');
		await waitForHydration(page);
		await expect(page.getByRole('tab', { name: 'KI-Zugang' })).toHaveCount(0);
		const result = await gql<{ myAiAssistantConferences: unknown[] }>(
			page,
			'{ myAiAssistantConferences { conferenceId } }'
		);
		expect(result.data?.myAiAssistantConferences).toEqual([]);
	});

	test('a system admin off the team sees every conference and may switch it', async ({ page }) => {
		await signedIn(page, fixture.outsider.id, ['admin']);
		await expect(row(page)).toContainText('als Administrator*in');
		await expect(row(page).getByRole('checkbox')).toBeEnabled();
	});

	test('the API answers each person only their own calls', async ({ page }) => {
		await signedIn(page, content.id);
		const result = await gql<{ mcpAuditEntries: { tool: string }[] }>(
			page,
			`{ mcpAuditEntries(where: { conferenceId: { eq: "${fixture.conferenceId}" } }) { tool } }`
		);
		expect(result.data?.mcpAuditEntries.map((entry) => entry.tool)).toEqual([
			fixture.tools.content
		]);
	});

	test("the team's log keeps every call and links to the personal page", async ({ page }) => {
		await signedIn(page, management.id);
		await page.goto(`/dashboard/${fixture.conferenceId}/team/ai-log`);
		await waitForHydration(page);
		await expect(page.getByText(fixture.tools.content)).toBeVisible();
		await expect(page.getByText(fixture.tools.management)).toBeVisible();
		await page.getByRole('link', { name: 'Zu meinem KI-Zugang' }).click();
		await expect(page).toHaveURL(/\/my-account\/ai-access$/);
	});
});
