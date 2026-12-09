import { rgb, type PDFPage } from 'pdf-lib';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { drawAlignmentMarks } from '#lib/paperScan/drawPaper';
import { guardianLines, SHEET_MARKERS } from './guardianSheet';

/**
 * Draws what a scan of a guardian sheet is read by onto a signature page: the alignment marks and
 * each guardian's place/date and signature line of the block whose lines start at `top`, exactly
 * where `./guardianSheet` puts them (the code is drawn by the server, which signs it).
 */
export function drawGuardianSheetLines({
	page,
	guardianCount,
	top
}: {
	page: PDFPage;
	guardianCount: number;
	top: number;
}) {
	const { height } = page.getSize();
	const y = (millimetres: number) => height - millimetres * POINTS_PER_MM;
	drawAlignmentMarks({ page, centers: SHEET_MARKERS });
	for (const line of guardianLines({ count: guardianCount, top })) {
		for (const at of [line.placeDateY, line.signatureY]) {
			page.drawLine({
				start: { x: line.x * POINTS_PER_MM, y: y(at) },
				end: { x: (line.x + line.width) * POINTS_PER_MM, y: y(at) },
				thickness: 0.75,
				color: rgb(0, 0, 0)
			});
		}
	}
}
