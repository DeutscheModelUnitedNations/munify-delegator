import { describe, expect, it } from 'vitest';
import { findBox, type InkGrid } from './boxFrame';
import type { Point } from './markerGeometry';

const PER_MM = 12;
/** The part of a page looked at, in millimetres: a 2.6 mm box in its middle, 4 mm around it. */
const SIDE = 10.6;
const BOX = { x: 4, y: 4, width: 2.6, height: 2.6 };
const INK = 0.8;

/** A part of a page drawn from scratch, in millimetres: paper, with what `draw` puts on it. */
function page(draw: (pen: ReturnType<typeof penOn>) => void, paper = 0): InkGrid {
	const size = Math.round(SIDE * PER_MM);
	const grid = {
		columns: size,
		rows: size,
		perMm: PER_MM,
		darkness: new Float32Array(size * size).fill(paper)
	};
	draw(penOn(grid));
	return grid;
}

function penOn(grid: InkGrid) {
	const fill = ({ x, y, width, height }: typeof BOX, darkness = INK) => {
		for (let row = Math.round(y * PER_MM); row < Math.round((y + height) * PER_MM); row++) {
			for (
				let column = Math.round(x * PER_MM);
				column < Math.round((x + width) * PER_MM);
				column++
			) {
				if (row < 0 || column < 0 || row >= grid.rows || column >= grid.columns) continue;
				grid.darkness[row * grid.columns + column] = darkness;
			}
		}
	};
	const stroke = (from: Point, to: Point, width = 0.35) => {
		const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * PER_MM * 2);
		for (let step = 0; step <= steps; step++) {
			const at = {
				x: from.x + ((to.x - from.x) * step) / steps,
				y: from.y + ((to.y - from.y) * step) / steps
			};
			fill({ x: at.x - width / 2, y: at.y - width / 2, width, height: width });
		}
	};
	return {
		fill,
		stroke,
		/** A square frame, its line `thick` millimetres, on the outline of `box`. */
		frame({ x, y, width, height }: typeof BOX, thick = 0.25) {
			fill({ x, y, width, height: thick });
			fill({ x, y: y + height - thick, width, height: thick });
			fill({ x, y, width: thick, height });
			fill({ x: x + width - thick, y, width: thick, height });
		},
		/** A ring, its line `thick` millimetres, inside the outline of `box`. */
		ring({ x, y, width, height }: typeof BOX, thick = 0.25) {
			const radius = width / 2 - thick / 2;
			for (let step = 0; step < 720; step++) {
				const angle = (step / 720) * 2 * Math.PI;
				const at = {
					x: x + width / 2 + Math.cos(angle) * radius,
					y: y + height / 2 + Math.sin(angle) * radius
				};
				fill({ x: at.x - thick / 2, y: at.y - thick / 2, width: thick, height: thick });
			}
		}
	};
}

const inSamples = ({ x, y, width, height }: typeof BOX) => ({
	x: x * PER_MM - 0.5,
	y: y * PER_MM - 0.5,
	width: width * PER_MM,
	height: height * PER_MM
});

const find = (grid: InkGrid, expected = BOX) =>
	findBox({ grid, expected: inSamples(expected), reach: 3 * PER_MM, threshold: 0.18 });

const moved = ({ x, y }: Point) => ({ ...BOX, x: BOX.x + x, y: BOX.y + y });

