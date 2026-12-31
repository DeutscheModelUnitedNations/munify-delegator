import { MIN_MODULE_MM, QUIET_ZONE_MODULES, qrMatrix } from '#lib/helpers/qrSize';

/** Larger modules than on forms, so the code scans easily off a copy of the letter. */
const MODULE_MM = 0.55;
/** Below this a short code would look lost next to the closing. */
const MIN_SIDE_MM = 40;
/** Above this the closing beside it gets cramped; modules then shrink, never below `MIN_MODULE_MM`. */
const MAX_SIDE_MM = 85;

/**
 * A QR code of `text` as an SVG Typst can set, the side it is set at and the width of its white
 * border (quiet zone), both in millimetres.
 */
export function letterQrSvg(text: string) {
	const matrix = qrMatrix({ text, withEmblem: false });
	const side = matrix.size + 2 * QUIET_ZONE_MODULES;
	const modules: string[] = [];
	for (let y = 0; y < matrix.size; y++) {
		for (let x = 0; x < matrix.size; x++) {
			if (matrix.has(x, y)) {
				modules.push(`M${x + QUIET_ZONE_MODULES} ${y + QUIET_ZONE_MODULES}h1v1h-1z`);
			}
		}
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><rect width="${side}" height="${side}" fill="#fff"/><path fill="#000" d="${modules.join('')}"/></svg>`;
	const wanted = Math.min(Math.max(side * MODULE_MM, MIN_SIDE_MM), MAX_SIDE_MM);
	const sideMm = Math.ceil(Math.max(wanted, side * MIN_MODULE_MM) * 2) / 2;
	const quietMm = (sideMm * QUIET_ZONE_MODULES) / side;
	return { svg, sideMm, quietMm };
}
