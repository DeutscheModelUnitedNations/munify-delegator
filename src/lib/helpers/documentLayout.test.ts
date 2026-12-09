import { describe, expect, test } from 'vitest';
import {
	DOCUMENT_ELEMENTS,
	LAYOUT_DOCUMENTS,
	boxInPoints,
	dragPlacement,
	defaultLayout,
	documentLayoutSchema,
	elementsByShape,
	elementsOf,
	insertionsOf,
	isHidden,
	minSquareSize,
	movePlacement,
	pageMargin,
	placementRect,
	POINTS_PER_MM,
	resizePlacement,
	resizeText,
	resolveDocumentLayout,
	squareInPoints,
	textInPoints,
	withHidden,
	withMinimumSizes
} from './documentLayout';

const LANDSCAPE = 842 / 595;

describe('the page margin', () => {
	const portrait = pageMargin({ width: 595, height: 842 });

	test('keeps a moved box, code or text 10 mm off every edge', () => {
		const box = { x: 0.5, y: 0.5, width: 0.2, height: 0.1 };
		expect(
			movePlacement({ shape: 'box', start: box, dx: -1, dy: -1, aspect: 1, margin: portrait })
		).toMatchObject({ x: portrait.x, y: portrait.y });
		const far = movePlacement({
			shape: 'box',
			start: box,
			dx: 1,
			dy: 1,
			aspect: 1,
			margin: portrait
		});
		expect(far.x + far.width).toBeCloseTo(1 - portrait.x);
		expect(far.y + far.height).toBeCloseTo(1 - portrait.y);
		const text = { x: 0.5, y: 0.5, size: 12 };
		expect(
			movePlacement({ shape: 'text', start: text, dx: 1, dy: -1, aspect: 1, margin: portrait })
		).toMatchObject({ x: 1 - portrait.x, y: portrait.y });
		expect(portrait.x * 595).toBeCloseTo(10 * POINTS_PER_MM);
	});

	test('stops a resize at the margin', () => {
		const box = { x: 0.5, y: 0.5, width: 0.1, height: 0.05 };
		const grown = resizePlacement({
			shape: 'box',
			start: box,
			dx: 1,
			dy: 1,
			aspect: 595 / 842,
			margin: portrait
		});
		expect(grown.x + grown.width).toBeCloseTo(1 - portrait.x);
		expect(grown.y + grown.height).toBeCloseTo(1 - portrait.y);
	});

	test('every default already keeps it', () => {
		const aspect = 595 / 842;
		const margin = pageMargin({ width: 595, height: 842 });
		for (const document of LAYOUT_DOCUMENTS) {
			const layout = defaultLayout(document);
			for (const { id, spec } of elementsOf(document)) {
				const rect = placementRect({ shape: spec.shape, placement: layout[id], aspect });
				const where = `${document}.${id}`;
				expect(rect.x, where).toBeGreaterThanOrEqual(margin.x - 1e-9);
				expect(rect.y, where).toBeGreaterThanOrEqual(margin.y - 1e-9);
				expect(rect.x + rect.width, where).toBeLessThanOrEqual(1 - margin.x + 1e-9);
				expect(rect.y + rect.height, where).toBeLessThanOrEqual(1 - margin.y + 1e-9);
			}
		}
	});
});

