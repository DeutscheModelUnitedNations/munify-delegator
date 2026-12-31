/**
 * The path the browser loaded the app with (a scanned QR code, a link in a mail, a typed address),
 * read when the client starts (`hooks.client.ts`): pages opened by links inside the app never
 * change it.
 */
let entryPath = typeof location === 'undefined' ? null : location.pathname;

/** Whether the app was entered at `path`. Says so once: coming back to the page is no new entry. */
export function takeEntry(path: string) {
	if (entryPath !== path) return false;
	entryPath = null;
	return true;
}
