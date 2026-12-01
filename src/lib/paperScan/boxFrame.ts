import type { Point } from './markerGeometry';

/**
 * A box to tick, found by its own frame. The marks of a page say where a box lies only as far as the
 * sheet is flat and the lens true: a photo of a sheet that curls has its boxes a millimetre off, which
 * is half a box. The form prints a frame around each (a square, or a ring), as large as the field the
 * page's code names: that frame is looked for around where the marks say it is, and the box is read
 * inside the frame found, all of it, wherever a hand put its mark in it.
 *
 * Everything here works on darkness sampled over the part of the page around a box (`InkGrid`, which
 * `readPaper` takes off the picture), in samples: no picture, no perspective.
 */

/** How dark (0 paper, 1 black) a part of a page is, `perMm` samples to the millimetre, row by row. */
export type InkGrid = { columns: number; rows: number; perMm: number; darkness: Float32Array };

type Shape = 'square' | 'round';
/** Where a frame's line runs: its middle and half its size, in samples. */
type Outline = { shape: Shape; x: number; y: number; halfWidth: number; halfHeight: number };

const [LEFT, RIGHT, TOP, BOTTOM] = [0, 1, 2, 3];
const SIDES = [LEFT, RIGHT, TOP, BOTTOM];

/** A frame is looked for with its line this far (millimetres) off at the most, a pen stroke's width. */
const LINE_OFF = 0.15;
/** The share of each side of an outline that has to be in ink for a frame to be there. */
const LEAST_FIT = 0.8;
/** How much of a side's length (from its middle) is straight enough to tell its line by. */
const STRAIGHT = 0.6;
/** How much of a side's length (from its middle) a frame is looked for along: a ring bends away sooner. */
const ALONG: Record<Shape, number> = { square: 0.8, round: STRAIGHT };
/**
 * From this share of a side in ink on, a row along it is the frame's line and none of a mark: a
 * frame's line runs all along its side, the two strokes of a tick through a side take half of it.
 */
const LINE = 0.75;
/**
 * A row along a side right inside the frame's line is more of that line only when all but this
 * share of it is in ink: a cross out of focus, or a tick's strokes meeting right above the frame,
 * take most of such a row, and leave a gap.
 */
const LINE_ON = 0.9;
/** The thickest (millimetres) a frame's line is taken to be, as wide as a coarse picture shows it. */
const THICKEST_LINE = 1;
/**
 * A frame's line counts from this share of the darkness ink has, where none is found otherwise: out
 * of focus a thin line comes out fainter than a pen's stroke, and still runs all along its side.
 */
const FAINT_LINE = 0.6;
/** How far (millimetres) inside the end of its frame's line a box is read, at the least. */
const PAST_LINE = 0.15;
/** How far (millimetres) inside the outer edge of its frame a box is read at the least. */
const LEAST_INSET = 0.3;
/** Ink this close (millimetres) to the frame that runs along it may be the frame itself. */
const BESIDE_FRAME = 0.25;
/** Right outside its frame a box is looked at this far (millimetres), for strokes going through the frame. */
const OUTSIDE_FRAME = 0.25;
/** A box narrower than this (millimetres) inside its frame holds too little to tell. */
const LEAST_INSIDE = 0.8;
/** How much darker or brighter than the paper around it a box's own paper may be. */
const MOST_OFF = 0.1;

const samples = ({ grid, mm }: { grid: InkGrid; mm: number }) =>
	Math.max(1, Math.round(mm * grid.perMm));

/**
 * Where a sample lies by `outline`: the side it is closest to, how far inside the line it is (less
 * than nothing outside), and where along that side, from its middle.
 */
function placeBy({ outline, column, row }: { outline: Outline; column: number; row: number }) {
	const { halfWidth, halfHeight } = outline;
	const [dx, dy] = [column - outline.x, row - outline.y];
	const across = { side: dx < 0 ? LEFT : RIGHT, along: dy, half: halfHeight };
	const down = { side: dy < 0 ? TOP : BOTTOM, along: dx, half: halfWidth };
	if (outline.shape === 'square') {
		const [fromSide, fromEnd] = [halfWidth - Math.abs(dx), halfHeight - Math.abs(dy)];
		return fromSide < fromEnd ? { ...across, depth: fromSide } : { ...down, depth: fromEnd };
	}
	const [nx, ny] = [dx / halfWidth, dy / halfHeight];
	const depth = (1 - Math.hypot(nx, ny)) * Math.min(halfWidth, halfHeight);
	return Math.abs(nx) > Math.abs(ny) ? { ...across, depth } : { ...down, depth };
}

