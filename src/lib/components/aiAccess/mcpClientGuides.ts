import { m } from '#lib/paraglide/messages';

/**
 * How to connect DELEGATOR's MCP server in the common AI apps, for the personal AI access page
 * (`my-account/ai-access`). Each guide is a few steps; a step that needs a command or a
 * configuration carries it with the server's address filled in, ready to copy.
 */

export const MCP_CLIENT_GROUPS = ['chat', 'developer', 'other'] as const;
export type McpClientGroup = (typeof MCP_CLIENT_GROUPS)[number];

export type McpClientId =
	| 'claude'
	| 'chatgpt'
	| 'leChat'
	| 'claudeCode'
	| 'codex'
	| 'geminiCli'
	| 'vsCode'
	| 'cursor'
	| 'generic';

export interface McpGuideStep {
	text: string;
	/** A command or configuration to copy, the server's address filled in */
	snippet?: string;
}

export interface McpClientGuide {
	id: McpClientId;
	/** The product's own name, not translated */
	name: string;
	/** Phosphor icon name */
	icon: string;
	group: McpClientGroup;
	steps: McpGuideStep[];
	/** What else matters (plans, organisations) */
	note?: string;
	/** The vendor's own documentation */
	docsUrl?: string;
}

/** The server's name in commands and configurations */
const SERVER_NAME = 'delegator';

const json = (value: unknown) => JSON.stringify(value, null, 2);

export function mcpClientGuides(serverUrl: string): McpClientGuide[] {
	return [
		{
			id: 'claude',
			name: 'Claude',
			icon: 'sparkle',
			group: 'chat',
			steps: [
				{ text: m.aiGuideClaudeStep1() },
				{ text: m.aiGuideClaudeStep2() },
				{ text: m.aiGuideClaudeStep3() },
				{ text: m.aiGuideClaudeStep4() }
			],
			note: m.aiGuideClaudeNote(),
			docsUrl:
				'https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp'
		},
		{
			id: 'chatgpt',
			name: 'ChatGPT',
			icon: 'open-ai-logo',
			group: 'chat',
			steps: [
				{ text: m.aiGuideChatgptStep1() },
				{ text: m.aiGuideChatgptStep2() },
				{ text: m.aiGuideChatgptStep3() },
				{ text: m.aiGuideChatgptStep4() }
			],
			note: m.aiGuideChatgptNote(),
			docsUrl: 'https://platform.openai.com/docs/guides/developer-mode'
		},
		{
			id: 'leChat',
			name: 'Le Chat (Mistral)',
			icon: 'wind',
			group: 'chat',
			steps: [
				{ text: m.aiGuideLeChatStep1() },
				{ text: m.aiGuideLeChatStep2() },
				{ text: m.aiGuideLeChatStep3() },
				{ text: m.aiGuideLeChatStep4() }
			]
		},
		{
			id: 'claudeCode',
			name: 'Claude Code',
			icon: 'terminal-window',
			group: 'developer',
			steps: [
				{
					text: m.aiGuideClaudeCodeStep1(),
					snippet: `claude mcp add --transport http --scope user ${SERVER_NAME} ${serverUrl}`
				},
				{ text: m.aiGuideClaudeCodeStep2() }
			],
			docsUrl: 'https://code.claude.com/docs/en/mcp'
		},
		{
			id: 'codex',
			name: 'Codex',
			icon: 'code',
			group: 'developer',
			steps: [
				{ text: m.aiGuideCodexStep1(), snippet: `codex mcp add ${SERVER_NAME} --url ${serverUrl}` },
				{ text: m.aiGuideCodexStep2(), snippet: `codex mcp login ${SERVER_NAME}` }
			],
			note: m.aiGuideCodexNote(),
			docsUrl: 'https://developers.openai.com/codex/mcp'
		},
		{
			id: 'geminiCli',
			name: 'Gemini CLI',
			icon: 'star-four',
			group: 'developer',
			steps: [
				{
					text: m.aiGuideGeminiStep1(),
					snippet: `gemini mcp add --transport http --scope user ${SERVER_NAME} ${serverUrl}`
				},
				{ text: m.aiGuideGeminiStep2(), snippet: `/mcp auth ${SERVER_NAME}` }
			]
		},
		{
			id: 'vsCode',
			name: 'VS Code (GitHub Copilot)',
			icon: 'file-code',
			group: 'developer',
			steps: [
				{
					text: m.aiGuideVsCodeStep1(),
					snippet: json({ servers: { [SERVER_NAME]: { type: 'http', url: serverUrl } } })
				},
				{ text: m.aiGuideVsCodeStep2() },
				{ text: m.aiGuideVsCodeStep3() }
			],
			docsUrl: 'https://code.visualstudio.com/docs/copilot/customization/mcp-servers'
		},
		{
			id: 'cursor',
			name: 'Cursor',
			icon: 'cursor-text',
			group: 'developer',
			steps: [
				{
					text: m.aiGuideCursorStep1(),
					snippet: json({ mcpServers: { [SERVER_NAME]: { url: serverUrl } } })
				},
				{ text: m.aiGuideCursorStep2() }
			],
			docsUrl: 'https://cursor.com/docs/context/mcp'
		},
		{
			id: 'generic',
			name: m.aiGuideGenericName(),
			icon: 'plugs-connected',
			group: 'other',
			steps: [
				{ text: m.aiGuideGenericStep1() },
				{ text: m.aiGuideGenericStep2() },
				{
					text: m.aiGuideGenericStep3(),
					snippet: json({ mcpServers: { [SERVER_NAME]: { url: serverUrl } } })
				},
				{
					text: m.aiGuideGenericStep4(),
					snippet: json({
						mcpServers: {
							[SERVER_NAME]: { command: 'npx', args: ['-y', 'mcp-remote', serverUrl] }
						}
					})
				}
			],
			note: m.aiGuideGenericNote()
		}
	];
}

export function mcpClientGroupLabel(group: McpClientGroup) {
	switch (group) {
		case 'chat':
			return m.aiGuideGroupChat();
		case 'developer':
			return m.aiGuideGroupDeveloper();
		case 'other':
			return m.aiGuideGroupOther();
	}
}
