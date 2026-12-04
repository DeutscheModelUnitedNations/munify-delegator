import { Matrix, solve } from 'ml-matrix';
import { PAPER_FIELDS, type PaperField, type PaperMark } from './fields';
import type { PageAreas, PaperArea } from './areas';
import { findBox, hasFrame } from './boxFrame';
import { locateMarkers, markerCells, MARKER_CELLS, type FoundMarker } from './markers';
import { MARKER, type Point } from './markerGeometry';
import { brightnessAt, type Picture } from './picture';

/**
 * Reads the fields of a scanned page: the markers give where the page lies in the picture (a
 * perspective through their corners, which the code says where they are; it also takes in a page
 * printed smaller, stretched by the printer, scanned crooked or upside down; three of the four are
 * enough, so a thumb on a corner does not stop it), and each field the share of the paper inside it
 * that is darker than the paper around it. The marks say where a box lies only on a sheet lying flat:
 * the form's own frame around a box is looked for around there, and the box read inside it
 * (`./boxFrame`). The line a field is written on (the template's) is kept out by reading above it.
 * A picture too blurred, noisy or small to tell nothing from something thin never says a field is empty.
 */

/** What a field holds: ticked or signed, empty, or too little to tell (a person decides). */
export type FieldState = 'yes' | 'no' | 'unclear';
export type FieldReading = { field: PaperField; state: FieldState };

/**
 * Maps page millimetres into the picture (a homography) through four point pairs or more; with more
 * than four, the one closest to all of them.
 */
export function perspective({ from, to }: { from: Point[]; to: Point[] }) {
	// around their middle and at one scale, so far apart coordinates do not swamp the equations
	const source = centered(from);
	const target = centered(to);
	const rows: number[][] = [];
	const values: number[] = [];
	for (const [index, { x, y }] of source.points.entries()) {
		const at = target.points[index];
		rows.push([x, y, 1, 0, 0, 0, -at.x * x, -at.x * y], [0, 0, 0, x, y, 1, -at.y * x, -at.y * y]);
		values.push(at.x, at.y);
	}
	const h = solve(new Matrix(rows), Matrix.columnVector(values)).to1DArray();
	return (point: Point): Point => {
		const { x, y } = source.into(point);
		const w = h[6] * x + h[7] * y + 1;
		return target.back({
			x: (h[0] * x + h[1] * y + h[2]) / w,
			y: (h[3] * x + h[4] * y + h[5]) / w
		});
	};
}

/** Points moved around their middle and scaled to about one, with the way there and back. */
function centered(points: readonly Point[]) {
	const middle = {
		x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
		y: points.reduce((sum, { y }) => sum + y, 0) / points.length
	};
	const reach =
		points.reduce((sum, { x, y }) => sum + Math.hypot(x - middle.x, y - middle.y), 0) /
			points.length || 1;
	const into = ({ x, y }: Point) => ({ x: (x - middle.x) / reach, y: (y - middle.y) / reach });
	const back = ({ x, y }: Point) => ({ x: x * reach + middle.x, y: y * reach + middle.y });
	return { points: points.map(into), into, back };
}

/** The mean brightness (0 to 255) of the pixels within `reach` of `point`; outside counts as paper. */
function brightness({
	picture,
	point,
	reach = 0
}: {
	picture: Picture;
	point: Point;
	reach?: number;
}) {
	const px = Math.round(point.x);
	const py = Math.round(point.y);
	let sum = 0;
	for (let y = py - reach; y <= py + reach; y++) {
		for (let x = px - reach; x <= px + reach; x++) {
			const inside = x >= 0 && y >= 0 && x < picture.width && y < picture.height;
			sum += inside ? brightnessAt({ picture, at: (y * picture.width + x) * 4 }) : 255;
		}
	}
	return sum / (2 * reach + 1) ** 2;
}

/** A box on the page in millimetres. */
type Box = { x: number; y: number; width: number; height: number };

/**
 * Where a field is read: inside a box's frame, with room for a scan aligned a little off; above the
 * template's line a field is written on (a signature, place and date), which handwriting crosses.
 */
