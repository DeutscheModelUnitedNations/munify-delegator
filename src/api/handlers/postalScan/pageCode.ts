import { findSheetPage } from '#api/handlers/documentSignature/guardianSheetService';
import { verifyCode } from '#api/handlers/signedCode/signedCodeService';
import { checkPageCode, type CheckCode } from '#lib/paperScan/intake/people';

/** Checks a page's code and looks up the guardian sheet's page it names, here on the server. */
export const checkPageCodeHere: CheckCode = (text) =>
	checkPageCode({
		text,
		verify: (code) => verifyCode({ text: code }),
		findPage: findSheetPage
	});