describe('the certificate layout', () => {
	test('is the one document listed, and its defaults pass its own schema', () => {
		expect([...LAYOUT_DOCUMENTS]).toEqual(Object.keys(DOCUMENT_ELEMENTS));
		expect(
			documentLayoutSchema('certificate').safeParse(defaultLayout('certificate')).success
		).toBe(true);
	});

	test('the defaults put things where the generator always did, on portrait A4', () => {
		const certificate = defaultLayout('certificate');
		const name = textInPoints({ placement: certificate.name, width: 595, height: 842 });
		expect(name.baseline).toBeCloseTo(842 - 215);
		expect(name.size).toBe(18);
		const qr = squareInPoints({ placement: certificate.qr, width: 595, height: 842 });
		expect(qr.side / POINTS_PER_MM).toBeCloseTo(36);
		expect(qr.left + qr.side).toBeCloseTo(595 - 48);
		expect(qr.bottom).toBeCloseTo(48);
	});

	test('resolving takes what was placed, element by element, and defaults the rest', () => {
		const placed = { x: 0.1, y: 0.2, size: 20 };
		const layout = resolveDocumentLayout({
			document: 'certificate',
			// layouts of the paper forms stored before stay unread
			stored: { certificate: { name: placed, qr: { x: 5 } }, contract: { name: placed } }
		});
		expect(layout.name).toEqual(placed);
		expect(layout.qr).toEqual(defaultLayout('certificate').qr);
		expect(resolveDocumentLayout({ document: 'certificate', stored: null })).toEqual(
			defaultLayout('certificate')
		);
	});

	test('moving keeps elements on the page, by their shape', () => {
		const { qr, sessions, name } = defaultLayout('certificate');
		const moved = movePlacement({ shape: 'square', start: qr, dx: 1, dy: 1, aspect: LANDSCAPE });
		expect(moved.x + moved.size).toBeCloseTo(1);
		expect(moved.y + moved.size * LANDSCAPE).toBeCloseTo(1);
		expect(
			movePlacement({ shape: 'box', start: sessions, dx: -1, dy: -1, aspect: LANDSCAPE })
		).toMatchObject({ x: 0, y: 0 });
		expect(
			movePlacement({ shape: 'text', start: name, dx: 0.1, dy: 0, aspect: LANDSCAPE }).x
		).toBeCloseTo(0.6);
	});

	test('resizing keeps a minimum, the page edge and a square code; texts change font size', () => {
		const { qr, sessions, name } = defaultLayout('certificate');
		expect(
			resizePlacement({ shape: 'box', start: sessions, dx: -1, dy: -1, aspect: LANDSCAPE }).width
		).toBeCloseTo(0.04);
		const huge = resizePlacement({ shape: 'square', start: qr, dx: 1, dy: 1, aspect: LANDSCAPE });
		expect(huge.x + huge.size).toBeLessThanOrEqual(1 + 1e-9);
		expect(huge.y + huge.size * LANDSCAPE).toBeLessThanOrEqual(1 + 1e-9);
		expect(
			resizePlacement({ shape: 'text', start: name, dx: 1, dy: 1, aspect: LANDSCAPE })
		).toEqual(name);
		const drag = { shape: 'box', start: sessions, dx: 0.1, dy: 0, aspect: LANDSCAPE } as const;
		expect(dragPlacement({ ...drag, resize: true }).width).toBeCloseTo(0.6);
		expect(dragPlacement({ ...drag, resize: false }).x).toBeCloseTo(0.3);
		expect(resizeText({ start: name, step: 100 }).size).toBe(72);
		expect(boxInPoints({ placement: sessions, width: 842, height: 595 }).top).toBeGreaterThan(
			boxInPoints({ placement: sessions, width: 842, height: 595 }).bottom
		);
	});

	test('the code is at least its minimum: by default, resized, shown and saved', () => {
		const { qr } = defaultLayout('certificate');
		const minSide = DOCUMENT_ELEMENTS.certificate.qr.minSide;
		const minSize = minSquareSize({ minSide, pageWidth: 595 });
		expect(qr.size).toBeGreaterThanOrEqual(minSize - 1e-9);
		const shrunk = resizePlacement({
			shape: 'square',
			start: qr,
			dx: -1,
			dy: -1,
			aspect: 595 / 842,
			minSize
		});
		expect(shrunk.size).toBeCloseTo(minSize);

		const layout = { ...defaultLayout('certificate'), qr: { ...qr, size: 0.01 } };
		const grown = withMinimumSizes({ document: 'certificate', layout, pageWidth: 595 });
		expect(grown.qr).toEqual({ ...qr, size: minSize });
		expect(grown.name).toBe(layout.name);
		const fine = defaultLayout('certificate');
		expect(withMinimumSizes({ document: 'certificate', layout: fine, pageWidth: 595 })).toBe(fine);
	});

	test('a code on a page too small for its minimum takes the whole width', () => {
		expect(minSquareSize({ minSide: 25, pageWidth: 50 })).toBe(1);
	});
});

describe('elementsByShape', () => {
	test('splits a certificate into its name, its list of sessions and its code', () => {
		const { texts, boxes, squares } = elementsByShape({
			elements: elementsOf('certificate'),
			layout: defaultLayout('certificate')
		});
		expect(texts.map(({ id, align }) => [id, align])).toEqual([['name', 'center']]);
		expect(boxes.map(({ id, list }) => [id, list])).toEqual([['sessions', true]]);
		expect(squares.map(({ id, caption }) => [id, caption])).toEqual([['qr', 'above']]);
	});

	test('leaves out an element without a placement, or with one of another shape', () => {
		const layout = defaultLayout('certificate');
		const { texts, boxes, squares } = elementsByShape({
			elements: elementsOf('certificate'),
			layout: { name: layout.sessions, qr: layout.qr }
		});
		expect(texts).toEqual([]);
		expect(boxes).toEqual([]);
		expect(squares.map(({ id }) => id)).toEqual(['qr']);
	});
});

describe('placementRect', () => {
	test("is a text's baseline start, a code's square and a box as placed", () => {
		const aspect = 595 / 842;
		const { name, qr, sessions } = defaultLayout('certificate');
		expect(placementRect({ shape: 'text', placement: name, aspect })).toEqual({
			x: name.x,
			y: name.y,
			width: 0,
			height: 0
		});
		expect(placementRect({ shape: 'square', placement: qr, aspect }).height).toBeCloseTo(
			qr.size * aspect
		);
		expect(placementRect({ shape: 'box', placement: sessions, aspect })).toEqual(sessions);
	});
});

describe('switching insertions off', () => {
	const layout = defaultLayout('certificate');
	const elements = elementsOf('certificate');
	const off = { ...layout, sessions: withHidden({ placement: layout.sessions, hidden: true }) };

	test('offers what is put in to be read, not the code', () => {
		expect(insertionsOf({ elements, layout })).toEqual([
			{ id: 'name', shown: true },
			{ id: 'sessions', shown: true }
		]);
	});

	test('leaves the element out, keeping its place', () => {
		expect(elementsByShape({ elements, layout: off }).boxes).toEqual([]);
		expect(off.sessions).toMatchObject({ x: layout.sessions.x, y: layout.sessions.y });
		expect(withHidden({ placement: off.sessions, hidden: false })).toEqual(layout.sessions);
	});

	test('is stored and read again, also after a move', () => {
		const moved = movePlacement({
			shape: 'box',
			start: off.sessions,
			dx: 0.1,
			dy: 0,
			aspect: 0.7
		});
		const stored = documentLayoutSchema('certificate').parse({ ...off, sessions: moved });
		const read = resolveDocumentLayout({
			document: 'certificate',
			stored: { certificate: JSON.parse(JSON.stringify(stored)) }
		});
		expect(isHidden(read.sessions)).toBe(true);
		expect(isHidden(read.name)).toBe(false);
	});
});