function innerBox({ box, mark }: { box: Box; mark: PaperMark }): Box {
	if (mark === 'checkbox') {
		// past the form's frame and a scan aligned up to 0.3 mm off
		const inset = Math.max(0.6, Math.min(box.width, box.height) * 0.2);
		return {
			x: box.x + inset,
			y: box.y + inset,
			width: box.width - 2 * inset,
			height: box.height - 2 * inset
		};
	}
	return { x: box.x + 1, y: box.y + 0.5, width: box.width - 2, height: box.height - 2.5 };
}

type ReadArgs = { picture: Picture; toPicture: (point: Point) => Point };

/** How many pixels of the picture a millimetre of the page takes around `point`. */
function pixelsPerMm({ toPicture, point }: Pick<ReadArgs, 'toPicture'> & { point: Point }) {
	const at = toPicture(point);
	const across = toPicture({ x: point.x + 1, y: point.y });
	return Math.hypot(across.x - at.x, across.y - at.y);
}

/** How many pixels around a point are averaged: about a third of a pen stroke each way. */
const reachFor = (perMm: number) => Math.min(2, Math.round(perMm * 0.12));

/** How far beside a field its paper is looked at, in millimetres. */
const BESIDE = 2;
/** A field is this long, in millimetres, before the light along it is looked at in pieces. */
const PIECE = 12;

/** The brightness most of `values` reach: what is brighter than print, and no outlier. */
function paperOf(values: number[]) {
	values.sort((a, b) => a - b);
	return values[Math.floor(values.length * 0.8)];
}

/**
 * How bright the paper is anywhere in `box`: light differs across a photo, so it is taken above and
 * below each piece of the box and blended between them. Most of what lies beside a field is paper
 * even beside a label, so a high percentile of it is; a side wholly under print (a frame, a banner)
 * takes the other's.
 */
function paperAround({ picture, toPicture, box, reach }: ReadArgs & { box: Box; reach: number }) {
	const value = (point: Point) => brightness({ picture, point: toPicture(point), reach });
	const pieces = Math.max(1, Math.round(box.width / PIECE));
	const length = (box.width + 2 * BESIDE) / pieces;
	const steps = Math.max(12, Math.ceil(40 / pieces));
	const beside = (piece: number, y: number) =>
		Array.from({ length: steps }, (_, step) =>
			value({ x: box.x - BESIDE + (piece + (step + 0.5) / steps) * length, y })
		);
	// a box to tick is short: what lies left and right of it counts as well
	const ends =
		pieces > 1
			? []
			: Array.from({ length: steps }, (_, step) => {
					const y = box.y - BESIDE + ((step + 0.5) / steps) * (box.height + 2 * BESIDE);
					return [value({ x: box.x - BESIDE, y }), value({ x: box.x + box.width + BESIDE, y })];
				}).flat();
	const lights = Array.from({ length: pieces }, (_, piece) => {
		const top = paperOf([...beside(piece, box.y - BESIDE), ...ends]);
		const bottom = paperOf([...beside(piece, box.y + box.height + BESIDE), ...ends]);
		const brightest = Math.max(top, bottom);
		const paper = (side: number) => (side < brightest * 0.75 ? brightest : side);
		return { top: paper(top), bottom: paper(bottom) };
	});
	return ({ across, down }: { across: number; down: number }) => {
		const at = Math.min(pieces - 1, Math.max(0, across * pieces - 0.5));
		const first = lights[Math.floor(at)];
		const second = lights[Math.min(pieces - 1, Math.floor(at) + 1)];
		const share = at - Math.floor(at);
		const top = first.top * (1 - share) + second.top * share;
		const bottom = first.bottom * (1 - share) + second.bottom * share;
		return top * (1 - down) + bottom * down;
	};
}

/** Paper this much darker than the paper around it, as a share of it, is ink at the least. */
const FAINTEST_INK = 0.18;
/** How far above the noise of the paper ink has to stand out. */
const ABOVE_NOISE = 4;
/** How much darker than the paper around it a field's own paper may be. */
const MOST_OFF = 0.1;
/** Columns a line's width is cut into, to tell writing from a speck. */
const COLUMNS = 20;
/** The most samples taken across one side of a field. */
const MAX_SAMPLES = 240;

