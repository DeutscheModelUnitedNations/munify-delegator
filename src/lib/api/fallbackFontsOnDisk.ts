import { readFile } from 'node:fs/promises';
import type { FallbackFont } from './fallbackFonts';

/**
 * `fallbackFonts` for tests in Node, where there is no server to fetch from: the same files, read
 * from `typst-assets/fonts/`. Use as
 * `vi.mock('#lib/api/fallbackFonts', async () => ({ fetchFallbackFont: (await import('#lib/api/fallbackFontsOnDisk')).readFallbackFont }))`.
 */

const FILES: Record<FallbackFont, string> = {
	kurrentRegular: 'GoNotoKurrent-Regular.ttf',
	kurrentBold: 'GoNotoKurrent-Bold.ttf',
	cjkExtra: 'GoNotoCJKExtra.ttf'
};

/** Every font read, in order, to tell which a document needed. */
export const fetchedFallbackFonts: FallbackFont[] = [];

export async function readFallbackFont(font: FallbackFont): Promise<ArrayBuffer> {
	fetchedFallbackFonts.push(font);
	const file = await readFile(`typst-assets/fonts/${FILES[font]}`);
	return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
}

/** The file a fallback font is read from, relative to the checkout. */
export const fallbackFontFile = (font: FallbackFont) => `typst-assets/fonts/${FILES[font]}`;
