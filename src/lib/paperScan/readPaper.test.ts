import { describe, expect, it } from 'vitest';
import {
	areasAsPrinted,
	decodeAreas,
	encodeAreas,
	UNKNOWN_PRINT,
	type PageAreas,
	type PrintedInk
} from './areas';
import { fieldOfCode } from './fields';
import { MARKER_CELLS, markerCells } from './markers';
import { MARKER, type Point } from './markerGeometry';
import { judgeMark, pageZones, perspective, readPaper } from './readPaper';
import type { FoundMarker } from './markers';

const A4 = { width: 210, height: 297 };

/** A page with its marks moved off the corners, as below a banner, and three lines to write on. */
const areas: PageAreas = {
	page: A4,
	markers: [
		{ x: 13, y: 31 },
		{ x: 197, y: 31 },
		{ x: 197, y: 266 },
		{ x: 13, y: 266 }
	],
	areas: [
		{ field: 'sheetGuardian1PlaceDate', x: 30, y: 100, width: 70, height: 12 },
		{ field: 'sheetGuardian1Signature', x: 30, y: 130, width: 70, height: 12 },
		{ field: 'sheetGuardian2Signature', x: 110, y: 130, width: 70, height: 18 }
	]
};

/**
 * A scanned page drawn from scratch: white paper, the markers, the line under each field, and what
 * was written, at `scale` pixels per millimetre and turned upside down if `flipped`.
 */
function scan({
	scale,
	flipped = false,
	ink
}: {
	scale: number;
	flipped?: boolean;
	ink: (pen: (from: Point, to: Point) => void) => void;
}) {
	const width = Math.round(A4.width * scale);
	const height = Math.round(A4.height * scale);
	const data = new Uint8ClampedArray(width * height * 4).fill(255);
	const dot = ({ x, y }: Point, value: number) => {
		const px = Math.round(flipped ? width - 1 - x * scale : x * scale);
		const py = Math.round(flipped ? height - 1 - y * scale : y * scale);
		if (px < 0 || py < 0 || px >= width || py >= height) return;
		const at = (py * width + px) * 4;
		data[at] = data[at + 1] = data[at + 2] = value;
	};
	const fill = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }, value = 0) => {
		for (let my = y; my < y + h; my += 1 / scale / 2)
			for (let mx = x; mx < x + w; mx += 1 / scale / 2) dot({ x: mx, y: my }, value);
	};
	const pen = (from: Point, to: Point) => {
		const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * scale * 2);
		for (let step = 0; step <= steps; step++) {
			const t = step / steps;
			const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
			fill({ x: at.x - 0.2, y: at.y - 0.2, w: 0.4, h: 0.4 }, 70);
		}
	};
	const cell = MARKER.side / MARKER_CELLS;
	for (const [corner, center] of areas.markers.entries()) {
		const cells = markerCells(corner);
		cells.forEach((row, r) =>
			row.forEach((black, c) => {
				if (black)
					fill({
						x: center.x - MARKER.side / 2 + c * cell,
						y: center.y - MARKER.side / 2 + r * cell,
						w: cell,
						h: cell
					});
			})
		);
	}
	for (const { x, y, width: w, height: h } of areas.areas) fill({ x, y: y + h, w, h: 0.25 });
	ink(pen);
	return { width, height, data };
}

/** A signature on the line of the field `index` of `areas`. */
const signature = (pen: (from: Point, to: Point) => void, index: number) => {
	const { x, y, height } = areas.areas[index];
	const middle = y + height / 2 - 1;
	let last = { x: x + 5, y: middle };
	for (let t = 0; t < 60; t++) {
		const next = { x: x + 5 + t * 0.8, y: middle + Math.sin(t * 0.7) * 3 };
		pen(last, next);
		last = next;
	}
};

