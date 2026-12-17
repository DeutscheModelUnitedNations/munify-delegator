import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCREENSHOT_THEMES } from '@deutschemodelunitednations/docs-kit';
import { captureShots } from '@deutschemodelunitednations/docs-kit/capture';
import { chromium, type Page } from 'playwright';
import { seedConferenceId } from '../../src/api/db/seed-dev/plans';
import { captureSet, onlyVideo, wantsVideo } from './marketing';
import { recordVideos } from './marketingVideo';
import type { MessageKey, Persona, StageIds } from './types';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
// DOCS_LOCALES / DOCS_THEMES (comma separated) narrow a run while working on a shot
const LOCALES = process.env.DOCS_LOCALES?.split(',') ?? ['de', 'en'];
// Shots for munify.cloud, gitignored: the Website screenshots workflow copies them over
const MARKETING_DIR = join(ROOT, 'marketing-screenshots');
const MANUAL_DIR = join(ROOT, 'static/docs-assets/screenshots');
const THEMES = process.env.DOCS_THEMES?.split(',') ?? SCREENSHOT_THEMES;

/** The seed is loaded once by `run.ts`, and its conference ids are fixed */
const ids: StageIds = { conferenceId: seedConferenceId };

/**
 * Captures every shot in every locale and theme. `filter` limits the run to ids starting with
 * it, e.g. `team/`; `marketing/` captures munify.cloud's shots and records its video instead
 * (`marketing.ts`, `marketingVideo.ts`).
 */
const LAUNCH = {
	// DOCS_CHROMIUM: a Chromium installed elsewhere, when Playwright's own download is missing
	executablePath: process.env.DOCS_CHROMIUM,
	// The dev server's certificate is self-signed (HTTPS for HTTP/2, see `run.ts`)
	args: ['--ignore-certificate-errors']
};
// The locale is the URL's: German without a prefix, English below `/en`
const localizePath = ({ path, locale }: { path: string; locale: string }) =>
	locale === 'de' ? path : `/${locale}${path}`;
// The dev server's tools button and value inspector are not part of the app
const CSS = '.fab, .inspect-panel { display: none !important; }';

async function login({ page, baseUrl, role }: { page: Page; baseUrl: string; role: Persona }) {
	await page.goto(`${baseUrl}/login?next=/dashboard`);
	// A dev server compiles the dashboard on its first visit, which can take a while
	await page.locator(`button[name="sub"][value="${role}"]`).click({ noWaitAfter: true });
	await page.waitForURL((url) => url.href.startsWith(`${baseUrl}/dashboard`), {
		timeout: 120_000
	});
}

// fallow-ignore-next-line complexity -- drives a running app in a browser; only a recording run (docs:screenshots marketing/) exercises it
export async function capture({ baseUrl, filter: given }: { baseUrl: string; filter?: string }) {
	const { marketing, shots, filter } = captureSet(given);
	const roles = [...new Set(shots.map((shot) => shot.role))];
	// `marketing/video` captures no shot: its personas sign in for the video alone
	const failures = onlyVideo(given)
		? []
		: await captureShots<StageIds, Persona, MessageKey>({
				baseUrl,
				shots,
				roles,
				filter,
				locales: LOCALES,
				themes: THEMES,
				outDir: marketing ? MARKETING_DIR : MANUAL_DIR,
				messagesDir: join(ROOT, 'messages'),
				stage: async () => ids,
				launch: LAUNCH,
				localeCookie: false,
				localizePath,
				// Dark mode follows the system colour scheme, which the capture emulates
				themeStorage: () => ({}),
				css: CSS,
				login
			});
	if (!wantsVideo(given)) return failures;
	const browser = await chromium.launch(LAUNCH);
	try {
		return [...failures, ...(await recordVideos({ browser, baseUrl, login }))];
	} finally {
		await browser.close();
	}
}
