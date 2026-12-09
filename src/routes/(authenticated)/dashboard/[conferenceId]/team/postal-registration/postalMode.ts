/**
 * The postal registration's tabs: the application documents participants sign (content roles and
 * participant care), and the two ways of taking in scanned guardian documents (participant care
 * only): scanning a stack of pages with the camera, taking in files.
 */
const POSTAL_MODES = ['documents', 'pages', 'files'] as const;
export type PostalMode = (typeof POSTAL_MODES)[number];

const isMode = (value: unknown): value is PostalMode => POSTAL_MODES.some((mode) => mode === value);

/** Whether someone may open a tab: taking in scans is participant care's. */
export const canOpenMode = ({ mode, canScan }: { mode: PostalMode; canScan: boolean }) =>
	mode === 'documents' || canScan;

/**
 * The tab the page shows: the one a link asks for, else the one used last in this browser, else
 * taking in files; the documents for whoever takes in no scans.
 */
export function openingMode({
	requested,
	stored,
	canScan
}: {
	requested: unknown;
	stored: unknown;
	canScan: boolean;
}): PostalMode {
	for (const mode of [requested, stored]) {
		if (isMode(mode) && canOpenMode({ mode, canScan })) return mode;
	}
	return canScan ? 'files' : 'documents';
}