describe('findBox', () => {
	it('finds an empty box where it is expected, and nothing in it', () => {
		const found = find(page((pen) => pen.frame(BOX)));
		expect(found).toMatchObject({ ink: 0, mark: 0, crossed: 0 });
		expect(Math.hypot(found?.offset.x ?? 9, found?.offset.y ?? 9)).toBeLessThan(1);
		// read inside the frame's line, and most of what is inside
		for (const { x, y } of found?.zone ?? []) {
			expect(x / PER_MM).toBeGreaterThan(BOX.x + 0.25);
			expect(x / PER_MM).toBeLessThan(BOX.x + BOX.width - 0.25);
			expect(y / PER_MM).toBeGreaterThan(BOX.y + 0.25);
			expect(y / PER_MM).toBeLessThan(BOX.y + BOX.height - 0.25);
		}
		const [topLeft, , bottomRight] = found?.zone ?? [];
		expect((bottomRight.x - topLeft.x) / PER_MM).toBeGreaterThan(1.6);
	});

	it.each([
		{ x: 1.4, y: -1 },
		{ x: -2.2, y: 0.6 },
		{ x: 0.3, y: 2.5 }
	])('finds a box that lies $x / $y mm off, and reads it there', (off) => {
		const at = moved(off);
		const found = find(
			page((pen) => {
				pen.frame(at);
				pen.stroke({ x: at.x + 0.7, y: at.y + 0.7 }, { x: at.x + 1.9, y: at.y + 1.9 });
			})
		);
		expect(found?.offset.x ?? 99).toBeCloseTo(off.x * PER_MM, 0);
		expect(found?.offset.y ?? 99).toBeCloseTo(off.y * PER_MM, 0);
		expect(found?.mark).toBeGreaterThan(0.08);
		expect(find(page((pen) => pen.frame(at)))).toMatchObject({ ink: 0, mark: 0 });
	});

	it('takes a square with a thick line for a square, wherever it lies', () => {
		// along its sides a ring of its size lies in the ink of such a frame as well: its corners tell
		for (const off of [
			{ x: 0, y: 0 },
			{ x: 1.4, y: 1.4 },
			{ x: -2, y: 1.7 }
		]) {
			const found = find(page((pen) => pen.frame(moved(off), 0.4)));
			expect(found).toMatchObject({ ink: 0, mark: 0, crossed: 0 });
			expect(found?.zone).toHaveLength(4);
			expect(found?.offset.x ?? 99).toBeCloseTo(off.x * PER_MM, 0);
		}
	});

	it('finds no box beyond its reach, nor where no frame is', () => {
		expect(find(page((pen) => pen.frame(moved({ x: 3.6, y: 0 }))))).toBeNull();
		expect(find(page(() => undefined))).toBeNull();
		// a cross alone, and a frame half as large
		expect(
			find(
				page((pen) => {
					pen.stroke({ x: 4, y: 4 }, { x: 6.6, y: 6.6 });
					pen.stroke({ x: 6.6, y: 4 }, { x: 4, y: 6.6 });
				})
			)
		).toBeNull();
		expect(find(page((pen) => pen.frame({ x: 4.6, y: 4.6, width: 1.3, height: 1.3 })))).toBeNull();
	});

	it('finds a round box, and not a square one in its place', () => {
		const round = { x: 3.5, y: 3.5, width: 3.7, height: 3.7 };
		// a ring as large as the square box is none of the round one's size
		expect(
			find(
				page((pen) => pen.ring(BOX)),
				round
			)
		).toBeNull();
		const ring = { ...round, x: round.x + 0.9, y: round.y - 0.7 };
		const there = find(
			page((pen) => pen.ring(ring)),
			round
		);
		expect(there).toMatchObject({ ink: 0, mark: 0, crossed: 0 });
		expect(there?.offset.x ?? 99).toBeCloseTo(0.9 * PER_MM, 0);
		expect(there?.zone.length).toBeGreaterThan(4);
	});

	it('reads a tick that goes through the frame beside the middle of the box', () => {
		const found = find(
			page((pen) => {
				pen.frame(BOX);
				pen.stroke({ x: 4.3, y: 5.6 }, { x: 5, y: 6.2 });
				pen.stroke({ x: 5, y: 6.2 }, { x: 7.5, y: 4.8 });
			})
		);
		expect(found?.mark).toBeGreaterThan(0.08);
		expect(found?.crossed).toBeGreaterThan(0.25);
	});

	it('reads inside a frame whose line is thicker on one side', () => {
		const found = find(
			page((pen) => {
				pen.frame(BOX);
				pen.fill({ x: BOX.x + 0.25, y: BOX.y, width: 0.1, height: BOX.height });
			})
		);
		expect(found).toMatchObject({ ink: 0, mark: 0 });
		const [topLeft] = found?.zone ?? [];
		expect(topLeft.x / PER_MM).toBeGreaterThan(BOX.x + 0.35);
	});

	it('takes ink along the frame right beside it for the frame, a stroke into the box for a mark', () => {
		// a second line right inside the frame's, as a frame scanned twice or a shadow of it
		const doubled = find(
			page((pen) => {
				pen.frame(BOX);
				pen.fill({ x: BOX.x + 0.42, y: BOX.y + 0.3, width: 0.15, height: BOX.height - 0.6 });
			})
		);
		expect(doubled?.ink).toBeGreaterThan(0.02);
		expect(doubled?.mark).toBe(0);
		const stroked = find(
			page((pen) => {
				pen.frame(BOX);
				pen.stroke({ x: 4.3, y: 5.3 }, { x: 5.6, y: 5.3 });
			})
		);
		expect(stroked?.mark).toBeGreaterThan(0.08);
		expect(stroked?.crossed).toBe(0);
	});

	it("is not misled by a tick's strokes meeting right above the frame", () => {
		const found = find(
			page((pen) => {
				pen.frame(BOX);
				pen.stroke({ x: 4.4, y: 5.3 }, { x: 5.2, y: 6.25 });
				pen.stroke({ x: 5.2, y: 6.25 }, { x: 6.2, y: 5.1 });
			})
		);
		expect(found?.mark).toBeGreaterThan(0.04);
	});

	it('reads a box on a ground darker than the paper around it', () => {
		const grey = (pen: ReturnType<typeof penOn>) =>
			pen.fill({ x: 3.5, y: 0, width: SIDE, height: SIDE }, 0.12);
		const empty = find(
			page((pen) => {
				grey(pen);
				pen.frame(BOX);
			})
		);
		expect(empty).toMatchObject({ ink: 0, mark: 0, crossed: 0 });
		const ticked = find(
			page((pen) => {
				grey(pen);
				pen.frame(BOX);
				pen.stroke({ x: 4.5, y: 4.5 }, { x: 6.1, y: 6.1 });
			})
		);
		expect(ticked?.mark).toBeGreaterThan(0.08);
	});
});
