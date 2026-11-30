import { rgb } from 'pdf-lib';

/**
 * What the PDFs the browser builds share of the corporate design, kept apart from their fonts:
 * code that only draws (the QR codes, `pdfQr`) runs in Node too, the e2e suite among it, where the
 * fonts (`pdfTextFont`, fetched by URL) cannot be loaded.
 */

// the corporate colours (the dmun daisyUI theme)
export const PRIMARY = rgb(1 / 255, 84 / 255, 143 / 255);
export const NEUTRAL = rgb(27 / 255, 24 / 255, 55 / 255);
export const MUTED = rgb(109 / 255, 147 / 255, 146 / 255);
export const WHITE = rgb(1, 1, 1);

/** A rectangle with rounded corners, which pdf-lib can only draw as a path. */
export function roundedRectPath({
	width,
	height,
	radius
}: {
	width: number;
	height: number;
	radius: number;
}) {
	return [
		`M ${radius} 0`,
		`L ${width - radius} 0`,
		`Q ${width} 0 ${width} ${radius}`,
		`L ${width} ${height - radius}`,
		`Q ${width} ${height} ${width - radius} ${height}`,
		`L ${radius} ${height}`,
		`Q 0 ${height} 0 ${height - radius}`,
		`L 0 ${radius}`,
		`Q 0 0 ${radius} 0`,
		'Z'
	].join(' ');
}
