import type { PaperField } from './fields';
import type { Point } from './markerGeometry';

/**
 * Where a scan reads a page: its size, where its four alignment marks are, and where its fields
 * are. Every signature page of a guardian sheet has the same (`sheetAreas`), so its code only names
 * the page.
 */

/** A field's box on its page, in millimetres from the top left. */
export type PaperArea = {
	field: PaperField;
	x: number;
	y: number;
	width: number;
	height: number;
};

/** A page's size, its marks' centres and its fields, in millimetres. */
export type PageAreas = {
	page: { width: number; height: number };
	markers: Point[];
	areas: PaperArea[];
};
