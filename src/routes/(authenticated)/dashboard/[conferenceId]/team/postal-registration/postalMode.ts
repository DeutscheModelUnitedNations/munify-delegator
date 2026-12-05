/**
 * The postal registration's two ways of taking in scanned guardian sheets, a tab each: scanning a
 * stack of pages with the camera, taking in files.
 */
const POSTAL_MODES = ['pages', 'files'] as const;
export type PostalMode = (typeof POSTAL_MODES)[number];

const isMode = (value: unknown): value is PostalMode => POSTAL_MODES.some((mode) => mode === value);

/** The tab the page opens on: the one used last in this browser, else taking in files. */
export const openingMode = (stored: unknown): PostalMode => (isMode(stored) ? stored : 'files');