/** The points of an outline's line, side by side, from its middle. */
function linePoints({ shape, halfWidth, halfHeight }: Omit<Outline, 'x' | 'y'>): Point[][] {
	const steps = (half: number) => {
		const reach = Math.floor(half * ALONG[shape]);
		return Array.from({ length: 2 * reach + 1 }, (_, step) => step - reach);
	};
	if (shape === 'square') {
		return [
			steps(halfHeight).map((y) => ({ x: -halfWidth, y })),
			steps(halfHeight).map((y) => ({ x: halfWidth, y })),
			steps(halfWidth).map((x) => ({ x, y: -halfHeight })),
			steps(halfWidth).map((x) => ({ x, y: halfHeight }))
		];
	}
	const rise = (along: number, half: number) => Math.sqrt(1 - (along / half) ** 2);
	return [
		steps(halfHeight).map((y) => ({ x: -halfWidth * rise(y, halfHeight), y })),
		steps(halfHeight).map((y) => ({ x: halfWidth * rise(y, halfHeight), y })),
		steps(halfWidth).map((x) => ({ x, y: -halfHeight * rise(x, halfWidth) })),
		steps(halfWidth).map((x) => ({ x, y: halfHeight * rise(x, halfWidth) }))
	];
}

/** Which samples of `grid` are in ink, `threshold` being the least dark that is. */
function inkedOf({ grid, threshold }: { grid: InkGrid; threshold: number }) {
	const inked = new Uint8Array(grid.darkness.length);
	for (const [index, value] of grid.darkness.entries()) inked[index] = value >= threshold ? 1 : 0;
	return inked;
}

/** Which samples have ink within `reach` samples of them, each way. */
function nearInk({ grid, inked, reach }: { grid: InkGrid; inked: Uint8Array; reach: number }) {
	const { columns, rows } = grid;
	const near = new Uint8Array(inked.length);
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			if (!inked[row * columns + column]) continue;
			for (let y = Math.max(0, row - reach); y <= Math.min(rows - 1, row + reach); y++) {
				for (let x = Math.max(0, column - reach); x <= Math.min(columns - 1, column + reach); x++) {
					near[y * columns + x] = 1;
				}
			}
		}
	}
	return near;
}

type Fit = { fit: number; x: number; y: number };

/**
 * How well the line of an outline lies in ink with its middle at `x`/`y`: the share of its least
 * covered side (`fit`, a frame having all four; nothing once it is below `floor`), ink being close
 * to the line (`near`), and how many of its points lie in ink themselves (`on`).
 */
function fitAt({
	grid,
	near,
	inked,
	sides,
	x,
	y,
	floor
}: {
	grid: InkGrid;
	near: Uint8Array;
	inked: Uint8Array;
	sides: Point[][];
	x: number;
	y: number;
	floor: number;
}) {
	let [fit, on] = [1, 0];
	for (const side of sides) {
		const allowed = side.length * (1 - floor);
		let missed = 0;
		for (const point of side) {
			const [column, row] = [Math.round(x + point.x), Math.round(y + point.y)];
			const inside = column >= 0 && row >= 0 && column < grid.columns && row < grid.rows;
			const index = row * grid.columns + column;
			if (!inside || !near[index]) missed += 1;
			else on += inked[index];
			if (missed > allowed) return { fit: 0, on: 0 };
		}
		fit = Math.min(fit, 1 - missed / side.length);
	}
	return { fit, on };
}

type Place = Fit & { on: number; off: number };

/**
 * Whether `found` lies better in ink than `best`: of places as good, the one with more of its line
 * in ink itself (on the frame's line, not beside it), then the one closest to where the marks say
 * the box is.
 */
