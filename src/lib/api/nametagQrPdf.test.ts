// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { expect, test, vi } from 'vitest';
import { pdfText } from '#lib/paperScan/scanSimulation';
import { buildNametagQrPdf } from './nametagQrPdf';

vi.mock('./fallbackFonts', async () => ({
	fetchFallbackFont: (await import('./fallbackFontsOnDisk')).readFallbackFont
}));

const font = (weight: 'Regular' | 'Bold') =>
	readFile(`typst-assets/fonts/Outfit-${weight}.ttf`).then((buffer) =>
		buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
	);

test(
	'the entrance sheet prints the prompt and title in any script',
	{ timeout: 60_000 },
	async () => {
		const bytes = await buildNametagQrPdf({
			url: 'https://delegator.example/registration',
			prompt: 'Zeskanuj i miej pod ręką!',
			conferenceTitle: 'MUN Łódź 2027 – Анна',
			logo: null,
			emblem: null,
			corporate: false,
			fonts: { regular: await font('Regular'), bold: await font('Bold') }
		});
		const text = (await pdfText({ bytes })).texts.map(({ text }) => text).join(' ');
		expect(text).toContain('ręką!');
		expect(text.replaceAll(' ', '')).toContain('MUNŁódź2027–Анна');
	}
);
