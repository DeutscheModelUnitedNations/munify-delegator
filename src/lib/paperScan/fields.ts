/**
 * The fields a scanned page is read for: the lines of the guardian sheet of the digital documents
 * (`#lib/documents/guardianSheet`), one place/date and one signature line per guardian. The printed
 * code names each field on its page by its code (`./areas`), so a page is read the way it was
 * printed. Codes 1 to 28 were the fields of DMUN's old paper forms and stay unused: an old printed
 * code then reads nothing.
 */
export const PAPER_FIELDS = {
	sheetGuardian1PlaceDate: 29,
	sheetGuardian2PlaceDate: 30,
	sheetGuardian1Signature: 31,
	sheetGuardian2Signature: 32
} as const satisfies Record<string, number>;

export type PaperField = keyof typeof PAPER_FIELDS;

const isPaperField = (name: string): name is PaperField => Object.hasOwn(PAPER_FIELDS, name);

/** The field a printed code names, or `undefined` for a code this version does not know. */
export function fieldOfCode(code: number): PaperField | undefined {
	return Object.keys(PAPER_FIELDS)
		.filter(isPaperField)
		.find((field) => PAPER_FIELDS[field] === code);
}