function isBetter(found: Place, best: Place | null) {
	if (!best || found.fit !== best.fit) return !best || found.fit > best.fit;
	return found.on > best.on || (found.on === best.on && found.off < best.off);
}

/** Where around `expected` (up to `reach` samples off) an outline of its shape and size lies best in ink. */
function bestFit({
	grid,
	near,
	inked,
	expected,
	reach
}: {
	grid: InkGrid;
	near: Uint8Array;
	inked: Uint8Array;
	expected: Outline;
	reach: number;
}): Fit | null {
	const sides = linePoints(expected);
	let best: Place | null = null;
	for (let dy = -reach; dy <= reach; dy++) {
		for (let dx = -reach; dx <= reach; dx++) {
			const [x, y] = [expected.x + dx, expected.y + dy];
			const fit = fitAt({ grid, near, inked, sides, x, y, floor: best?.fit ?? LEAST_FIT });
			const found = { ...fit, x, y, off: Math.hypot(dx, dy) };
			if (found.fit >= LEAST_FIT && isBetter(found, best)) best = found;
		}
	}
	return best;
}

/** Counts, row by row along each side of an outline, how much of the side there is and how much of it in ink. */
function sideRows({ depths, lengths }: { depths: number; lengths: number }) {
	const seen = new Uint8Array(SIDES.length * depths * lengths);
	const dark = new Uint8Array(seen.length);
	const at = ({ side, depth, along }: { side: number; depth: number; along: number }) =>
		(side * depths + depth) * lengths + along;
	/** How many places along `side` have a flag in one of the `rows` rows from `depth` on. */
	const count = (flags: Uint8Array, side: number, depth: number, rows: number) => {
		let sum = 0;
		for (let along = 0; along < lengths; along++) {
			let any = 0;
			for (let row = depth; row < Math.min(depths, depth + rows); row++) {
				any |= flags[at({ side, depth: row, along })];
			}
			sum += any;
		}
		return sum;
	};
	return {
		note(place: { side: number; depth: number; along: number }, inked: boolean) {
			seen[at(place)] = 1;
			if (inked) dark[at(place)] = 1;
		},
		has: (place: { side: number; depth: number; along: number }) => seen[at(place)] === 1,
		isInked: (place: { side: number; depth: number; along: number }) => dark[at(place)] === 1,
		/**
		 * The share of the row `depth` along `side` that is in ink (of `rows` rows from there on taken
		 * together, where a thin line lies between two); none for a row hardly there.
		 */
		share({ side, depth, rows = 1 }: { side: number; depth: number; rows?: number }) {
			const length = count(seen, side, depth, rows);
			return length < 3 ? 0 : count(dark, side, depth, rows) / length;
		}
	};
}

/** The samples in and around `outline` up to `around` outside of it, each with where it lies by it. */
function* samplesBy({
	grid,
	outline,
	around
}: {
	grid: InkGrid;
	outline: Outline;
	around: number;
}) {
	const from = (middle: number, half: number) => Math.max(0, Math.floor(middle - half - around));
	const to = (middle: number, half: number, size: number) =>
		Math.min(size - 1, Math.ceil(middle + half + around));
	for (
		let row = from(outline.y, outline.halfHeight);
		row <= to(outline.y, outline.halfHeight, grid.rows);
		row++
	) {
		for (
			let column = from(outline.x, outline.halfWidth);
			column <= to(outline.x, outline.halfWidth, grid.columns);
			column++
		) {
			const index = row * grid.columns + column;
			yield { index, column, row, ...placeBy({ outline, column, row }) };
		}
	}
}

type FrameLine = { start: number; end: number };

/**
 * The frame's line among the rows along one side, the first `reach` of them from the outermost on:
 * which row it starts in and how many it takes. `share` is how much of a row (of `thick` rows taken
 * together) is in ink.
 */
