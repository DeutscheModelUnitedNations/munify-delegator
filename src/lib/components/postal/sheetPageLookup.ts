import { client } from '#lib/api/rumbleClient/client';
import type { SheetPage } from '#lib/documents/guardianSheet';

/**
 * Whose guardian sheet page a code names, as the server knows it (`guardianSheetPage`): a page's
 * code names only the sheet and the document. Asked once per code while the page is open, as a
 * stack holds a sheet's page more than once and the answer never changes; a failed question is
 * asked again next time.
 */
const known = new Map<string, Promise<SheetPage | null>>();

async function ask(code: string): Promise<SheetPage | null> {
	const page = await client.query.guardianSheetPage({
		__args: { code },
		userId: true,
		conferenceId: true,
		sheetId: true,
		documentId: true,
		guardianCount: true
	});
	if (!page) return null;
	const { userId, conferenceId, sheetId, documentId, guardianCount } = page;
	return { userId, conferenceId, sheetId, documentId, guardianCount };
}

/** The sheet page `code` (genuine, of kind `print`) names; `null` for none the caller may see. */
export function findSheetPageOfCode(code: string): Promise<SheetPage | null> {
	const asked = known.get(code);
	if (asked) return asked;
	const asking = ask(code);
	known.set(code, asking);
	asking.catch(() => known.delete(code));
	return asking;
}
