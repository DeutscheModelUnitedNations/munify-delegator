import { findSheetPage } from '#api/handlers/documentSignature/guardianSheetService';
import { verifyCode } from '#api/handlers/signedCode/signedCodeService';
import type { SheetPage } from '#lib/documents/guardianSheet';
import { checkPageCode, type CheckCode } from '#lib/paperScan/intake/people';

/** Checks a page's code and looks up the guardian sheet's page it names, here on the server. */
export const checkPageCodeHere: CheckCode = (text) =>
	checkPageCode({
		text,
		verify: (code) => verifyCode({ text: code }),
		findPage: findSheetPage
	});

/**
 * The guardian sheet's page a code names, for a caller who may see it: null for a code that is
 * forged, of another kind or of a sheet gone, and where `mayLookUp` refuses the page's conference.
 */
export async function sheetPageForCaller({
	code,
	check = checkPageCodeHere,
	mayLookUp
}: {
	code: string;
	check?: CheckCode;
	mayLookUp: (conferenceId: string) => Promise<boolean>;
}): Promise<SheetPage | null> {
	const checked = await check(code);
	const page = checked?.valid ? checked.page : null;
	if (!page) return null;
	return (await mayLookUp(page.conferenceId)) ? page : null;
}
