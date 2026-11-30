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

/**
 * Writes the pixel of `picture` at (`x`, `y`), between its pixels, into `out` at `at`; outside it, paper.
 * Every pixel of a page cut out passes here, so nothing is made for it.
 */
function sampleInto({
	picture,
	x,
	y,
	out,
	at
}: {
	picture: Picture;
	x: number;
	y: number;
	out: Uint8ClampedArray;
	at: number;
}) {
	const { width, height, data } = picture;
	if (x < 0 || y < 0 || x > width - 1 || y > height - 1) {
		out[at] = out[at + 1] = out[at + 2] = PAPER;
		return;
	}
	const x0 = Math.floor(x);
	const y0 = Math.floor(y);
	const right = x0 + 1 < width ? 4 : 0;
	const below = y0 + 1 < height ? width * 4 : 0;
	const fx = x - x0;
	const fy = y - y0;
	const w00 = (1 - fx) * (1 - fy);
	const w10 = fx * (1 - fy);
	const w01 = (1 - fx) * fy;
	const w11 = fx * fy;
	const p = (y0 * width + x0) * 4;
	for (let channel = 0; channel < 3; channel++) {
		const q = p + channel;
		out[at + channel] =
			data[q] * w00 + data[q + right] * w10 + data[q + below] * w01 + data[q + below + right] * w11;
	}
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
	const data = new Uint8ClampedArray(width * height * 4).fill(255);
	for (let y = 0; y < height; y++) {
		const row = Math.floor(y / CELL);
		const fy = (y - row * CELL) / CELL;
		for (let column = 0; column * CELL < width; column++) {
			// the cell's left and right edge at this row; the pixels between lie on the line joining them
			const a = grid[row * columns + column];
			const b = grid[row * columns + column + 1];
			const c = grid[(row + 1) * columns + column];
			const d = grid[(row + 1) * columns + column + 1];
			const leftX = a.x + (c.x - a.x) * fy;
			const leftY = a.y + (c.y - a.y) * fy;
			const rightX = b.x + (d.x - b.x) * fy;
			const rightY = b.y + (d.y - b.y) * fy;
			const end = Math.min(width, (column + 1) * CELL);
			for (let x = column * CELL; x < end; x++) {
				const fx = (x - column * CELL) / CELL;
				sampleInto({
					picture,
					x: leftX + (rightX - leftX) * fx,
					y: leftY + (rightY - leftY) * fx,
					out: data,
					at: (y * width + x) * 4
				});
			}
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
