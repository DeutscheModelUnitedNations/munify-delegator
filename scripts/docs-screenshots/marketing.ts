/**
 * Shots for munify.cloud: manual shots captured again at 1600 px, under the name the site files
 * them by (src/lib/assets/screenshots/delegator/<locale>/<theme>/<name>.jpg in munify-website).
 * `bun run docs:screenshots marketing/` writes them to the gitignored `marketing-screenshots/`,
 * then records the video (`marketingVideo.ts`) into `marketing-video/<locale>/`; the Website
 * screenshots workflow does on every release and opens a PR there.
 */
import { SHOTS } from './shots';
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

const VIDEO = `${PREFIX}video`;

/** Whether a run records the video: for all of munify.cloud's media, or `marketing/video` alone */
export function wantsVideo(filter?: string) {
	return filter === PREFIX || filter === VIDEO;
}

/** Whether a run records the video and nothing else, so it captures no screenshot */
export const onlyVideo = (filter?: string) => filter === VIDEO;

/** The items `names` picks (all without names), in their order; an unknown name is an error */
export function selectByName<T extends { name: string }>({
	items,
	names
}: {
	items: T[];
	names?: string[];
}) {
	if (!names) return items;
	const unknown = names.filter((name) => !items.some((item) => item.name === name));
	if (unknown.length) throw new Error(`Unknown names: ${unknown.join(', ')}`);
	return items.filter((item) => names.includes(item.name));
}