const samplesAcross = (pixels: number) => Math.min(MAX_SAMPLES, Math.max(4, Math.ceil(pixels)));

/** The middle of `box`, half as wide and high. */
const middleOf = ({ x, y, width, height }: Box): Box => ({
	x: x + width / 4,
	y: y + height / 4,
	width: width / 2,
	height: height / 2
});

/** The value `share` (0 to 1) of `values` are at most. */
function percentile({ values, share }: { values: ArrayLike<number>; share: number }) {
	const sorted = Float32Array.from(values).sort();
	return sorted[Math.floor((sorted.length - 1) * share)];
}

/**
 * The share of `box` covered in ink, and the share of its width the ink spans. Sampled about once
 * per pixel of the picture, so a small picture is not read finer than it is. `noise` is how noisy
 * the picture's paper is (`paperNoise`): ink has to stand out from it. `faintest` is the least dark
 * that counts, `around` the box whose surroundings are its paper (itself by default).
 */
export function inkIn({
	picture,
	toPicture,
	box,
	noise = 0,
	faintest = FAINTEST_INK,
	around = box
}: ReadArgs & { box: Box; noise?: number; faintest?: number; around?: Box }) {
	const reach = reachFor(pixelsPerMm({ toPicture, point: box }));
	const paper = paperAround({ picture, toPicture, box: around, reach });
	const origin = toPicture({ x: box.x, y: box.y });
	const across = toPicture({ x: box.x + box.width, y: box.y });
	const down = toPicture({ x: box.x, y: box.y + box.height });
	const columns = samplesAcross(Math.hypot(across.x - origin.x, across.y - origin.y));
	const rows = samplesAcross(Math.hypot(down.x - origin.x, down.y - origin.y));
	const darkness = new Float32Array(columns * rows);
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			const share = { across: (column + 0.5) / columns, down: (row + 0.5) / rows };
			const point = toPicture({
				x: box.x + share.across * box.width,
				y: box.y + share.down * box.height
			});
			darkness[row * columns + column] =
				1 - brightness({ picture, point, reach }) / Math.max(1, paper(share));
		}
	}
	// the field's own paper may lie a little darker than what was found around it; its middle alone
	// may be all ink
	const own = around === box ? percentile({ values: darkness, share: 0.4 }) : 0;
	const threshold =
		Math.min(MOST_OFF, Math.max(-MOST_OFF, own)) + Math.max(faintest, noise * ABOVE_NOISE);
	let dark = 0;
	const inked = new Set<number>();
	for (const [index, value] of darkness.entries()) {
		if (value < threshold) continue;
		dark += 1;
		inked.add(Math.floor(((index % columns) / columns) * COLUMNS));
	}
	return { ink: dark / (rows * columns), span: inked.size / COLUMNS };
}

/**
 * How far (millimetres) from where the marks say it is a box's frame is looked for: a sheet lifted
 * half a centimetre off the table shows what is on it two to three millimetres off.
 */
const FRAME_REACH = 3;
/** How far (millimetres) a frame is looked for to tell that the form has frames at all. */
const FRAME_ASTRAY = 7;
/** How much of the page around that (millimetres) is looked at with it: what lies beside a frame. */
const AROUND_FRAME = 0.8;
/** The most samples to the millimetre a box is looked at with: a scan at 300 dpi. */
const FINEST = 12;
/** The fewest: a frame's line is two of them. */
const COARSEST = 8;

/**
 * `brightness` between pixels, blended from the four around `point`: a coarse picture is looked at
 * finer than its pixels, so where a frame's line ends is told to less than a pixel.
 */
function brightnessBetween({ picture, point, reach }: Parameters<typeof brightness>[0]) {
	const [x, y] = [Math.floor(point.x), Math.floor(point.y)];
	const [right, down] = [point.x - x, point.y - y];
	const at = (dx: number, dy: number) =>
		brightness({ picture, point: { x: x + dx, y: y + dy }, reach });
	const top = at(0, 0) * (1 - right) + at(1, 0) * right;
	const bottom = at(0, 1) * (1 - right) + at(1, 1) * right;
	return top * (1 - down) + bottom * down;
}