function lineIn({
	share,
	reach,
	thickest,
	bounded
}: {
	share: (depth: number, thick?: number) => number;
	reach: number;
	thickest: number;
	bounded: boolean;
}) {
	const firstOf = (thick: number) =>
		Array.from({ length: reach }, (_, depth) => depth).find((depth) => share(depth, thick) >= LINE);
	// a line thinner than a sample may lie between two rows, in neither over all its length
	const [first, thin] = [firstOf(1), firstOf(2)];
	const start = first ?? thin;
	// inside, a mark may run along the line; outside there is paper
	if (start === undefined || (bounded && start === 0)) return null;
	let thick = first === undefined ? 2 : 1;
	while (thick < thickest && share(start + thick) >= LINE_ON) thick += 1;
	return { first: start, thick };
}

/**
 * The frame's line on each side of `outline`, by how far inside the outline it starts and ends
 * (samples): the rows along a side that are in ink over most of its length, which no mark crossing
 * it is, from the outermost one on, and those after it that are in ink all along (`LINE_ON`). A
 * frame is as thick on every side: a side whose line still seems thicker has a mark along it, which
 * is none of the line. `null` where a side has none; with `bounded` also where it does not start: a
 * frame has paper around it, a dark ground has not.
 */
function frameLines({
	grid,
	inked,
	outline,
	bounded = false
}: {
	grid: InkGrid;
	inked: Uint8Array;
	outline: Outline;
	bounded?: boolean;
}): FrameLine[] | null {
	const thickest = Math.ceil(THICKEST_LINE * grid.perMm);
	const outside = samples({ grid, mm: LINE_OFF }) + Math.ceil(thickest / 2) + 1;
	const depths = outside + thickest + 2;
	const longest = Math.ceil(Math.max(outline.halfWidth, outline.halfHeight));
	const rows = sideRows({ depths, lengths: 2 * longest + 1 });
	for (const { index, side, depth, along, half } of samplesBy({ grid, outline, around: outside })) {
		const row = Math.floor(depth + outside);
		if (row < 0 || row >= depths || Math.abs(along) > half * STRAIGHT) continue;
		rows.note({ side, depth: row, along: Math.round(along) + longest }, inked[index] === 1);
	}
	const found: { first: number; thick: number }[] = [];
	for (const side of SIDES) {
		const share = (depth: number, thick = 1) =>
			depth < depths ? rows.share({ side, depth, rows: thick }) : 0;
		const line = lineIn({ share, reach: 2 * outside, thickest, bounded });
		if (!line) return null;
		found.push(line);
	}
	const [, usual] = found.map(({ thick }) => thick).sort((a, b) => a - b);
	return found.map(({ first, thick }) => {
		// a line across two rows of samples is a row thicker than one on a row
		const start = first - outside;
		return { start, end: start + Math.min(thick, usual + 1) };
	});
}

/** `outline` moved and sized so that it lies on the outer edge of the `lines` found by it. */
function onEdge({ outline, lines }: { outline: Outline; lines: FrameLine[] }): Outline {
	const edge = (side: number) => lines[side].start;
	return {
		shape: outline.shape,
		x: outline.x + (edge(LEFT) - edge(RIGHT)) / 2,
		y: outline.y + (edge(TOP) - edge(BOTTOM)) / 2,
		halfWidth: outline.halfWidth - (edge(LEFT) + edge(RIGHT)) / 2,
		halfHeight: outline.halfHeight - (edge(TOP) + edge(BOTTOM)) / 2
	};
}

/** The value `share` (0 to 1) of `values` are at most. */
function percentile({ values, share }: { values: number[]; share: number }) {
	values.sort((a, b) => a - b);
	return values[Math.floor((values.length - 1) * share)] ?? 0;
}

/** A box found by its frame. */
export type FoundBox = {
	/** How far the frame's middle is from where it was looked for, in samples. */
	offset: Point;
	/** The share of the box inside its frame that is in ink. */
	ink: number;
	/** … leaving out ink that runs along the frame right beside it, which may be the frame's own. */
	mark: number;
	/** How much of the frame (millimetres along it) has ink right outside of it: strokes going through it. */
	crossed: number;
	/** The part of the box that was read, inside its frame: its outline, in samples. */
	zone: Point[];
};

/**
 * How far in from each side of an outline it is read, its frame's line ending `ends` inside it: a
 * little past the line, a ring the same distance all around.
 */
