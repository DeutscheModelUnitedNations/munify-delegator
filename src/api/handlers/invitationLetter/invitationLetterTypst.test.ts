import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PDFDocument } from 'pdf-lib';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { compileTypst, copyBrandLogo } from '#api/services/typst';
import { NAMES_IN_EVERY_SCRIPT } from '#lib/api/namesInEveryScript';
import { overwriteGetLocale } from '#lib/paraglide/runtime';
import { letterText, type LetterFacts } from './invitationLetterText';
import { invitationLetterTypst } from './invitationLetterTypst';
import { letterFixture } from './letterFixture';
import { letterQrSvg } from './letterQr';

let dir: string;
beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'invitation-letter-test-'));
});
afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
	overwriteGetLocale(() => 'de');
});

/** Names from every script, and one that is Typst markup. */
const people = [
	...Object.values(NAMES_IN_EVERY_SCRIPT),
	'#set page(paper: "a5") = *bold* $x$ // [link]'
].map((name, index) => ({
	userId: `person-${index}`,
	givenName: name,
	familyName: 'Test',
	birthday: new Date(Date.UTC(2009, 0, 1 + index)),
	role: null
}));

async function compile(
	locale: 'de' | 'en',
	named: LetterFacts['people'] = [...letterFixture().people, ...people]
) {
	overwriteGetLocale(() => locale);
	const logo = await copyBrandLogo({ brand: 'munbw', dir });
	const qr = letterQrSvg(`HTTPS://DELEGATOR.EXAMPLE/ID/${'0123456789ABCDEFGH'.repeat(40)}`);
	await writeFile(join(dir, 'qr.svg'), qr.svg);
	const source = invitationLetterTypst({
		letter: letterText(letterFixture({ people: named })),
		branding: { brand: 'munbw', lang: locale, logo },
		qr: {
			path: 'qr.svg',
			sideMm: qr.sideMm,
			quietMm: qr.quietMm,
			link: 'https://delegator.example/validateInvitationLetter/0123'
		}
	});
	return { source, pdf: await compileTypst({ dir, source }) };
}

describe('invitationLetterTypst', () => {
	test.each(['de', 'en'] as const)(
		'compiles in %s with the logo, the code and the corporate font',
		async (locale) => {
			const { pdf } = await compile(locale);
			expect(pdf.toString('latin1')).toContain('Outfit');
			// the caption under the code opens the check
			expect(pdf.toString('latin1')).toMatch(
				/\/URI\s*\(https:\/\/delegator\.example\/validateInvitationLetter\/0123\)/
			);
			const document = await PDFDocument.load(new Uint8Array(pdf));
			// A4, and the markup in a name did not turn into a page setting
			const [first] = document.getPages();
			expect(Math.round(first.getWidth())).toBe(595);
			expect(document.getPageCount()).toBeGreaterThanOrEqual(1);
		},
		60_000
	);

	test('compiles with two columns while nobody has a role', async () => {
		const { source, pdf } = await compile('de', people.slice(0, 3));
		expect(source).not.toContain('[*Rolle*]');
		expect(source).toContain('columns: (1fr, 1.5fr)');
		expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
	}, 60_000);

	test('escapes what people typed', async () => {
		overwriteGetLocale(() => 'de');
		const source = invitationLetterTypst({
			letter: letterText(letterFixture({ people })),
			branding: { brand: 'dmun', lang: 'de' },
			qr: {
				path: 'qr.svg',
				sideMm: 30,
				quietMm: 1.5,
				link: 'https://delegator.example/validateInvitationLetter/0123'
			}
		});
		expect(source).toContain(
			'#link("https://delegator.example/validateInvitationLetter/0123")[Die Echtheit'
		);
		expect(source).toContain('\\#set page');
		expect(source).not.toContain('[#set page(paper: "a5")');
	});
});

describe('letterQrSvg', () => {
	test('keeps every module large enough to read off paper', () => {
		const short = letterQrSvg('HTTPS://X/ID/0123');
		expect(short.sideMm).toBe(40);
		expect(short.svg).toMatch(/^<svg [^>]*viewBox="0 0 \d+ \d+"/);
		const usual = letterQrSvg(`HTTPS://X/ID/${'A'.repeat(800)}`);
		expect(usual.sideMm).toBeGreaterThan(50);
		// the largest code keeps readable modules even past the cap
		const long = letterQrSvg(`HTTPS://X/ID/${'A'.repeat(3300)}`);
		expect(long.sideMm).toBeGreaterThanOrEqual(85);
	});
});
