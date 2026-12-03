import { describe, expect, test } from 'vitest';
import { paperToTypst, type PaperTypstBranding, type PaperTypstMeta } from './paperTypst';

const meta: PaperTypstMeta = {
	paperType: 'Positionspapier',
	committeeLabel: 'Gremium',
	topicLabel: 'Thema',
	disclaimer: 'Kein offizielles Dokument'
};

const branding: PaperTypstBranding = { conferenceName: 'MUN-SH 2026', brand: 'mun-sh', lang: 'de' };

/** The body of the document: everything after the head of the first page. */
function body(content: Parameters<typeof paperToTypst>[0]['content']) {
	return paperToTypst({ content, meta, branding }).split('#v(10pt)\n\n')[1].trimEnd();
}

const text = (value: string, marks?: { type: string; attrs?: Record<string, unknown> }[]) => ({
	type: 'text',
	text: value,
	marks
});

const paragraph = (...content: object[]) => ({ type: 'paragraph', content });

describe('paperToTypst', () => {
	test('renders the conference, paper type and disclaimer in the brand', () => {
		const source = paperToTypst({ content: null, meta, branding });
		expect(source).toContain('#let dmun-accent = rgb("#C81111")');
		expect(source).toContain('lang: "de"');
		expect(source).toContain('#strong[MUN\\-SH 2026]');
		expect(source).toContain('#text(size: 50pt, weight: "extralight")[Positionspapier]');
		expect(source).toContain('[Kein offizielles Dokument]');
		expect(source).toContain('counter(page).display("1 / 1", both: true)');
		expect(body(undefined)).toBe('');
	});

	test('shows the logo only when there is one', () => {
		expect(paperToTypst({ content: null, meta, branding })).not.toContain('image(');
		expect(
			paperToTypst({
				content: null,
				meta,
				branding: {
					...branding,
					logo: { path: 'mun-sh-lang.svg', darkPath: 'mun-sh-lang-darkmode.svg', clearSpace: true }
				}
			})
		).toContain('image("mun-sh-lang.svg", height: 2.1cm)');
	});

	test('lists only the facts and header parts that are given', () => {
		const withoutDetails = paperToTypst({ content: null, meta, branding });
		expect(withoutDetails).not.toContain('inset: (x: 14pt, y: 11pt)');
		expect(withoutDetails).not.toContain('Gremium');

		const source = paperToTypst({
			content: null,
			meta: {
				...meta,
				entityName: 'Deutschland',
				committeeLine: 'General Assembly (GA)',
				topic: 'Klima',
				documentNumber: 'PP-2026-ABCDEF'
			},
			branding
		});
		expect(source).toContain('#text(size: 15pt, weight: "bold")[Deutschland]]');
		expect(source).toContain('[Gremium] #linebreak() #text(size: 9.5pt)[General Assembly (GA)]');
		expect(source).toContain('[Thema] #linebreak() #text(size: 9.5pt)[Klima]');
		expect(source).toContain('PP\\-2026\\-ABCDEF');
		// the running header from the second page on
		expect(source).toContain('[#strong[Deutschland] · Positionspapier · General Assembly (GA)]');
	});

	test('escapes markup characters in text and metadata', () => {
		expect(body({ type: 'doc', content: [paragraph(text('a#b*c_[d]\\e'))] })).toBe(
			'a\\#b\\*c\\_\\[d\\]\\\\e'
		);
		expect(body({ content: [paragraph(text('- = + // x'))] })).toBe('\\- \\= \\+ \\/\\/ x');
		expect(
			paperToTypst({
				content: null,
				meta,
				branding: { ...branding, conferenceName: '$100 @ <home>' }
			})
		).toContain('[\\$100 \\@ \\<home\\>]');
	});

	// #572: `#strong[Artikel 113 ](Quelle 6)` read the brackets as more arguments and failed to compile
	test('ends marks and line breaks so the text after them cannot continue the call', () => {
		const content = [
			paragraph(
				text('Artikel 113 ', [{ type: 'bold' }]),
				text('(Quelle 6) '),
				text('a', [{ type: 'italic' }, { type: 'bold' }]),
				text('.b'),
				{ type: 'hardBreak' },
				text('(c)')
			)
		];
		expect(body({ content })).toBe(
			'#strong[Artikel 113 ];(Quelle 6) #strong[#emph[a]];.b#linebreak();(c)'
		);
	});

	test('wraps text in every supported mark, in order', () => {
		const marked = text('x', [
			{ type: 'bold' },
			{ type: 'italic' },
			{ type: 'underline' },
			{ type: 'superscript' },
			{ type: 'subscript' },
			{ type: 'unknown' }
		]);
		expect(body({ content: [paragraph(marked)] })).toBe(
			'#sub[#super[#underline[#emph[#strong[x]]]]];'
		);
	});

	test('renders links with an escaped href, and an empty one when it is missing', () => {
		const linked = text('here', [{ type: 'link', attrs: { href: 'https://x.org/"q"' } }]);
		const unlinked = text('there', [{ type: 'link', attrs: { href: 42 } }]);
		expect(body({ content: [paragraph(linked, unlinked)] })).toBe(
			'#link("https://x.org/\\"q\\"")[here];#link("")[there];'
		);
	});

	test('renders hard breaks, untyped text and unexpected inline nodes', () => {
		const content = [
			paragraph(
				text('a'),
				{ type: 'hardBreak' },
				{ text: 'b' },
				{ type: 'mention', content: [text('c')] },
				{ type: 'text' }
			)
		];
		expect(body({ content })).toBe('a#linebreak();bc');
	});

	test('renders an empty paragraph as nothing, and drops it between blocks', () => {
		expect(
			body({ content: [paragraph(text('a')), { type: 'paragraph' }, paragraph(text('b'))] })
		).toBe('a\n\nb');
	});

	test('renders the editor headings (H2, H3) as the first two heading levels', () => {
		expect(
			body({
				content: [
					{ type: 'heading', attrs: { level: 3 }, content: [text('Drei')] },
					{ type: 'heading', content: [text('Zwei')] }
				]
			})
		).toBe('#heading(level: 2)[Drei]\n\n#heading(level: 1)[Zwei]');
	});

	test('renders bullet and ordered lists, with multi-paragraph and empty items', () => {
		const items = [
			{ type: 'listItem', content: [paragraph(text('a')), paragraph(text('b'))] },
			{ type: 'listItem' },
			{ type: 'listItem', content: [{ type: 'paragraph' }] }
		];
		expect(body({ content: [{ type: 'bulletList', content: items }] })).toBe(
			'#list([a\nb], [], [])'
		);
		expect(body({ content: [{ type: 'orderedList', content: items.slice(0, 1) }] })).toBe(
			'#enum([a\nb])'
		);
		expect(body({ content: [{ type: 'bulletList' }, { type: 'orderedList' }] })).toBe(
			'#list()\n\n#enum()'
		);
	});

	test('renders block quotes and stray list items', () => {
		expect(
			body({
				content: [
					{ type: 'blockquote', content: [paragraph(text('a')), paragraph(text('b'))] },
					{ type: 'blockquote' },
					{ type: 'listItem', content: [paragraph(text('c'))] }
				]
			})
		).toBe('#quote(block: true)[a\n\nb]\n\n#quote(block: true)[]\n\nc');
	});

	test('renders the children of unknown containers as blocks', () => {
		expect(
			body({
				content: [
					{
						type: 'section',
						content: [paragraph(text('a')), { type: 'paragraph' }, paragraph(text('b'))]
					},
					{ type: 'section' }
				]
			})
		).toBe('a\n\nb');
	});
});