describe('encodeAreas', () => {
	it('round-trips the page, its marks and its fields to a tenth of a millimetre', () => {
		const odd = { ...areas, areas: [{ ...areas.areas[0], x: 30.04, width: -1 }] };
		expect(decodeAreas(encodeAreas(areas))).toEqual(areas);
		// rounded, and never below nothing
		expect(decodeAreas(encodeAreas(odd))?.areas[0]).toMatchObject({ x: 30, width: 0 });
	});

	it('takes ten numbers for the page and its marks, five a field, and refuses other shapes', () => {
		const values = encodeAreas(areas);
		expect(values).toHaveLength(10 + 3 * 5);
		expect(values.slice(0, 4)).toEqual([2100, 2970, 130, 310]);
		expect(decodeAreas(values.slice(0, 9))).toBeNull();
		expect(decodeAreas(values.slice(0, 12))).toBeNull();
		expect(decodeAreas([0, 0, ...values.slice(2)])).toBeNull();
	});

	it('carries the print in a field, which a version that knows none leaves out', () => {
		const [first, ...rest] = areas.areas;
		const printed = { ...first, printed: { ink: 0.0304 } };
		const values = encodeAreas({ ...areas, areas: [printed, ...rest] });
		expect(values).toHaveLength(10 + 4 * 5);
		expect(decodeAreas(values)?.areas[0].printed).toEqual({ ink: 0.03 });
		expect(
			decodeAreas(values)
				?.areas.slice(1)
				.some((area) => area.printed)
		).toBe(false);
		// the record is one of a field of no known code
		expect(fieldOfCode(values[10 + 3 * 5])).toBeUndefined();
	});

	it("reads the print of an older code, the ink of a box's middle it carried aside", () => {
		const values = [...encodeAreas(areas), 129, 30, 500, 0, 0];
		expect(decodeAreas(values)?.areas[0].printed).toEqual({ ink: 0.03 });
	});

	it("leaves out a field it does not know, the old paper forms' too", () => {
		const values = encodeAreas(areas);
		// the first field's code, the eleventh number
		values[10] = 1;
		expect(decodeAreas(values)?.areas.map((area) => area.field)).toEqual([
			'sheetGuardian1Signature',
			'sheetGuardian2Signature'
		]);
	});
});

describe('perspective', () => {
	it('maps the corners it was given and what lies between them', () => {
		const from = [
			{ x: 0, y: 0 },
			{ x: 10, y: 0 },
			{ x: 10, y: 10 },
			{ x: 0, y: 10 }
		];
		const to = [
			{ x: 100, y: 100 },
			{ x: 0, y: 100 },
			{ x: 0, y: 0 },
			{ x: 100, y: 0 }
		];
		const map = perspective({ from, to });
		expect(map({ x: 10, y: 0 }).x).toBeCloseTo(0);
		expect(map({ x: 5, y: 5 })).toEqual({ x: expect.closeTo(50), y: expect.closeTo(50) });
	});
});

describe('judgeMark', () => {
	it('tells a signature from a speck', () => {
		expect(judgeMark({ ink: 0.02, span: 0.7 })).toBe('yes');
		expect(judgeMark({ ink: 0.02, span: 0.1 })).toBe('unclear');
		expect(judgeMark({ ink: 0.004, span: 0.7 })).toBe('unclear');
		expect(judgeMark({ ink: 0, span: 0 })).toBe('no');
	});
});

describe('readPaper', () => {
	const states = (picture: Parameters<typeof readPaper>[0]['picture']) =>
		readPaper({ picture, areas })?.map(({ state }) => state);

	it('reads a signature, and leaves the lines and a dot out', () => {
		const picture = scan({
			scale: 6,
			ink: (pen) => {
				pen({ x: 60, y: 105 }, { x: 60, y: 105 });
				signature(pen, 1);
			}
		});
		expect(readPaper({ picture, areas })).toEqual([
			{ field: 'sheetGuardian1PlaceDate', state: 'no' },
			{ field: 'sheetGuardian1Signature', state: 'yes' },
			{ field: 'sheetGuardian2Signature', state: 'no' }
		]);
	});

	it('reads a page scanned upside down', () => {
		const picture = scan({ scale: 5, flipped: true, ink: (pen) => signature(pen, 2) });
		expect(states(picture)).toEqual(['no', 'no', 'yes']);
	});

	it('reads nothing without three markers', () => {
		const picture = scan({ scale: 4, ink: () => undefined });
		// paper over the bottom marks
		const cut = Math.round(255 * 4);
		picture.data.fill(255, cut * picture.width * 4);
		expect(readPaper({ picture, areas })).toBeNull();
	});
});

