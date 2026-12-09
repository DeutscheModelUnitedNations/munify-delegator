import { elementsByShape, elementsOf, POINTS_PER_MM, type LayoutDocument } from './documentLayout';

/**
 * Where each generated part of a document lands on the page, to tell parts that would print over
 * each other (`layoutOverlaps`) or over the template's own print (the layout editor's check). A
 * text's extent follows from its lines: the generator writes them in Space Mono, a monospaced
 * font, so a line is as wide as its characters; the code's caption counts with the code.
 */

/** A rectangle on the page, as fractions of its width and height. */
export type PageRect = { x: number; y: number; width: number; height: number };

export type Extent = {
	id: string;
	/** Where it prints: one area, or a code and its caption. */
	rects: PageRect[];
	shape: 'text' | 'box' | 'square';
};

/**
 * Whether an overlap of `a` and `b` makes the paper unreadable to a machine: a code is in it.
 * Texts and the check-in list over each other only look bad.
 */
export const breaksReading = ({ a, b }: { a: Extent; b: Extent }) =>
	[a, b].some(({ shape }) => shape === 'square');

/** Space Mono's advance, in ems: every character is this wide. */
const MONO_ADVANCE = 0.6;
/** How far a line reaches above its baseline and below it, in ems. */
const ASCENT = 0.8;
const DESCENT = 0.25;
/** The generator's line height, in ems. */
const LINE_HEIGHT = 1.36;
/** The certificate's caption above its code: its size and its gap to the code, in points. */
const CAPTION_ABOVE = { size: 8, gap: 4 };
/** The quiet zone a code needs around it to be found, in millimetres. */
const QUIET_ZONE_MM = 1;

type Page = { width: number; height: number };

/** A rectangle in points (from the top left) as fractions of the page. */
const ofPage = ({ x, y, width, height }: PageRect, page: Page): PageRect => ({
	x: x / page.width,
	y: y / page.height,
	width: width / page.width,
	height: height / page.height
});

const longest = (lines: readonly string[]) => Math.max(0, ...lines.map((line) => line.length));

/** Lines of text whose first baseline starts (or, centred, is centred) at `x`/`baseline`. */
function textRect({
	x,
	baseline,
	size,
	lines,
	advance,
	align
}: {
	x: number;
	baseline: number;
	size: number;
	lines: readonly string[];
	advance: number;
	align: 'left' | 'center';
}): PageRect {
	const width = longest(lines) * advance * size;
	const top = baseline - ASCENT * size;
	return {
		x: align === 'center' ? x - width / 2 : x,
		y: top,
		width,
		height: (Math.max(1, lines.length) - 1) * LINE_HEIGHT * size + (ASCENT + DESCENT) * size
	};
}

/** The certificate's caption, one line centred above its code. */
function captionRect({
	square,
	lines
}: {
	square: { left: number; top: number; side: number };
	lines: readonly string[];
}): PageRect | null {
	if (lines.length === 0) return null;
	return textRect({
		x: square.left + square.side / 2,
		baseline: square.top - CAPTION_ABOVE.gap,
		size: CAPTION_ABOVE.size,
		lines: lines.slice(0, 1),
		advance: MONO_ADVANCE,
		align: 'center'
	});
}

/**
 * The extent of every part of `document` placed as `layout` on a page of `page` (points), with the
 * lines `lines(id)` gives for a text (a sample) and a code's caption.
 */
export function layoutExtents({
	document,
	layout,
	page,
	lines
}: {
	document: LayoutDocument;
	layout: Parameters<typeof elementsByShape>[0]['layout'];
	page: Page;
	lines: (id: string) => readonly string[];
}): Extent[] {
	const { texts, boxes, squares } = elementsByShape({
		elements: elementsOf(document),
		layout
	});
	const extents: Extent[] = [];
	for (const { id, align, placement } of texts) {
		const rect = textRect({
			x: placement.x * page.width,
			baseline: placement.y * page.height,
			size: placement.size,
			lines: lines(id),
			advance: MONO_ADVANCE,
			align
		});
		extents.push({ id, rects: [ofPage(rect, page)], shape: 'text' });
	}
	for (const { id, placement, list } of boxes) {
		// a list with nothing to list (a certificate without check-in sessions) prints nothing
		if (list && lines(id).length === 0) continue;
		extents.push({ id, rects: [placement], shape: 'box' });
	}
	for (const { id, placement } of squares) {
		const square = {
			left: placement.x * page.width,
			top: placement.y * page.height,
			side: placement.size * page.width
		};
		const quiet = QUIET_ZONE_MM * POINTS_PER_MM;
		const code = {
			x: square.left - quiet,
			y: square.top - quiet,
			width: square.side + 2 * quiet,
			height: square.side + 2 * quiet
		};
		const text = captionRect({ square, lines: lines(id) });
		const rects = [code, ...(text ? [text] : [])].map((rect) => ofPage(rect, page));
		extents.push({ id, rects, shape: 'square' });
	}
	return extents;
}

const intersect = (a: PageRect, b: PageRect) =>
	a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The pairs of parts that would print over each other, each pair once. */
export function layoutOverlaps(extents: readonly Extent[]) {
	const pairs: { a: Extent; b: Extent }[] = [];
	extents.forEach((a, index) => {
		for (const b of extents.slice(index + 1)) {
			const meet = a.rects.some((one) => b.rects.some((other) => intersect(one, other)));
			if (meet) pairs.push({ a, b });
		}
	});
	return pairs;
}
