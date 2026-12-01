import { m } from '#lib/paraglide/messages';
import type { ViewCorner } from '#lib/paperScan/camera/aim';
import type { PageCameraHint } from './pageCamera.svelte';

const CORNERS: Record<ViewCorner, () => string> = {
	topLeft: m.paperAimCornerTopLeft,
	topRight: m.paperAimCornerTopRight,
	bottomRight: m.paperAimCornerBottomRight,
	bottomLeft: m.paperAimCornerBottomLeft
};

const HINTS: Record<Exclude<PageCameraHint['kind'], 'covered'>, () => string> = {
	findPage: m.paperAimFindPage,
	dark: m.paperAimDark,
	nextPage: m.paperAimNextPage,
	closer: m.paperAimCloser,
	farther: m.paperAimFarther,
	holdStill: m.paperAimHoldStill,
	ready: m.paperAimTaking,
	reading: m.paperAimReading
};

/** What the person aiming the camera at a page is told. */
export function describeHint(hint: PageCameraHint): string {
	if (hint.kind !== 'covered') return HINTS[hint.kind]();
	return hint.where ? m.paperAimCoveredAt({ corner: CORNERS[hint.where]() }) : m.paperAimCovered();
}

/** Whether the page lies as it should: the frame shows it. */
export const pageInPlace = (hint: PageCameraHint) =>
	hint.kind === 'holdStill' || hint.kind === 'ready' || hint.kind === 'reading';

/** How long, in milliseconds, a new hint has to hold before it replaces the one shown. */
export const HINT_HOLD = 250;

/** Hints shown at once: a photo is being taken, or the person has to wait or slide in the next page. */
const AT_ONCE = new Set<PageCameraHint['kind']>(['ready', 'reading', 'nextPage']);

const sameHint = (a: PageCameraHint, b: PageCameraHint) =>
	a.kind === b.kind &&
	('where' in a ? a.where : undefined) === ('where' in b ? b.where : undefined);

/** The hint shown, and one that would replace it once it held since `since`. */
export interface HintHold {
	shown: PageCameraHint;
	coming?: { hint: PageCameraHint; since: number };
}

/**
 * The hint to show after the preview was looked at once more, at `at` (milliseconds): looked at many
 * times a second, a mark seen in one picture and not the next would make the words flicker.
 */
export function holdHint({
	hold,
	next,
	at
}: {
	hold: HintHold;
	next: PageCameraHint;
	at: number;
}): HintHold {
	if (sameHint(next, hold.shown)) return { shown: hold.shown };
	if (AT_ONCE.has(next.kind)) return { shown: next };
	if (!hold.coming || !sameHint(hold.coming.hint, next)) {
		return { shown: hold.shown, coming: { hint: next, since: at } };
	}
	return at - hold.coming.since >= HINT_HOLD ? { shown: next } : hold;
}
