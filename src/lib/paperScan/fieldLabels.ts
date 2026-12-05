import { m } from '#lib/paraglide/messages';
import type { PaperField } from './fields';

/** What each field is called in what a scan notes about it. */
export const fieldLabel: Record<PaperField, () => string> = {
	sheetGuardian1PlaceDate: () => m.paperFieldGuardianPlaceDateOf({ number: 1 }),
	sheetGuardian2PlaceDate: () => m.paperFieldGuardianPlaceDateOf({ number: 2 }),
	sheetGuardian1Signature: () => m.paperFieldGuardianSignature({ number: 1 }),
	sheetGuardian2Signature: () => m.paperFieldGuardianSignature({ number: 2 })
};
