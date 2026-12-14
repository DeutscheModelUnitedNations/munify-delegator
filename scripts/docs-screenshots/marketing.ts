/**
 * Shots for munify.cloud: manual shots captured again at 1600 px, under the name the site files
 * them by (src/lib/assets/screenshots/delegator/<locale>/<theme>/<name>.jpg in munify-website).
 * `bun run docs:screenshots marketing/` writes them to the gitignored `marketing-screenshots/`,
 * and records the clips (`MARKETING_CLIPS`) into `marketing-clips/<locale>/<theme>/<name>.*`;
 * the Website screenshots workflow does on every release and opens a PR there.
 */
import { SHOTS } from './shots';
import type { Page } from 'playwright';
import type { Shot } from './types';

const PREFIX = 'marketing/';
const VIEWPORT = { width: 1600, height: 1000 };

/** `shot` as the munify.cloud shot `name`, at 1600 px */
export function marketingShot({ shot, name }: { shot: Shot; name: string }): Shot {
	return { ...shot, id: name, viewport: VIEWPORT };
}

const manualShot = (id: string) => {
	const shot = SHOTS.find((s) => s.id === id);
	if (!shot) throw new Error(`No manual shot ${id}`);
	return shot;
};

const MARKETING_SHOTS: Shot[] = [
	marketingShot({ shot: manualShot('team/assignment-sighting'), name: 'assignment-sighting' }),
	marketingShot({
		shot: manualShot('participant/dashboard-preparation'),
		name: 'dashboard-preparation'
	}),
	marketingShot({ shot: manualShot('team/seat-planning'), name: 'seat-planning' })
];

/**
 * What a run captures: the manual's shots (ids starting with `filter`), or, for a filter
 * starting with `marketing/`, munify.cloud's (names starting with the rest)
 */
export function captureSet(filter?: string) {
	if (filter?.startsWith(PREFIX)) {
		return { marketing: true, shots: MARKETING_SHOTS, filter: filter.slice(PREFIX.length) };
	}
	return { marketing: false, shots: SHOTS, filter };
}

/** A recording for munify.cloud: a manual shot's page while `record` runs on it */
export type Clip = { name: string; shot: Shot; record: (page: Page) => Promise<void> };

const pause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** The clips munify.cloud shows of DELEGATOR (src/lib/assets/clips/delegator/ in munify-website) */
const MARKETING_CLIPS: Clip[] = [
	{
		// The team turns through the applications with the arrow keys; it rates none, since
		// shots never change the seed
		name: 'assignment-sighting',
		shot: marketingShot({ shot: manualShot('team/assignment-sighting'), name: 'sighting' }),
		record: async (page) => {
			for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) {
				await pause(page, 2200);
				await page.keyboard.press(key);
			}
			await pause(page, 2500);
		}
	}
];

/** The clips a run records: munify.cloud's, for a `marketing/` filter, by name */
export function clipsToRecord(filter?: string) {
	if (!filter?.startsWith(PREFIX)) return [];
	return MARKETING_CLIPS.filter((clip) => clip.name.startsWith(filter.slice(PREFIX.length)));
}

/**
 * The ffmpeg runs that turn a recording into the clip: from `from` seconds on (the page load
 * before is cut), H.264 MP4 and VP9 WebM without sound, and the first frame as poster
 */
export function encodeCommands({
	input,
	from,
	base
}: {
	input: string;
	from: number;
	base: string;
}): string[][] {
	const start = ['-y', '-ss', from.toFixed(2), '-i', input, '-an'];
	return [
		[
			...start,
			'-c:v',
			'libx264',
			'-pix_fmt',
			'yuv420p',
			'-crf',
			'28',
			'-preset',
			'slow',
			'-movflags',
			'+faststart',
			`${base}.mp4`
		],
		[...start, '-c:v', 'libvpx-vp9', '-crf', '38', '-b:v', '0', '-row-mt', '1', `${base}.webm`],
		[...start, '-frames:v', '1', '-q:v', '3', `${base}.jpg`]
	];
}
