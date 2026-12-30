import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { callTool, mcpToken } from '../support/mcp';
import { aiLogFixture as fixture } from '../seed/aiAccess';

// The team's AI log (`team/ai-log`) shows every call, the latest first, a page at a time. Opened by a full page
// load, its rows come from the server's render; with Svelte 5.59 the first live update after that
// (a new call, which also pushes the page's oldest one out) left only the new row standing until a reload.

const { management } = fixture;
const logPath = `/dashboard/${fixture.conferenceId}/team/ai-log`;

test('a call made while the log is open joins the rows the server rendered', async ({
	page,
	request,
	baseURL
}) => {
	test.setTimeout(90_000);
	await loginAs(
		page,
		fixedTestUser(management.id, { given_name: management.given, family_name: management.family })
	);
	// a full page load, so the rows are hydrated from the server's render
	await page.goto(logPath);
	await waitForHydration(page);

	const log = page.locator('[data-tour="team.aiLog.log"]');
	const rows = log.locator('tbody tr');
	const pager = log.getByRole('navigation');
	await expect(rows).toHaveCount(50);
	await expect(pager).toContainText(String(fixture.calls));
	await expect(rows.first()).toContainText(fixture.oldTool);

	const token = await mcpToken(request, management.id, new URL('/mcp', baseURL).href);
	// A call made before the page's subscription has its first result is not announced to it, so
	// call until the page shows one.
	await expect(async () => {
		const { isError } = await callTool({
			request,
			token,
			name: 'team_todo',
			args: { conferenceId: fixture.conferenceId }
		});
		expect(isError).toBe(false);
		await expect(rows.first()).toContainText('team_todo', { timeout: 3_000 });
	}).toPass({ timeout: 30_000 });

	// still one page, the server's rows among them
	await expect(rows).toHaveCount(50);
	await expect(rows.last()).toContainText(fixture.oldTool);

	// the oldest calls are on the last page
	await pager.getByRole('button', { name: '5', exact: true }).click();
	await expect(rows.first()).toContainText(fixture.oldTool);
	await expect(rows).not.toHaveCount(50);
});