/**
 * How dark the page is around where the marks say `box` is, up to `reach` millimetres from it and
 * a little beyond (what `./boxFrame` looks for a frame in), and where a sample of it is on the page.
 */
function inkAround({
	picture,
	toPicture,
	box,
	reach,
	noise = 0
}: ReadArgs & { box: Box; reach: number; noise?: number }) {
	const inPicture = pixelsPerMm({ toPicture, point: box });
	// twice as fine as a coarse picture's pixels, which are blended then
	const perMm = Math.min(FINEST, Math.max(COARSEST, 2 * inPicture));
	const light = perMm > inPicture * 1.1 ? brightnessBetween : brightness;
	const averaged = reachFor(inPicture);
	const margin = reach + AROUND_FRAME;
	const columns = Math.ceil((box.width + 2 * margin) * perMm);
	const rows = Math.ceil((box.height + 2 * margin) * perMm);
	const onPage = ({ x, y }: Point) => ({
		x: box.x - margin + (x + 0.5) / perMm,
		y: box.y - margin + (y + 0.5) / perMm
	});
	const lights = new Float32Array(columns * rows);
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			const point = toPicture(onPage({ x: column, y: row }));
			lights[row * columns + column] = light({ picture, point, reach: averaged });
		}
	}
	// most of what lies around a box is paper
	const paper = Math.max(1, percentile({ values: lights, share: 0.8 }));
	return {
		onPage,
		perMm,
		find: {
			grid: { columns, rows, perMm, darkness: lights.map((value) => 1 - value / paper) },
			expected: {
				x: margin * perMm - 0.5,
				y: margin * perMm - 0.5,
				width: box.width * perMm,
				height: box.height * perMm
			},
			reach: Math.round(reach * perMm),
			threshold: Math.max(FAINTEST_INK, noise * ABOVE_NOISE)
		}
	};
}

type BoxArgs = ReadArgs & { box: Box; noise?: number };

/**
 * The box of the form around where the marks say `box` is, found by its frame, with the ink inside
 * it and where that was read (`zone`, on the page); how far off it lies in millimetres. `undefined`
 * where no frame is found.
 */
function framedBox(args: BoxArgs) {
	const { find, perMm, onPage } = inkAround({ ...args, reach: FRAME_REACH });
	const found = findBox(find);
	if (!found) return undefined;
	return {
		ink: found.ink,
		mark: found.mark,
		crossed: found.crossed,
		offset: { x: found.offset.x / perMm, y: found.offset.y / perMm },
		zone: found.zone.map(onPage)
	};
}

/**
 * Whether the form has a frame of the size of `box` farther off than a box is read at: the sheet is
 * bent so far that the box is somewhere else than the marks say (or this is the next box's frame, on
 * a form that frames its boxes, with this one's hidden).
 */
const isAstray = (args: BoxArgs) => hasFrame(inkAround({ ...args, reach: FRAME_ASTRAY }).find);

/** How many places across and down a page its noise is told from. */
const NOISE_PLACES = 64;

/**
 * How noisy the paper is, as a share of its brightness: how far places close together differ, most
 * of a page being empty. `within` is where on the page to look.
 */
function paperNoise({ picture, toPicture, within }: ReadArgs & { within: Box }) {
	const reach = reachFor(pixelsPerMm({ toPicture, point: within }));
	const apart = 2 * reach + 2;
	const differences: number[] = [];
	for (let row = 0; row < NOISE_PLACES; row++) {
		for (let column = 0; column < NOISE_PLACES; column++) {
			const point = toPicture({
				x: within.x + ((column + 0.5) / NOISE_PLACES) * within.width,
				y: within.y + ((row + 0.5) / NOISE_PLACES) * within.height
			});
			const here = brightness({ picture, point, reach });
			const there = brightness({ picture, point: { x: point.x + apart, y: point.y }, reach });
			differences.push(Math.abs(here - there) / Math.max(1, here, there));
		}
	}
	// the median difference of two noisy values is about 0.95 of the noise's deviation
	return percentile({ values: differences, share: 0.5 }) / 0.95;
}