describe('judgeMark against the print in a field', () => {
	const line = (ink: number, printed?: { ink: number }) => judgeMark({ ink, span: 1, printed });

	it('takes only clearly more than the print for writing', () => {
		expect(line(0.02)).toBe('yes');
		expect(line(0.02, { ink: 0.02 })).toBe('unclear');
		expect(line(0.06, { ink: 0.02 })).toBe('yes');
		// unmeasured: a person, whatever is there
		expect(line(0.5, UNKNOWN_PRINT)).toBe('unclear');
	});

	it('never makes writing of what is none without it', () => {
		for (const printed of [{ ink: 0.5 }, { ink: 0 }]) {
			expect(line(0.001, printed)).toBe('no');
		}
		expect(line(0.004, { ink: 0.5 })).toBe('unclear');
	});
});

describe('areasAsPrinted', () => {
	const [, , signature] = areas.areas;
	const printed = (print: Omit<PrintedInk, 'field'>) =>
		areasAsPrinted({
			areas: [signature],
			printedInk: [{ field: signature.field, ...print }]
		})[0];

	it("cuts a field to where it is clear of the sheet's lines, and carries its print", () => {
		expect(printed({ ink: 0, clear: { top: 1, bottom: 6 } })).toEqual({
			...signature,
			y: signature.y + 1,
			height: 5
		});
		expect(printed({ ink: 0.2 }).printed).toEqual({ ink: 0.2 });
	});

	it('leaves a field said to be clear where it cannot be to a person', () => {
		for (const clear of [
			{ top: 0, bottom: signature.height + 1 },
			{ top: -1, bottom: 6 },
			{ top: 6, bottom: 1 },
			// no room to write: what would be read lies outside of it
			{ top: 0, bottom: 0.1 },
			{ top: 1, bottom: 5.9 }
		]) {
			expect(printed({ ink: 0, clear })).toEqual({ ...signature, printed: UNKNOWN_PRINT });
		}
	});

	it('leaves a page nobody measured to a person', () => {
		expect(areasAsPrinted({ areas: [signature], printedInk: undefined })[0].printed).toEqual(
			UNKNOWN_PRINT
		);
	});
});

describe('pageZones', () => {
	/** The markers found where a page lies at `scale` pixels per millimetre, `corners` of them. */
	const foundAt = ({ scale, corners }: { scale: number; corners: number[] }): FoundMarker[] =>
		corners.map((corner) => {
			const { x, y } = areas.markers[corner];
			const half = MARKER.side / 2;
			return {
				corner,
				wrongBits: 0,
				corners: [
					{ x: x - half, y: y - half },
					{ x: x + half, y: y - half },
					{ x: x + half, y: y + half },
					{ x: x - half, y: y + half }
				].map((point) => ({ x: point.x * scale, y: point.y * scale }))
			};
		});

	it('places each field where it is read: above its line', () => {
		const zones = pageZones({ areas, located: foundAt({ scale: 4, corners: [0, 1, 2, 3] }) });
		expect(zones?.map(({ field }) => field)).toEqual(areas.areas.map(({ field }) => field));
		const [first, , last] = zones ?? [];
		first.corners.forEach((point, index) => {
			const expected = [
				{ x: 31, y: 100.5 },
				{ x: 99, y: 100.5 },
				{ x: 99, y: 110 },
				{ x: 31, y: 110 }
			][index];
			expect(point.x).toBeCloseTo(expected.x * 4);
			expect(point.y).toBeCloseTo(expected.y * 4);
		});
		expect(last.corners[2].y).toBeCloseTo((130 + 18 - 2) * 4);
	});

	it('aligns on three markers, a thumb on the fourth', () => {
		expect(pageZones({ areas, located: foundAt({ scale: 3, corners: [0, 1, 3] }) })).toHaveLength(
			3
		);
	});

	it('places nothing where too few markers tell how the page lies', () => {
		expect(pageZones({ areas, located: foundAt({ scale: 3, corners: [0, 2] }) })).toBeNull();
	});
});
