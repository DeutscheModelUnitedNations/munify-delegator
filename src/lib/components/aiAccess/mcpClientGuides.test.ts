import { describe, expect, it } from 'vitest';
import { MCP_CLIENT_GROUPS, mcpClientGroupLabel, mcpClientGuides } from './mcpClientGuides';

const serverUrl = 'https://delegator.example.org/mcp';

describe('mcpClientGuides', () => {
	const guides = mcpClientGuides(serverUrl);

	it('offers the common apps and a generic guide, each id once', () => {
		const ids = guides.map((guide) => guide.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(ids).toEqual(expect.arrayContaining(['claude', 'chatgpt', 'claudeCode', 'generic']));
	});

	it('gives every guide steps with text, and every group a guide and a label', () => {
		for (const guide of guides) {
			expect(guide.steps.length).toBeGreaterThan(0);
			for (const step of guide.steps) expect(step.text.trim()).not.toBe('');
		}
		for (const group of MCP_CLIENT_GROUPS) {
			expect(guides.some((guide) => guide.group === group)).toBe(true);
			expect(mcpClientGroupLabel(group)).not.toBe('');
		}
	});

	it('fills the server address into every command or configuration naming one', () => {
		const snippets = guides.flatMap((guide) => guide.steps.flatMap((step) => step.snippet ?? []));
		expect(snippets.length).toBeGreaterThan(0);
		for (const snippet of snippets.filter((text) => text.includes('://'))) {
			expect(snippet).toContain(serverUrl);
		}
	});

	it('writes JSON configurations that parse and point at the server', () => {
		const configurations = guides.flatMap((guide) =>
			guide.steps.flatMap((step) => (step.snippet?.startsWith('{') ? [step.snippet] : []))
		);
		expect(configurations.length).toBeGreaterThanOrEqual(3);
		for (const configuration of configurations) {
			expect(JSON.stringify(JSON.parse(configuration))).toContain(serverUrl);
		}
	});

	it('links only https documentation', () => {
		for (const guide of guides) {
			if (guide.docsUrl) expect(guide.docsUrl).toMatch(/^https:\/\//);
		}
	});
});