/** The share of a field in ink from which on it is filled in, and below which it is empty. */
export const INK_OF = {
	checkbox: { yes: 0.08, no: 0.025 },
	line: { yes: 0.006, no: 0.002 }
} as const;
/** How much of a line's width writing runs along at the least. */
const LEAST_SPAN = 0.2;
/** Print comes out of a printer and a scanner thicker than it was measured on the page: how much. */
const OF_PRINT = 1.5;
/** How much more of a box its printed frame may take in a scan than on the page, as a share of it. */
const FRAME_VARIES = 0.15;
/** More print than this in a box's middle (a share of it) is no frame, whatever a scan shows. */
export const MOST_IN_MIDDLE = 0.25;
/**
 * A box this much in ink (a share of what the form leaves blank in it) is blacked out or scribbled
 * over, the way a hand takes its cross back: no mark, whatever else it says. A cross covers up to
 * about 0.75 of the small boxes of DMUN's media consent, scanned in black and white, where its
 * strokes come out thickest; a tick or a loose cross half of that.
 */
const BLACKED_OUT = 0.8;
/** A stroke goes through a box's frame from this much (millimetres along the frame) in ink right outside it. */
const CROSSED = 0.25;
/** A stroke that comes in through the frame is a mark with this share of the ink a mark inside has. */
const THROUGH = 0.5;
const NOTHING = { ink: 0, core: 0 };

/**
 * Ticked, empty or unclear from the ink found: a cross covers a good part of a box, a stray dot
 * almost none of it; writing on a line is thin but runs along it, a speck does not.
 *
 * A box found by its frame (`framed`) on a form that prints nothing inside it is told by all that is
 * inside the frame: a tick or a cross is a mark wherever in the box it is. Ink that only runs along
 * the frame may be the frame's own, so a person decides.
 *
 * Otherwise a box's `core` is the ink around its middle, which a cross goes through: ink along an
 * edge only may be the frame of a page aligned a little off, so a person decides. `printed` is what
 * the page prints there itself: only clearly more than it is a mark (in a box's middle, which its
 * frame stays out of, or on a line), and a box with its frame inside is empty while its middle is.
 * It never makes a mark of what is none without it.
 *
 * A box blacked out or scribbled over all of it is a cross taken back: a person decides.
 */
export function judgeMark({
	mark,
	ink,
	span,
	core = ink,
	framed,
	printed = NOTHING
}: {
	mark: PaperMark;
	ink: number;
	span: number;
	core?: number;
	framed?: FramedInk;
	printed?: { ink: number; core: number };
}): FieldState {
	if (framed && printed.ink === 0 && printed.core === 0) return judgeFramed(framed);
	const { yes, no } = INK_OF[mark];
	if (ink < no) return 'no';
	if (mark === 'checkbox') {
		return isBlackedOut({ ink, printed: printed.ink })
			? 'unclear'
			: judgeMiddle({ ink, core, printed });
	}
	return ink >= yes + printed.ink * OF_PRINT && span >= LEAST_SPAN ? 'yes' : 'unclear';
}

/** The ink of a box found by its frame: inside it, of that what is no line along it, and through it. */
type FramedInk = { ink: number; mark: number; crossed: number };

/** `judgeMark` of a box found by its frame, on a form that prints nothing inside it. */
function judgeFramed({ ink, mark, crossed }: FramedInk): FieldState {
	const { yes, no } = INK_OF.checkbox;
	if (isBlackedOut({ ink, printed: 0 })) return 'unclear';
	const through = crossed >= CROSSED;
	if (mark >= (through ? yes * THROUGH : yes)) return 'yes';
	return ink < no && !through ? 'no' : 'unclear';
}

/** Whether a box with `ink` in it, `printed` of that the form's own print, is blacked out (`BLACKED_OUT`). */
function isBlackedOut({ ink, printed }: { ink: number; printed: number }) {
	const blank = 1 - printed;
	return blank > 0 && (ink - printed) / blank >= BLACKED_OUT;
}

