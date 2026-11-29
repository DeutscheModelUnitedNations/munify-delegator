import type { PageAreas } from './areas';
import type { Point } from './markerGeometry';
import type { FoundMarker } from './markers';
import { brightnessAt, type Picture } from './picture';
import { pageInPicture } from './readPaper';

/**
 * The page cut out of a photo of it: the photo mapped onto the page as its marks say it lies, the
 * page's own size and upright, with nothing of what was around it. A phone photographs the desk too,
 * which is nobody's business, and a page seen at an angle reads better straightened. The marks give
 * the page as it was printed; a printer that fit it to the paper, or laid it a little off, leaves the
 * paper's edge some millimetres inside, so what is dark from the cut's edge in is the desk still
 * (`clearEdges`).
 */

/** As sharp as a page is cut out: 300 dpi, in pixels per millimetre. */
const CUT_PER_MM = 300 / 25.4;
/** The page is mapped in cells of this many pixels a side, straight within each: off by far less than a pixel. */
const CELL = 16;
/** What lies outside the photo: paper. */
const PAPER = 255;
/**
 * How far in from the cut's edge the desk is looked for, in millimetres: more than a page fit to the
 * paper leaves (some 3 mm), less than any printer prints from the paper's edge.
 */
const EDGE_MM = 6;
/** Darker than this share of the paper is not paper. */
const NOT_PAPER = 0.6;

/** A picture made here, whose pixels a canvas takes as they are. */
export type CutPicture = Picture & { data: Uint8ClampedArray<ArrayBuffer> };

/** The value of `channel` at (`x`, `y`) of `picture`, between its pixels; outside it, paper. */
function sampleAt({
	picture,
	x,
	y,
	channel
}: {
	picture: Picture;
	x: number;
	y: number;
	channel: number;
}) {
	const { width, height, data } = picture;
	if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return PAPER;
	const x0 = Math.floor(x);
	const y0 = Math.floor(y);
	const x1 = Math.min(width - 1, x0 + 1);
	const y1 = Math.min(height - 1, y0 + 1);
	const fx = x - x0;
	const fy = y - y0;
	const at = (px: number, py: number) => data[(py * width + px) * 4 + channel];
	const top = at(x0, y0) * (1 - fx) + at(x1, y0) * fx;
	const bottom = at(x0, y1) * (1 - fx) + at(x1, y1) * fx;
	return top * (1 - fy) + bottom * fy;
}

/**
 * The page whose size and marks `areas` gives, cut out of `picture`, whose markers are `located`:
 * at 300 dpi, or as sharp as the picture shows it where that is less. `null` when the markers do not
 * tell how the page lies.
 */
export function cutPage({
	picture,
	areas,
	located
}: {
	picture: Picture;
	areas: Pick<PageAreas, 'page' | 'markers'>;
	located: readonly FoundMarker[];
}): CutPicture | null {
	const lying = pageInPicture({ areas, located });
	if (!lying) return null;
	const perMm = Math.min(CUT_PER_MM, lying.perMm);
	const width = Math.max(1, Math.round(areas.page.width * perMm));
	const height = Math.max(1, Math.round(areas.page.height * perMm));
	// where the corners of the cells lie in the picture; the perspective in between is all but straight
	const columns = Math.ceil(width / CELL) + 1;
	const rows = Math.ceil(height / CELL) + 1;
	const grid: Point[] = [];
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			grid.push(lying.toPicture({ x: (column * CELL) / perMm, y: (row * CELL) / perMm }));
		}
	}
	const data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		const row = Math.floor(y / CELL);
		const fy = (y - row * CELL) / CELL;
		for (let x = 0; x < width; x++) {
			const column = Math.floor(x / CELL);
			const fx = (x - column * CELL) / CELL;
			const a = grid[row * columns + column];
			const b = grid[row * columns + column + 1];
			const c = grid[(row + 1) * columns + column];
			const d = grid[(row + 1) * columns + column + 1];
			const px = (a.x * (1 - fx) + b.x * fx) * (1 - fy) + (c.x * (1 - fx) + d.x * fx) * fy;
			const py = (a.y * (1 - fx) + b.y * fx) * (1 - fy) + (c.y * (1 - fx) + d.y * fx) * fy;
			const at = (y * width + x) * 4;
			for (let channel = 0; channel < 3; channel++) {
				data[at + channel] = sampleAt({ picture, x: px, y: py, channel });
			}
			data[at + 3] = 255;
		}
	}
	const cut = { width, height, data };
	clearEdges({ picture: cut, reach: Math.round(EDGE_MM * perMm) });
	return cut;
}

/** How bright the paper of `picture` is: most of a page is paper, so brighter than most of it. */
function paperBrightness(picture: Picture) {
	const samples: number[] = [];
	for (let y = 0; y < picture.height; y += 8) {
		for (let x = 0; x < picture.width; x += 8) {
			samples.push(brightnessAt({ picture, at: (y * picture.width + x) * 4 }));
		}
	}
	samples.sort((a, b) => a - b);
	return samples[Math.floor(samples.length * 0.75)] ?? PAPER;
}

/**
 * Paints what is dark and reaches the edge of `picture`, up to `reach` pixels in, as paper: the desk
 * beside the paper. The paper stops it, so nothing printed on the page is touched.
 */
function clearEdges({ picture, reach }: { picture: CutPicture; reach: number }) {
	const { width, height, data } = picture;
	const dark = paperBrightness(picture) * NOT_PAPER;
	const seen = new Uint8Array(width * height);
	const next: number[] = [];
	const visit = (x: number, y: number) => {
		if (x < 0 || y < 0 || x >= width || y >= height) return;
		if (Math.min(x, y, width - 1 - x, height - 1 - y) >= reach) return;
		const pixel = y * width + x;
		if (seen[pixel] || brightnessAt({ picture, at: pixel * 4 }) >= dark) return;
		seen[pixel] = 1;
		next.push(pixel);
	};
	for (let x = 0; x < width; x++) {
		visit(x, 0);
		visit(x, height - 1);
	}
	for (let y = 0; y < height; y++) {
		visit(0, y);
		visit(width - 1, y);
	}
	while (next.length > 0) {
		const pixel = next.pop() ?? 0;
		data.fill(PAPER, pixel * 4, pixel * 4 + 3);
		const x = pixel % width;
		const y = (pixel - x) / width;
		visit(x + 1, y);
		visit(x - 1, y);
		visit(x, y + 1);
		visit(x, y - 1);
	}
}
