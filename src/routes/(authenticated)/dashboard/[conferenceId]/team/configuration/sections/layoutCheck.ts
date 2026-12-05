import { POINTS_PER_MM, type LayoutDocument } from '#lib/helpers/documentLayout';
import {
	breaksReading,
	layoutExtents,
	layoutOverlaps,
	type Extent
} from '#lib/helpers/layoutExtents';
import type { Picture } from '#lib/paperScan/picture';
import { inkIn } from '#lib/paperScan/readPaper';

type Layout = Parameters<typeof layoutExtents>[0]['layout'];

type RenderedPage = { width: number; height: number; perMm: number; picture: Picture };

/**
 * What would make the printed certificate hard or impossible to read: two parts over each other
 * (`overlap`), or a part over the template's own print (`onPrint`). `breaks`: a machine could not
 * read it any more (the code is in it); otherwise it only reads badly to a person.
 */
export type LayoutProblem = {
	kind: 'overlap' | 'onPrint';
	ids: string[];
	breaks: boolean;
};

/** Ink darker than the paper on more than this share of a part's area: the template prints there. */
const PRINT_UNDER = 0.004;
/** … counting what is this much darker than the paper: print, not the edge of a letter beside it. */
const PRINT_DARKNESS = 0.35;

/** Whether the template's page `rendered` prints under `extent` (a code, or its caption). */
function printsUnder({ extent, rendered }: { extent: Extent; rendered: RenderedPage }) {
	const toMm = { x: rendered.width / POINTS_PER_MM, y: rendered.height / POINTS_PER_MM };
	return extent.rects.some(
		(rect) =>
			inkIn({
				picture: rendered.picture,
				toPicture: ({ x, y }) => ({ x: x * rendered.perMm, y: y * rendered.perMm }),
				box: {
					x: rect.x * toMm.x,
					y: rect.y * toMm.y,
					width: rect.width * toMm.x,
					height: rect.height * toMm.y
				},
				faintest: PRINT_DARKNESS
			}).ink > PRINT_UNDER
	);
}

/**
 * The problems of `layout` as the layout editor shows them beside the page: overlaps between its
 * parts, and parts over the template's print on `pictures` (none until those are there). Texts
 * and codes are measured with `lines`, the sample the editor shows.
 */
export function checkLayout({
	document,
	layout,
	pictures,
	lines
}: {
	document: LayoutDocument;
	layout: Layout;
	pictures: readonly RenderedPage[];
	lines: (id: string) => readonly string[];
}): LayoutProblem[] {
	const page = pictures.at(0) ?? { width: 595.28, height: 841.89 };
	const extents = layoutExtents({ document, layout, page, lines });
	const problems: LayoutProblem[] = layoutOverlaps(extents).map((pair) => ({
		kind: 'overlap',
		ids: [pair.a.id, pair.b.id],
		breaks: breaksReading(pair)
	}));
	const rendered = pictures.at(0);
	for (const extent of extents) {
		if (rendered && printsUnder({ extent, rendered })) {
			problems.push({ kind: 'onPrint', ids: [extent.id], breaks: extent.shape === 'square' });
		}
	}
	return problems;
}