/** `judgeMark` of a box that is not empty, by its middle. */
function judgeMiddle({
	ink,
	core,
	printed
}: {
	ink: number;
	core: number;
	printed: { ink: number; core: number };
}): FieldState {
	const { yes, no } = INK_OF.checkbox;
	if (ink >= yes && core >= yes + printed.core * OF_PRINT) return 'yes';
	const frameInside = printed.ink > 0 && printed.core < MOST_IN_MIDDLE;
	return frameInside && core < no && ink < printed.ink + FRAME_VARIES ? 'no' : 'unclear';
}

/** How noisy the paper of a page is (`paperNoise`), between its `markers`. */
function noiseBetween({ picture, toPicture, markers }: ReadArgs & { markers: readonly Point[] }) {
	const [topLeft, , bottomRight] = markers;
	const size = { width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y };
	return paperNoise({ picture, toPicture, within: { ...topLeft, ...size } });
}

/** Fewer pixels to the millimetre than this and a pen stroke is thinner than one. */
const MIN_PIXELS_PER_MM = 3;
/** Paper noisier than this (a share of its brightness) hides a thin stroke. */
const MAX_NOISE = 0.06;
/** A marker's black and white cells have to keep this share of the contrast of its border. */
const MIN_SHARPNESS = 0.5;

/**
 * How sharp the picture is where the markers are, 0 to 1: how far their black and white bits, a
 * millimetre each, stand apart, against the black of their border and the white around it.
 */
function sharpnessOf({
	picture,
	toPicture,
	markers,
	found
}: ReadArgs & { markers: readonly Point[]; found: readonly FoundMarker[] }) {
	const cell = MARKER.side / MARKER_CELLS;
	const contrasts = found.map(({ corner }) => {
		const center = markers[corner];
		const at = (row: number, column: number) =>
			brightness({
				picture,
				point: toPicture({
					x: center.x - MARKER.side / 2 + (column + 0.5) * cell,
					y: center.y - MARKER.side / 2 + (row + 0.5) * cell
				})
			});
		const sums = { black: 0, blacks: 0, white: 0, whites: 0 };
		markerCells(corner).forEach((cells, row) =>
			cells.forEach((black, column) => {
				if (black) {
					sums.black += at(row, column);
					sums.blacks += 1;
				} else {
					sums.white += at(row, column);
					sums.whites += 1;
				}
			})
		);
		const paper = at(-1, MARKER_CELLS / 2);
		return (sums.white / sums.whites - sums.black / sums.blacks) / Math.max(1, paper);
	});
	return contrasts.reduce((sum, value) => sum + value, 0) / contrasts.length;
}

/** How far off (millimetres) the markers' corners may lie from where the page says they are. */
const MAX_OFF_MM = 2;
/** Fewer markers than this do not tell how the page lies. */
const MIN_MARKERS = 3;

/** Which side of the line from `a` to `b` a point is on: its distance, times the line's length. */
const sideOf = ({ a, b, point }: { a: Point; b: Point; point: Point }) =>
	(b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);

/**
 * Whether `point` of the page lies between the markers it was aligned on. Outside of them (beyond
 * the line of two, where the third corner was covered) the perspective is only continued, and drifts
 * by up to a millimetre: too far for a box a few millimetres wide.
 */
function isBetween({ corners, point }: { corners: readonly Point[]; point: Point }) {
	if (corners.length > MIN_MARKERS) return true;
	const sides = corners.map((a, index) =>
		sideOf({ a, b: corners[(index + 1) % corners.length], point })
	);
	return sides.every((side) => side >= 0) || sides.every((side) => side <= 0);
}

/** The corners of the marker centred at `center` on the page, clockwise from the top left. */
const markerCorners = ({ x, y }: Point): Point[] => {
	const half = MARKER.side / 2;
	return [
		{ x: x - half, y: y - half },
		{ x: x + half, y: y - half },
		{ x: x + half, y: y + half },
		{ x: x - half, y: y + half }
	];
};

