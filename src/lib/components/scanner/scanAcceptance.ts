import { m } from '#lib/paraglide/messages';
import { loadSignedCodeKeys } from '#lib/api/signedCodeKeys';
import { findSheetPageOfCode } from '#lib/components/postal/sheetPageLookup';
import type { SheetPage } from '#lib/documents/guardianSheet';
import {
	looksLikeSignedCode,
	parseSignedCode,
	verifySignedCode,
	type SignedCodeCheck,
	type SignedCodeKind
} from '#lib/signedCode/signedCode';

/** What a scanner takes: the signed codes of its conference it is for, and maybe printed nametags. */
export interface ScanAcceptance {
	conferenceId: string;
	/**
	 * The signed codes it takes: the digital nametag (`live`), a guardian sheet's pages (`print`);
	 * NSA cards (`nsaCard`) are MUNify CHASE's to check.
	 */
	kinds: readonly Exclude<SignedCodeKind, 'certificate'>[];
	/** Whether it takes the barcode of a printed nametag, which is a plain user id, unsigned. */
	printedNametags: boolean;
}

/**
 * What a scan comes to: refused with the reason, or the code to work with - the bare signed code,
 * which the server checks again, or the user id as it was read - and the user it leads to.
 */
export type ScanVerdict =
	| {
			accepted: true;
			code: string;
			userId: string;
			/** The guardian sheet's page a `print` code names. */
			sheetPage?: SheetPage;
	  }
	| { accepted: false; message: string };

/** The two-dimensional formats: what a printed nametag never carries, so they must be signed. */
const SIGNED_FORMATS = ['qr_code', 'data_matrix', 'aztec', 'pdf417'];

const refusals = {
	malformed: m.scanCodeForged,
	unknownKey: m.scanCodeForged,
	forged: m.scanCodeForged,
	expired: m.scanCodeExpired
};

/**
 * What a guardian sheet's page code was looked up to (`findSheetPageOfCode`): the page, `null` for
 * none the caller may see, `'failed'` where the server could not be asked.
 */
export type SheetPageLookup = SheetPage | null | 'failed';

function judgeSigned({
	check,
	sheetPage,
	acceptance
}: {
	check: SignedCodeCheck;
	sheetPage?: SheetPageLookup;
	acceptance: ScanAcceptance;
}): ScanVerdict {
	if (!check.valid) return { accepted: false, message: refusals[check.reason]() };
	const { claims } = check;
	if (claims.kind === 'certificate' || !acceptance.kinds.includes(claims.kind)) {
		return { accepted: false, message: m.scanCodeWrongKind() };
	}
	// a sheet's page names only the sheet: whose it is, the server says
	if (claims.kind === 'print') return judgeSheetPage({ code: check.code, sheetPage, acceptance });
	if (claims.conferenceId !== acceptance.conferenceId) {
		return { accepted: false, message: m.scanCodeOtherConference() };
	}
	return { accepted: true, code: check.code, userId: claims.userId };
}

function judgeSheetPage({
	code,
	sheetPage,
	acceptance
}: {
	code: string;
	sheetPage: SheetPageLookup | undefined;
	acceptance: ScanAcceptance;
}): ScanVerdict {
	if (sheetPage === 'failed') return { accepted: false, message: m.scanSheetPageLookupFailed() };
	if (!sheetPage) return { accepted: false, message: m.scanSheetPageUnknown() };
	if (sheetPage.conferenceId !== acceptance.conferenceId) {
		return { accepted: false, message: m.scanCodeOtherConference() };
	}
	return { accepted: true, code, userId: sheetPage.userId, sheetPage };
}

/**
 * The verdict on a scan, given the check of its signature: `null` when it holds no signed code,
 * `'noKey'` when the keys could not be loaded yet. A code without a signature is taken only as
 * what it can be: a printed nametag's barcode where the scanner takes those, or a person picked or
 * typed in by hand (`format` null, since a hand scanner without a symbology prefix types like a
 * person); a QR code or any other square code without a signature is refused.
 */
export function judgeScan({
	text,
	format,
	check,
	sheetPage,
	acceptance
}: {
	text: string;
	format: string | null;
	check: SignedCodeCheck | 'noKey' | null;
	/** The page a genuine `print` code names, looked up. */
	sheetPage?: SheetPageLookup;
	acceptance: ScanAcceptance;
}): ScanVerdict {
	if (check === 'noKey') return { accepted: false, message: m.scanCodeNoKey() };
	if (check) return judgeSigned({ check, sheetPage, acceptance });
	const unsignedAllowed =
		format === null || (!SIGNED_FORMATS.includes(format) && acceptance.printedNametags);
	if (!unsignedAllowed) return { accepted: false, message: m.scanCodeUnsigned() };
	return { accepted: true, code: text, userId: text };
}

/** Looks up the page a genuine `print` code names, where the scanner takes those. */
async function sheetPageOf({
	check,
	acceptance
}: {
	check: SignedCodeCheck;
	acceptance: ScanAcceptance;
}): Promise<SheetPageLookup | undefined> {
	if (!check.valid || check.claims.kind !== 'print' || !acceptance.kinds.includes('print')) {
		return undefined;
	}
	try {
		return await findSheetPageOfCode(check.code);
	} catch {
		return 'failed';
	}
}

/**
 * Checks a scan in the browser, against the keys kept there, so it works without a network; only
 * whose a guardian sheet's page is the server is asked.
 */
export async function acceptScan({
	text,
	format,
	acceptance
}: {
	text: string;
	format: string | null;
	acceptance: ScanAcceptance;
}): Promise<ScanVerdict> {
	const trimmed = text.trim();
	if (!looksLikeSignedCode(trimmed)) {
		return judgeScan({ text: trimmed, format, check: null, acceptance });
	}
	let check: SignedCodeCheck | 'noKey';
	try {
		check = await verifySignedCode({ text: trimmed, keys: await loadSignedCodeKeys() });
	} catch {
		check = 'noKey';
	}
	const sheetPage = check === 'noKey' ? undefined : await sheetPageOf({ check, acceptance });
	return judgeScan({ text: trimmed, format, check, sheetPage, acceptance });
}

/**
 * The user an accepted nametag code leads to: the holder of a signed one, or the user id it is. A
 * guardian sheet's page names no user (`acceptScan` looks them up).
 */
export function userIdOfCode(code: string) {
	const claims = parseSignedCode(code)?.claims;
	return claims?.kind === 'live' || claims?.kind === 'nsaCard' ? claims.userId : code;
}
