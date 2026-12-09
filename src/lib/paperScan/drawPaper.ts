import { rgb, type PDFPage } from 'pdf-lib';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { MARKER, type Point } from './markerGeometry';
import { markerCells, MARKER_CELLS } from './markers';

/**
 * The alignment marks (`./markers`) centred at `centers` (millimetres), drawn into a page with pdf-lib
 * (`#lib/documents/guardianSheetDraw`), each on white a cell wider than it, so whatever the page has
 * there does not touch it.
 */
export function drawAlignmentMarks({ page, centers }: { page: PDFPage; centers: Point[] }) {
	const { height } = page.getSize();
	const cell = (MARKER.side / MARKER_CELLS) * POINTS_PER_MM;
	const side = MARKER_CELLS * cell;
	for (const [corner, center] of centers.entries()) {
		const left = center.x * POINTS_PER_MM - side / 2;
		const top = height - center.y * POINTS_PER_MM + side / 2;
		page.drawRectangle({
			x: left - cell,
			y: top - side - cell,
			width: side + 2 * cell,
			height: side + 2 * cell,
			color: rgb(1, 1, 1)
		});
		markerCells(corner).forEach((row, r) => {
			row.forEach((black, c) => {
				if (!black) return;
				// a hair larger, so no seam shows between neighbouring cells
				page.drawRectangle({
					x: left + c * cell,
					y: top - (r + 1) * cell - 0.02,
					width: cell + 0.02,
					height: cell + 0.02,
					color: rgb(0, 0, 0)
				});
			});
		});
	}
}
