import pg from 'pg';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { callTool, listTools, mcpToken } from '../support/mcp';
import {
	E2E_SNIPPET_IDS,
	E2E_SNIPPET_NAMES,
	E2E_SNIPPETS_CONFERENCE_ID,
	E2E_SNIPPETS_OFF_CONFERENCE_ID,
	E2E_SNIPPETS_PEOPLE
} from '../seed/reviewerSnippets';

// Review snippets for AI assistants (src/api/handlers/reviewerSnippet/): an assistant reads only
// its person's snippets they let AI assistants read, writes only those, never deletes one and
// never decides which it may read.

const C = E2E_SNIPPETS_CONFERENCE_ID;

async function sql<Row extends Record<string, unknown>>(statement: string, values: unknown[] = []) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		return (await client.query<Row>(statement, values)).rows;
	} finally {
		await client.end();
	}
}

test.describe('review snippets over MCP', () => {
	test.describe.configure({ mode: 'serial' });
	let token = '';

	test.beforeAll(async ({ playwright, baseURL }) => {
		const request = await playwright.request.newContext({ ignoreHTTPSErrors: true });
		token = await mcpToken(request, E2E_SNIPPETS_PEOPLE.reviewer, new URL('/mcp', baseURL).href);
		await request.dispose();
	});

	test('reads only the own snippets the person lets AI assistants read', async ({ request }) => {
		const { text, isError } = await callTool({
			request,
			token,
			name: 'review_snippets',
			args: { conferenceId: C }
		});
		expect(isError).toBe(false);
		const answer = JSON.parse(text);
		expect(answer.snippets).toEqual([
			expect.objectContaining({
				snippetId: E2E_SNIPPET_IDS.closing,
				name: E2E_SNIPPET_NAMES.closing,
				markdown: 'Mit freundlichen Grüßen,  \nVorsitz {{Gremium}}',
				placeholders: ['Gremium']
			})
		]);
		expect(text).not.toContain(E2E_SNIPPET_NAMES.hidden);
		expect(text).not.toContain(E2E_SNIPPET_NAMES.others);

		const viaQuery = await callTool({
			request,
			token,
			name: 'graphql_query',
			args: { conferenceId: C, query: '{ reviewerSnippets { name markdown } }' }
		});
		expect(viaQuery.text).not.toContain(E2E_SNIPPET_NAMES.hidden);
		expect(viaQuery.text).not.toContain(E2E_SNIPPET_NAMES.others);
	});

	test('reads nothing in a conference without AI assistants', async ({ request }) => {
		const { isError } = await callTool({
			request,
			token,
			name: 'review_snippets',
			args: { conferenceId: E2E_SNIPPETS_OFF_CONFERENCE_ID }
		});
		expect(isError).toBe(true);
	});

	test('offers creating and changing, never deleting or switching', async ({ request }) => {
		const tools = await listTools({ request, token });
		const names = tools.map((tool) => tool.name);
		expect(names).toEqual(
			expect.arrayContaining(['review_snippets', 'createReviewerSnippet', 'updateReviewerSnippet'])
		);
		expect(names).not.toContain('deleteReviewerSnippet');
		const raw = JSON.stringify(tools);
		expect(raw).not.toMatch(/"aiReadable":\{/);
	});

	test('saves a snippet the assistant can read again', async ({ request }) => {
		const { text, isError } = await callTool({
			request,
			token,
			name: 'createReviewerSnippet',
			args: { conferenceId: C, name: 'E2E Quellen', markdown: 'Bitte ergänzen Sie **Quellen**.' }
		});
		expect(isError).toBe(false);
		expect(text).toContain('E2E Quellen');
		expect(
			await sql('SELECT ai_readable FROM reviewer_snippet WHERE user_id = $1 AND name = $2', [
				E2E_SNIPPETS_PEOPLE.reviewer,
				'E2E Quellen'
			])
		).toEqual([{ ai_readable: true }]);
	});

	test('changes a readable snippet, not a hidden one or another person’s', async ({ request }) => {
		const changed = await callTool({
			request,
			token,
			name: 'updateReviewerSnippet',
			args: {
				conferenceId: C,
				id: E2E_SNIPPET_IDS.closing,
				markdown: 'Beste Grüße,  \nVorsitz {{Gremium}}'
			}
		});
		expect(changed.isError).toBe(false);

		for (const id of [E2E_SNIPPET_IDS.hidden, E2E_SNIPPET_IDS.others]) {
			const refused = await callTool({
				request,
				token,
				name: 'updateReviewerSnippet',
				args: { conferenceId: C, id, markdown: 'Überschrieben' }
			});
			expect(refused.isError).toBe(true);
		}
		const untouched = await sql<{ content: unknown }>(
			'SELECT content FROM reviewer_snippet WHERE id = ANY($1)',
			[[E2E_SNIPPET_IDS.hidden, E2E_SNIPPET_IDS.others]]
		);
		expect(JSON.stringify(untouched)).not.toContain('Überschrieben');
	});
});

test('the reviewer lets AI assistants read a snippet from the list', async ({ page }) => {
	await sql('UPDATE reviewer_snippet SET ai_readable = false WHERE id = $1', [
		E2E_SNIPPET_IDS.hidden
	]);
	await loginAs(page, fixedTestUser(E2E_SNIPPETS_PEOPLE.reviewer), {
		startUrl: `/dashboard/${C}/paperhub/snippets`
	});
	const toggle = page
		.getByRole('row', { name: new RegExp(E2E_SNIPPET_NAMES.hidden) })
		.getByRole('button', { pressed: false })
		.first();
	await expect(toggle).toBeVisible();
	await toggle.click();
	await expect
		.poll(async () =>
			sql('SELECT ai_readable FROM reviewer_snippet WHERE id = $1', [E2E_SNIPPET_IDS.hidden])
		)
		.toEqual([{ ai_readable: true }]);
	await sql('UPDATE reviewer_snippet SET ai_readable = false WHERE id = $1', [
		E2E_SNIPPET_IDS.hidden
	]);
});
