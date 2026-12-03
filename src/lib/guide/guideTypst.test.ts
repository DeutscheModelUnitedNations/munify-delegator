import { describe, expect, test } from 'vitest';
import { committeeTextToTypst, imageFileIdsOf } from './guideTypst';
import type { GuideDocument } from './document';

const doc: GuideDocument = {
	type: 'doc',
	content: [
		{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Zusammenfassung' }] },
		{
			type: 'paragraph',
			content: [
				{ type: 'text', text: '#1 [wichtig]', marks: [{ type: 'bold' }] },
				{ type: 'text', text: ' siehe ' },
				{ type: 'text', text: 'UN', marks: [{ type: 'link', attrs: { href: 'https://un.org' } }] },
				{ type: 'text', text: ' und ' },
				{ type: 'text', text: 'Schritt 5', marks: [{ type: 'link', attrs: { href: 'guide:p5' } }] }
			]
		},
		{ type: 'image', attrs: { src: 'file:img1', title: 'Karte' } },
		{ type: 'image', attrs: { src: 'file:missing' } },
		{
			type: 'callout',
			attrs: { icon: 'map-pin', color: 'warning' },
			content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Achtung' }] }]
		},
		{
			type: 'toggle',
			attrs: { summary: 'Mehr' },
			content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Inhalt' }] }]
		},
		{
			type: 'bulletList',
			content: [
				{
					type: 'listItem',
					content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }] }]
				}
			]
		},
		{ type: 'button', attrs: { href: 'https://dmun.de', label: 'Los' } },
		{ type: 'button', attrs: { href: 'guide:x', label: 'Intern' } },
		{ type: 'embed', attrs: { url: 'https://youtu.be/dQw4w9WgXcQ' } },
		{ type: 'horizontalRule' },
		{ type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'q' }] }] }
	]
};

describe('committeeTextToTypst', () => {
	const source = committeeTextToTypst({
		doc,
		images: new Map([['img1', 'image-0.png']]),
		header: {
			conference: 'MUN-SH 2027',
			committee: 'Sicherheitsrat (SR)',
			agendaItem: 'Klima',
			agendaItemLabel: 'Thema',
			logo: { path: 'logo.png', clearSpace: false },
			brand: 'munbw',
			lang: 'en'
		}
	});

	test('escapes text and renders marks and links', () => {
		expect(source).toContain('#strong[\\#1 \\[wichtig\\]]');
		expect(source).toContain('#link("https://un.org")[UN]');
		// a guide link reads as plain text
		expect(source).toContain(' und Schritt 5');
	});

	// #572: a mark followed by "(" or "." continued the call and failed to compile
	test('ends marks and line breaks so the text after them cannot continue the call', () => {
		const ended = committeeTextToTypst({
			doc: {
				type: 'doc',
				content: [
					{
						type: 'paragraph',
						content: [
							{ type: 'text', text: 'Artikel 113 ', marks: [{ type: 'bold' }] },
							{ type: 'text', text: '(Quelle 6) ' },
							{ type: 'text', text: 'x', marks: [{ type: 'code' }] },
							{ type: 'text', text: '.y' },
							{ type: 'hardBreak' },
							{ type: 'text', text: '(z)' }
						]
					}
				]
			},
			images: new Map(),
			header: {
				conference: 'MUN-SH 2027',
				committee: 'SR',
				agendaItem: 'Klima',
				agendaItemLabel: 'Thema',
				brand: 'munbw',
				lang: 'de'
			}
		});
		expect(ended).toContain('#strong[Artikel 113 ];(Quelle 6) #raw("x");.y#linebreak();(z)');
	});

	test('renders the guide blocks', () => {
		expect(source).toContain('#heading(level: 1)[Zusammenfassung]');
		expect(source).toContain('#figure(image("image-0.png", width: 80%), caption: [Karte])');
		expect(source).not.toContain('missing');
		// a warning callout sits between two DMUN-Blau stripes
		expect(source).toContain('#dmun-stripe(color: dmun-blue, length: 100%)\n#v(2pt)\nAchtung');
		expect(source).toContain('#strong[Mehr]');
		expect(source).toContain('#list([a])');
		expect(source).toContain('#link("https://dmun.de")[→ Los]');
		expect(source).not.toContain('Intern');
		expect(source).toContain('youtu.be');
		expect(source).toContain('#line(length: 100%');
		expect(source).toContain('#quote(block: true)[q]');
	});

	test('puts the logo and the title block first, in the brand and language', () => {
		expect(source).toContain('#let dmun-accent = rgb("#DC770A")');
		expect(source).toContain('lang: "en"');
		// an uploaded logo has no white version: it stays on white above the dark block
		expect(source.indexOf('#image("logo.png", height: 1.3cm)')).toBeLessThan(
			source.indexOf('fill: dmun-navy')
		);
		expect(source).toContain('#text(size: 50pt, weight: "extralight")[Klima]');
		expect(source).toContain('MUN\\-SH 2027 · Sicherheitsrat (SR) · Thema: Klima');
	});

	test('puts a white logo into the dark block', () => {
		const withMark = committeeTextToTypst({
			doc: { type: 'doc', content: [] },
			images: new Map(),
			header: {
				conference: 'C',
				committee: 'K',
				agendaItem: 'T',
				agendaItemLabel: 'Thema',
				brand: 'mun-sh',
				lang: 'de',
				logo: { path: 'mun-sh-lang.svg', darkPath: 'mun-sh-lang-darkmode.svg', clearSpace: true }
			}
		});
		expect(withMark).not.toContain('image("mun-sh-lang.svg"');
		expect(withMark.indexOf('fill: dmun-navy')).toBeLessThan(
			withMark.indexOf('#image("mun-sh-lang-darkmode.svg", height: 2.1cm)')
		);
	});

	test('leaves the logo out without one and tints other callouts in the accent', () => {
		const plain = committeeTextToTypst({
			doc: {
				type: 'doc',
				content: [{ type: 'callout', attrs: { color: 'success' }, content: [] }]
			},
			images: new Map(),
			header: {
				conference: 'C',
				committee: 'K',
				agendaItem: 'T',
				agendaItemLabel: 'Thema',
				brand: 'dmun',
				lang: 'de'
			}
		});
		expect(plain).not.toContain('#image(');
		expect(plain).toContain('#dmun-stripe(color: dmun-accent, length: 100%)');
	});
});

test('imageFileIdsOf lists the images once each, in order', () => {
	expect(imageFileIdsOf(doc)).toEqual(['img1', 'missing']);
});