function insetsOf({ grid, outline, ends }: { grid: InkGrid; outline: Outline; ends: number[] }) {
	const past = samples({ grid, mm: PAST_LINE });
	const [, usual] = [...ends].sort((a, b) => a - b);
	return ends.map((end) => {
		const line = outline.shape === 'round' ? usual : end;
		return Math.max(LEAST_INSET * grid.perMm, line + past);
	});
}

/** How much of the frame along `outline` (samples along it) has ink right outside its `lines`. */
function inkOutside({
	grid,
	inked,
	outline,
	lines
}: {
	grid: InkGrid;
	inked: Uint8Array;
	outline: Outline;
	lines: FrameLine[];
}) {
	const wide = samples({ grid, mm: OUTSIDE_FRAME });
	// paper between the line and what is looked at: the line's own edge, ragged in a coarse picture
	// where it bends, is no stroke
	const gap = samples({ grid, mm: PAST_LINE }) + 1;
	const from = lines.map(({ start }) => start - gap - wide);
	const around = Math.ceil(Math.max(...from.map((depth) => -depth)));
	const longest = Math.ceil(Math.max(outline.halfWidth, outline.halfHeight)) + around;
	const along = sideRows({ depths: 1, lengths: 2 * longest + 1 });
	let crossed = 0;
	for (const { index, side, depth, along: at } of samplesBy({ grid, outline, around })) {
		if (depth < from[side] || depth >= from[side] + wide || !inked[index]) continue;
		const place = { side, depth: 0, along: Math.round(at) + longest };
		if (!along.has(place)) crossed += 1;
		along.note(place, true);
	}
	return crossed;
}

/** The outline of what is read inside `outline`, `insets` in from its sides. */
function zoneOutline({ outline, insets }: { outline: Outline; insets: number[] }): Point[] {
	const { x, y, halfWidth, halfHeight } = outline;
	if (outline.shape === 'square') {
		const [left, right] = [x - halfWidth + insets[LEFT], x + halfWidth - insets[RIGHT]];
		const [top, bottom] = [y - halfHeight + insets[TOP], y + halfHeight - insets[BOTTOM]];
		return [
			{ x: left, y: top },
			{ x: right, y: top },
			{ x: right, y: bottom },
			{ x: left, y: bottom }
		];
	}
	const [inset] = insets;
	const POINTS = 24;
	return Array.from({ length: POINTS }, (_, step) => {
		const angle = (step / POINTS) * 2 * Math.PI;
		return {
			x: x + Math.cos(angle) * (halfWidth - inset),
			y: y + Math.sin(angle) * (halfHeight - inset)
		};
	});
}

