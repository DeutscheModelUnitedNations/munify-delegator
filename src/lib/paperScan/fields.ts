/**
 * The fields a scanned page is read for: the lines of the guardian sheet of the digital documents
 * (`#lib/documents/guardianSheet`), one place/date and one signature line per guardian. The numbers
 * are what printed codes once named the fields by; 1 to 28 were DMUN's old paper forms.
 */
export const PAPER_FIELDS = {
	sheetGuardian1PlaceDate: 29,
	sheetGuardian2PlaceDate: 30,
	sheetGuardian1Signature: 31,
	sheetGuardian2Signature: 32
} as const satisfies Record<string, number>;

export type PaperField = keyof typeof PAPER_FIELDS;
