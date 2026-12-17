import { test, expect } from '../support/test';
import pg from 'pg';
import { callTool, listTools, mcpToken } from '../support/mcp';
import { E2E_MCP_CARE_ID, E2E_MCP_CONFERENCE_ID } from '../seed/mcp';
import {
	E2E_MCP_SCHOOL_CONTACT_NAME,
	E2E_MCP_SCHOOL_DUPLICATE_ID,
	E2E_MCP_SCHOOL_ID,
	E2E_MCP_SCHOOL_NOTES
} from '../seed/mcpSchools';

// An assistant tidies up the schools of its conference: fills in addresses, cleans up names and
// merges duplicates. A school's contact person and the team's notes may name people, so they are
// neither read nor written over MCP.

test.describe('Schools over MCP', () => {
	test.describe.configure({ mode: 'serial' });
	let token: string;

	test.beforeAll(async ({ playwright, baseURL }) => {
		const request = await playwright.request.newContext({ ignoreHTTPSErrors: true });
		token = await mcpToken(request, E2E_MCP_CARE_ID, new URL('/mcp', baseURL).href);
		await request.dispose();
	});

	test('offers the school tools without contact and notes', async ({ request }) => {
		const tools = await listTools({ request, token });
		const names = tools.map((tool) => tool.name);
		expect(names).toEqual(
			expect.arrayContaining([
				'updateSchool',
				'mergeSchools',
				'analyzeSchoolSuggestions',
				'dismissSchoolSuggestion'
			])
		);
		const update = JSON.stringify(tools.find((tool) => tool.name === 'updateSchool'));
		expect(update).toContain('"street"');
		for (const field of ['contactName', 'contactEmail', 'contactPhone', 'notes']) {
			expect(update).not.toContain(`"${field}"`);
		}
	});

	test('reads the address but not the contact person', async ({ request }) => {
		const { text, isError } = await callTool({
			request,
			token,
			name: 'graphql_query',
			args: {
				conferenceId: E2E_MCP_CONFERENCE_ID,
				query: `{ school(id: "${E2E_MCP_SCHOOL_ID}") { name street zip city contactName contactEmail notes } }`
			}
		});
		expect(isError).toBe(false);
		expect(text).not.toContain(E2E_MCP_SCHOOL_CONTACT_NAME);
		expect(text).not.toContain(E2E_MCP_SCHOOL_NOTES);
		expect(JSON.parse(text).school).toEqual({
			name: 'Goethe-Gymnasium Bonn',
			street: null,
			zip: null,
			city: 'Bonn',
			contactName: '[redacted]',
			contactEmail: '[redacted]',
			notes: '[redacted]'
		});
	});

	test('fills in the address', async ({ request }) => {
		const { text, isError } = await callTool({
			request,
			token,
			name: 'updateSchool',
			args: {
				conferenceId: E2E_MCP_CONFERENCE_ID,
				id: E2E_MCP_SCHOOL_ID,
				street: 'Adenauerallee 50',
				zip: '53113',
				country: 'DEU'
			}
		});
		expect(isError).toBe(false);
		expect(text).toContain('Adenauerallee 50');
	});

	test('never writes the notes', async ({ request }) => {
		await callTool({
			request,
			token,
			name: 'updateSchool',
			args: { conferenceId: E2E_MCP_CONFERENCE_ID, id: E2E_MCP_SCHOOL_ID, notes: 'Überschrieben' }
		});
		const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
		await client.connect();
		try {
			const { rows } = await client.query('SELECT notes FROM school WHERE id = $1', [
				E2E_MCP_SCHOOL_ID
			]);
			expect(rows).toEqual([{ notes: E2E_MCP_SCHOOL_NOTES }]);
		} finally {
			await client.end();
		}
	});

	test('merges duplicates only once confirmed', async ({ request }) => {
		const args = {
			conferenceId: E2E_MCP_CONFERENCE_ID,
			targetId: E2E_MCP_SCHOOL_ID,
			sourceIds: [E2E_MCP_SCHOOL_DUPLICATE_ID]
		};
		const preview = await callTool({ request, token, name: 'mergeSchools', args });
		expect(preview.text).toContain('"preview":true');

		const merged = await callTool({
			request,
			token,
			name: 'mergeSchools',
			args: { ...args, confirm: true }
		});
		expect(merged.isError).toBe(false);
		expect(merged.text).not.toContain(E2E_MCP_SCHOOL_CONTACT_NAME);

		const { text } = await callTool({
			request,
			token,
			name: 'graphql_query',
			args: {
				conferenceId: E2E_MCP_CONFERENCE_ID,
				query: `{ school(id: "${E2E_MCP_SCHOOL_DUPLICATE_ID}") { name } }`
			}
		});
		expect(text).not.toContain('goethe gymnasium bonn');
	});
});