/** The ink inside `outline`, `insets` (samples) in from it on each side. */
function inkInside({
	grid,
	outline,
	insets,
	threshold
}: {
	grid: InkGrid;
	outline: Outline;
	insets: number[];
	threshold: number;
}) {
	const { x, y, halfWidth, halfHeight } = outline;
	// in from every side: the closest one alone does not tell in a corner
	const isInside = (sample: { column: number; row: number; depth: number }) =>
		outline.shape === 'round'
			? sample.depth >= insets[LEFT]
			: sample.column >= x - halfWidth + insets[LEFT] &&
				sample.column <= x + halfWidth - insets[RIGHT] &&
				sample.row >= y - halfHeight + insets[TOP] &&
				sample.row <= y + halfHeight - insets[BOTTOM];
	const inside = [...samplesBy({ grid, outline, around: 0 })].filter(isInside);
	// the box's own paper may be a little darker than the paper around it (a highlight printed grey)
	const own = percentile({ values: inside.map(({ index }) => grid.darkness[index]), share: 0.4 });
	const least = threshold + Math.min(MOST_OFF, Math.max(-MOST_OFF, own));
	const beside = samples({ grid, mm: BESIDE_FRAME });
	const longest = Math.ceil(Math.max(outline.halfWidth, outline.halfHeight));
	/**
	 * Where a sample lies by the sides whose frame it is close to (two in a square's corner): right
	 * beside it (`depth` 0) or next to that (1), and where along the side.
	 */
	const bySides = (sample: (typeof inside)[number]) => {
		const [dx, dy] = [sample.column - x, sample.row - y];
		const places =
			outline.shape === 'round'
				? [{ side: sample.side, depth: sample.depth, at: sample.along }]
				: [
						{ side: LEFT, depth: halfWidth + dx, at: dy },
						{ side: RIGHT, depth: halfWidth - dx, at: dy },
						{ side: TOP, depth: halfHeight + dy, at: dx },
						{ side: BOTTOM, depth: halfHeight - dy, at: dx }
					];
		return places
			.map(({ side, depth, at }) => ({
				side,
				depth: Math.floor((depth - insets[side]) / beside),
				along: Math.round(at) + longest
			}))
			.filter(({ depth }) => depth < 2);
	};
	const along = sideRows({ depths: 2, lengths: 2 * longest + 1 });
	const inked = inside.filter(({ index }) => grid.darkness[index] >= least);
	for (const sample of inside) {
		for (const place of bySides(sample)) along.note(place, false);
	}
	for (const sample of inked) {
		for (const place of bySides(sample)) along.note(place, true);
	}
	// Ink right beside the frame that runs along most of a side is a line, as the frame is: the frame's
	// own, come out thicker than it was taken to be. A stroke goes on into the box where it is, such
	// ink does not.
	const lines = SIDES.filter((side) => along.share({ side, depth: 0 }) >= LINE);
	const isOfFrame = (sample: (typeof inside)[number]) =>
		bySides(sample).some(
			(place) =>
				place.depth === 0 && lines.includes(place.side) && !along.isInked({ ...place, depth: 1 })
		);
	const marks = inked.filter((sample) => !isOfFrame(sample));
	const size = Math.max(1, inside.length);
	return { ink: inked.length / size, mark: marks.length / size, size: inside.length };
}

type FindArgs = {
	grid: InkGrid;
	/** Where the frame is expected: its left, top, width and height in samples of `grid`. */
	expected: { x: number; y: number; width: number; height: number };
	/** How far from there it is looked for, in samples. */
	reach: number;
	/** The least dark that counts as ink. */
	threshold: number;
};

/**
 * Which samples of `grid` are in ink, as `inkedOf`: where most of what is around the box is darker
 * than paper (a highlight printed grey), that is none.
 */
function inkOnPaper({ grid, threshold }: { grid: InkGrid; threshold: number }) {
	const around = percentile({ values: Array.from(grid.darkness), share: 0.5 });
	return inkedOf({ grid, threshold: threshold + Math.min(MOST_OFF, Math.max(0, around)) });
}

/** Where the frame is expected, by its middle and half its size. */
const expectedOutline = ({ x, y, width, height }: FindArgs['expected']) => ({
	x: x + width / 2,
	y: y + height / 2,
	halfWidth: width / 2,
	halfHeight: height / 2
});

/**
 * `outline`, which lies about on a frame, moved and sized onto the middle of that frame's line, where
 * its corners are; as it is where no line is told.
 */
function onLine({ grid, inked, outline }: { grid: InkGrid; inked: Uint8Array; outline: Outline }) {
	const lines = frameLines({ grid, inked, outline });
	if (!lines) return outline;
	const edge = onEdge({ outline, lines });
	const [, thick] = lines.map(({ start, end }) => end - start).sort((a, b) => a - b);
	return {
		...edge,
		halfWidth: edge.halfWidth - thick / 2,
		halfHeight: edge.halfHeight - thick / 2
	};
}

/**
 * Whether a frame's line is in ink where its two diagonals cross it, at three of the four places at
 * the least: the corners of a square `outline`, the places halfway between the sides of a round one.
 * A square has none where a ring has them, and a ring none where a square has them.
 */
function hasDiagonals({
	grid,
	near,
	outline
}: {
	grid: InkGrid;
	near: Uint8Array;
	outline: Outline;
}) {
	const out = outline.shape === 'round' ? Math.SQRT1_2 : 1;
	const places = [-1, 1].flatMap((across) =>
		[-1, 1].map((down) => ({
			column: Math.round(outline.x + across * out * outline.halfWidth),
			row: Math.round(outline.y + down * out * outline.halfHeight)
		}))
	);
	const inInk = places.filter(
		({ column, row }) =>
			column >= 0 &&
			row >= 0 &&
			column < grid.columns &&
			row < grid.rows &&
			near[row * grid.columns + column] === 1
	);
	return inInk.length >= 3;
}