/** The page's perspective through `found`, and how far off (millimetres) its worst corner is. */
function alignOn({ markers, found }: { markers: readonly Point[]; found: readonly FoundMarker[] }) {
	const onPage = found.flatMap(({ corner }) => markerCorners(markers[corner]));
	const inPicture = found.flatMap(({ corners }) => corners);
	const toPicture = perspective({ from: onPage, to: inPicture });
	const perMm = pixelsPerMm({ toPicture, point: markers[found[0].corner] });
	const off = Math.max(
		...onPage.map((point, index) => {
			const at = toPicture(point);
			return Math.hypot(at.x - inPicture[index].x, at.y - inPicture[index].y) / perMm;
		})
	);
	return { toPicture, perMm, off, found };
}

/**
 * How the page lies in the picture: through all its markers found, or, where one of four does not
 * fit the others (a fold, something else taken for a marker), through the three that fit best;
 * `null` when they do not tell.
 */
function alignPage({
	found,
	markers
}: {
	found: readonly FoundMarker[];
	markers: readonly Point[];
}) {
	if (found.length < MIN_MARKERS) return null;
	const all = alignOn({ markers, found });
	if (all.off <= MAX_OFF_MM) return all;
	if (found.length === MIN_MARKERS) return null;
	const [best] = found
		.map((left) => alignOn({ markers, found: found.filter((marker) => marker !== left) }))
		.sort((a, b) => a.off - b.off);
	return best.off <= MAX_OFF_MM ? best : null;
}

/**
 * How the page lies in a picture whose markers are `located`: page millimetres into its pixels
 * (`toPicture`) and how many of them a millimetre is; `null` when the markers do not tell.
 */
export function pageInPicture({
	areas,
	located
}: {
	areas: Pick<PageAreas, 'markers'>;
	located: readonly FoundMarker[];
}) {
	const aligned = alignPage({ found: located, markers: areas.markers });
	return aligned && { toPicture: aligned.toPicture, perMm: aligned.perMm };
}

/**
 * The fields of `areas` read off `picture`; `null` when fewer than three of the four markers are in
 * it (the page is not wholly in the picture, or too small or blurred in it). `located`: the markers in
 * it, where they were looked for already.
 */
export function readPaper({
	picture,
	areas,
	located = locateMarkers(picture)
}: {
	picture: Picture;
	areas: PageAreas;
	located?: readonly FoundMarker[];
}): FieldReading[] | null {
	const aligned = alignPage({ found: located, markers: areas.markers });
	if (!aligned) return null;
	const { toPicture, perMm, found } = aligned;
	const noise = noiseBetween({ picture, toPicture, markers: areas.markers });
	const sharpness = sharpnessOf({ picture, toPicture, markers: areas.markers, found });
	const faint = perMm < MIN_PIXELS_PER_MM || noise > MAX_NOISE || sharpness < MIN_SHARPNESS;
	const corners = found.map(({ corner }) => areas.markers[corner]);
	return readFields({ picture, toPicture, areas: areas.areas, noise, faint }).map(
		({ field, state, framed }, index) => {
			const { x, y, width, height } = areas.areas[index];
			const between = isBetween({ corners, point: { x: x + width / 2, y: y + height / 2 } });
			// a box found by its own frame is read where it is, wherever the perspective puts it
			const adrift = PAPER_FIELDS[field].mark === 'checkbox' && !between && !framed;
			return { field, state: adrift ? 'unclear' : state };
		}
	);
}

/**
 * Where a field is read on the picture: the outline of the part of its box looked at, clockwise from
 * the top left (the four corners of a rectangle, or the points around a round box).
 */
export type FieldZone = { field: PaperField; corners: Point[] };

/**
 * Where the fields of `areas` are read in `picture`, whose markers are `located`, as `readPaper` reads
 * them: a box inside its frame where that is found; `null` when the markers do not tell how the page
 * lies.
 */
