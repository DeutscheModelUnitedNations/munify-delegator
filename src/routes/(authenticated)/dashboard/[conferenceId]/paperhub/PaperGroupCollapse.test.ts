// @vitest-environment node
// Rendered on the server, as SSR renders the paper hub: the browser hydrates that markup.
import { describe, expect, test } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import PaperGroupCollapse from './PaperGroupCollapse.svelte';

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

/** The server's markup of a group whose header has a control of its own before the title */
const html = () =>
	render(PaperGroupCollapse, {
		props: {
			expanded: false,
			onToggle: () => {},
			level: 'agendaItem',
			leading: snippet('<button type="button">help</button>'),
			header: snippet('<h4>Topic</h4>'),
			children: snippet('<p>papers</p>')
		}
	}).body.replace(/<!--.*?-->/g, '');

describe('PaperGroupCollapse on the server', () => {
	// A button inside the toggle button is split off by the browser's parser, so hydration fails
	// and the committee list is drawn twice
	test('renders a leading control outside the toggle button', () => {
		const toggle = /<button[^>]*aria-expanded[^>]*>([\s\S]*?)<\/button>/.exec(html());
		expect(toggle?.[1]).toContain('Topic');
		expect(toggle?.[1]).not.toContain('<button');
		expect(html()).toContain('<button type="button">help</button>');
	});
});