/**
 * Where a frame of the size of `expected` lies best in the ink `inked`: a square one, or else a
 * round one; `null` where neither is there. Around a small box the two are a line's width apart
 * along their sides, so where their diagonals cross them tells (`hasDiagonals`), looked for on the
 * frame's line: a square is none to read as a ring.
 */
function fitFrame({
	grid,
	expected,
	reach,
	inked
}: Omit<FindArgs, 'threshold'> & { inked: Uint8Array }): Outline | null {
	const near = nearInk({ grid, inked, reach: samples({ grid, mm: LINE_OFF }) });
	const size = expectedOutline(expected);
	const fitOf = (shape: Shape): Outline | null => {
		const fit = bestFit({ grid, near, inked, expected: { shape, ...size }, reach });
		return fit && { ...size, shape, x: fit.x, y: fit.y };
	};
	for (const shape of ['square', 'round'] as const) {
		const fitted = fitOf(shape);
		const line = fitted && onLine({ grid, inked, outline: fitted });
		if (fitted && line && hasDiagonals({ grid, near, outline: line })) return fitted;
	}
	return null;
}

/** The ink of `grid` a frame's line is looked for in: as dark as a mark, then fainter (`FAINT_LINE`). */
function* lineInks({ grid, threshold }: { grid: InkGrid; threshold: number }) {
	const marks = inkOnPaper({ grid, threshold });
	yield { marks, lines: marks };
	yield { marks, lines: inkOnPaper({ grid, threshold: threshold * FAINT_LINE }) };
}

/**
 * Whether a frame of the size of `expected` lies anywhere up to `reach` samples from it: the form
 * frames its boxes, wherever this one (or the next) has got to.
 */
export function hasFrame({ threshold, ...args }: FindArgs) {
	for (const { lines } of lineInks({ grid: args.grid, threshold })) {
		if (fitFrame({ ...args, inked: lines })) return true;
	}
	return false;
}

/**
 * The box inside the frame that lies about on `fitted`, if its line is there on every side: the
 * line told in the ink `lines`, marks in `marks`.
 */
function boxIn({
	grid,
	lines: inked,
	marks,
	fitted,
	threshold
}: {
	grid: InkGrid;
	lines: Uint8Array;
	marks: Uint8Array;
	fitted: Outline;
	threshold: number;
}) {
	// first onto the frame's outer edge, then how thick its line is
	const rough = frameLines({ grid, inked, outline: fitted });
	if (!rough) return null;
	const outline = onEdge({ outline: fitted, lines: rough });
	const lines = frameLines({ grid, inked, outline, bounded: true });
	if (!lines) return null;
	const insets = insetsOf({ grid, outline, ends: lines.map(({ end }) => end) });
	const { ink, mark, size } = inkInside({ grid, outline, insets, threshold });
	if (size < (LEAST_INSIDE * grid.perMm) ** 2) return null;
	return {
		middle: { x: outline.x, y: outline.y },
		ink,
		mark,
		crossed: inkOutside({ grid, inked: marks, outline, lines }) / grid.perMm,
		zone: zoneOutline({ outline, insets })
	};
}

/**
 * The box whose frame is expected at `expected`, found by that frame up to `reach` samples from
 * there, and the ink inside it. `null` where no frame of the field's size is: the form has none
 * there, something lies on it, or it is farther off.
 */
export function findBox({ threshold, ...args }: FindArgs): FoundBox | null {
	const { grid } = args;
	const expected = expectedOutline(args.expected);
	for (const { lines, marks } of lineInks({ grid, threshold })) {
		const fitted = fitFrame({ ...args, inked: lines });
		const box = fitted && boxIn({ grid, lines, marks, fitted, threshold });
		if (!box) continue;
		const { middle, ...read } = box;
		return { offset: { x: middle.x - expected.x, y: middle.y - expected.y }, ...read };
	}
	return null;
}