export function pageZones({
	picture,
	areas,
	located
}: {
	picture: Picture;
	areas: PageAreas;
	located: readonly FoundMarker[];
}): FieldZone[] | null {
	const aligned = alignPage({ found: located, markers: areas.markers });
	if (!aligned) return null;
	const { toPicture } = aligned;
	const noise = noiseBetween({ picture, toPicture, markers: areas.markers });
	return areas.areas.map(({ field, x, y, width, height }) => {
		const { mark } = PAPER_FIELDS[field];
		const box = { x, y, width, height };
		const framed = mark === 'checkbox' ? framedBox({ picture, toPicture, box, noise }) : undefined;
		if (framed) return { field, corners: framed.zone.map(toPicture) };
		const inner = innerBox({ box, mark });
		const corners = [
			{ x: inner.x, y: inner.y },
			{ x: inner.x + inner.width, y: inner.y },
			{ x: inner.x + inner.width, y: inner.y + inner.height },
			{ x: inner.x, y: inner.y + inner.height }
		];
		return { field, corners: corners.map(toPicture) };
	});
}

/**
 * The ink in a field: its share and how far it spans. For a box also the share of its middle, and,
 * where its frame is found, the ink inside that (`framed`); share and middle are then taken where
 * the frame says the box is. `astray`: no frame where the box is read, but one of its size farther
 * off.
 */
export function fieldInk({
	picture,
	toPicture,
	area: { field, ...placed },
	noise
}: ReadArgs & { area: PaperArea; noise?: number }) {
	const { mark } = PAPER_FIELDS[field];
	if (mark === 'line') {
		const inner = innerBox({ box: placed, mark });
		const written = inkIn({ picture, toPicture, box: inner, noise });
		return { ...written, core: undefined, framed: undefined, astray: false };
	}
	const found = framedBox({ picture, toPicture, box: placed, noise });
	const offset = found?.offset ?? { x: 0, y: 0 };
	const inner = innerBox({
		box: { ...placed, x: placed.x + offset.x, y: placed.y + offset.y },
		mark
	});
	const { ink, span } = inkIn({ picture, toPicture, box: inner, noise });
	const core = inkIn({ picture, toPicture, box: middleOf(inner), noise, around: inner }).ink;
	const framed = found && {
		ink: found.ink,
		mark: found.mark,
		crossed: found.crossed,
		/** How far (millimetres) the frame lies from where the field is placed. */
		off: Math.hypot(found.offset.x, found.offset.y)
	};
	const astray = !found && isAstray({ picture, toPicture, box: placed, noise });
	return { ink, span, core, framed, astray };
}

type ReadFieldsArgs = ReadArgs & {
	areas: readonly PaperArea[];
	noise?: number;
	faint?: boolean;
};

/**
 * `readAreas`, and whether each box was found by its frame. A form frames all of its boxes or none:
 * a box without a frame on a page where frames are found, or with a frame of its size farther off
 * than a box is read at, is covered or lies somewhere else than the marks say, and whatever is read
 * where they put it is left to a person.
 */
function readFields({ picture, toPicture, areas, noise = 0, faint = false }: ReadFieldsArgs) {
	const read = areas.map((area) => {
		const { field, printed } = area;
		const { mark } = PAPER_FIELDS[field];
		const { framed, astray, ...ink } = fieldInk({ picture, toPicture, area, noise });
		const state = judgeMark({ mark, printed, framed, ...ink });
		return { field, mark, state, astray, framed: framed !== undefined };
	});
	const frames = read.some(({ framed }) => framed);
	return read.map(({ field, mark, state, astray, framed }): FieldReading & { framed: boolean } => {
		const lost = mark === 'checkbox' && !framed && (frames || astray);
		return { field, state: lost || (state === 'no' && faint) ? 'unclear' : state, framed };
	});
}

/**
 * The fields of `areas` read off `picture`, page millimetres mapped into it by `toPicture`: a scan
 * (`readPaper`), or the blank template itself, to tell whether its own print would already read
 * as filled in (the layout editor). `noise` is how noisy the picture's paper is; `faint`: it is too
 * poor to show a thin stroke.
 */
export function readAreas(args: ReadFieldsArgs): FieldReading[] {
	return readFields(args).map(({ field, state }) => ({ field, state }));
}
