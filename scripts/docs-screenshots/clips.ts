/**
 * Records munify.cloud's clips of DELEGATOR (`MARKETING_CLIPS` in `marketing.ts`): each clip's
 * page, signed in as its persona, in every locale and theme, while its actions run; ffmpeg
 * turns the part after the page load into MP4, WebM and a poster.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { chromium, type Browser, type LaunchOptions, type Page } from 'playwright';
import { encodeCommands, type Clip } from './marketing';
import type { Persona, StageIds } from './types';

type RecordOptions = {
	baseUrl: string;
	clips: Clip[];
	ids: StageIds;
	locales: string[];
	themes: readonly string[];
	outDir: string;
	launch: LaunchOptions;
	localizePath: (input: { path: string; locale: string }) => string;
	login: (input: { page: Page; baseUrl: string; role: Persona }) => Promise<void>;
	css: string;
};

const SETTLE_MS = 2000;

/** Records every clip in every locale and theme, answering what failed */
export async function recordClips(options: RecordOptions) {
	const failures: string[] = [];
	if (options.clips.length === 0) return failures;
	const browser = await chromium.launch(options.launch);
	try {
		for (const clip of options.clips) {
			for (const locale of options.locales) {
				for (const theme of options.themes) {
					try {
						await recordClip({ browser, clip, locale, theme, options });
						console.info(`recorded ${clip.name} (${locale}, ${theme})`);
					} catch (error) {
						failures.push(`clip ${clip.name} (${locale}, ${theme}): ${String(error)}`);
					}
				}
			}
		}
	} finally {
		await browser.close();
	}
	return failures;
}

async function recordClip({
	browser,
	clip,
	locale,
	theme,
	options
}: {
	browser: Browser;
	clip: Clip;
	locale: string;
	theme: string;
	options: RecordOptions;
}) {
	const { baseUrl } = options;
	const size = clip.shot.viewport ?? { width: 1600, height: 1000 };
	// Signed in first, in a context of its own, so the recording starts at the clip's page
	const signIn = await browser.newContext({ ignoreHTTPSErrors: true });
	await options.login({ page: await signIn.newPage(), baseUrl, role: clip.shot.role });
	const storageState = await signIn.storageState();
	await signIn.close();

	const videoDir = await mkdtemp(join(tmpdir(), 'delegator-clip-'));
	const context = await browser.newContext({
		storageState,
		ignoreHTTPSErrors: true,
		viewport: size,
		colorScheme: theme === 'dark' ? 'dark' : 'light',
		locale,
		recordVideo: { dir: videoDir, size }
	});
	const opened = Date.now();
	const page = await context.newPage();
	if (clip.shot.storage) {
		await context.addInitScript((entries) => {
			for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
		}, clip.shot.storage);
	}
	const path = options.localizePath({ path: clip.shot.path(options.ids), locale });
	await page.goto(`${baseUrl}${path}`, { waitUntil: 'load', timeout: 120_000 });
	await page.addStyleTag({ content: options.css });
	await page.waitForTimeout(SETTLE_MS);
	// Clips use only what a shot's preparation needs of one page (waiting for it to load)
	await clip.shot.prepare?.({
		page,
		ids: options.ids,
		t: (key) => key,
		openAs: () => Promise.reject(new Error('A clip records one page'))
	});
	const from = (Date.now() - opened) / 1000;
	await clip.record(page);
	await page.waitForTimeout(800);
	const video = page.video();
	await context.close();
	if (!video) throw new Error('not recorded');

	const base = join(options.outDir, locale, theme, clip.name);
	await mkdir(dirname(base), { recursive: true });
	for (const args of encodeCommands({ input: await video.path(), from, base })) {
		if (spawnSync('ffmpeg', args, { stdio: 'ignore' }).status !== 0) {
			throw new Error(`ffmpeg failed for ${base}`);
		}
	}
}
