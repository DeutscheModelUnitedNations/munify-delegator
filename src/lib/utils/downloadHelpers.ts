import { stringify } from 'csv-stringify/browser/esm/sync';
import { csvSettings, type CsvEncoding, type CsvDelimiter } from '#lib/state/csvSettings';

/**
 * Rows as CSV text. A cell that a spreadsheet would run as a formula (starting with `=`, `+`, `-`,
 * `@`, …) gets a leading `'`: exports hold what participants typed (CSV injection).
 */
export function csvText({
	rows,
	delimiter
}: {
	rows: (string | null | undefined)[][];
	delimiter: string;
}) {
	return stringify(rows, { delimiter, escape_formulas: true });
}

// UTF-8 BOM for Excel compatibility
const UTF8_BOM = '\uFEFF';

/**
 * Encodes CSV content with the specified encoding
 */
const encodeContent = ({ content, encoding }: { content: string; encoding: CsvEncoding }): Blob => {
	switch (encoding) {
		case 'utf-8-bom':
			return new Blob([UTF8_BOM + content], { type: 'text/csv;charset=utf-8' });
		case 'iso-8859-1': {
			// Properly encode to ISO-8859-1 by mapping each character to a single byte
			const uint8Array = new Uint8Array(content.length);
			for (let i = 0; i < content.length; i++) {
				const charCode = content.charCodeAt(i);
				// ISO-8859-1 only supports code points 0-255, replace others with '?'
				uint8Array[i] = charCode <= 0xff ? charCode : 0x3f;
			}
			return new Blob([uint8Array], { type: 'text/csv;charset=iso-8859-1' });
		}
		case 'utf-8':
		default:
			return new Blob([content], { type: 'text/csv;charset=utf-8' });
	}
};

/**
 * Downloads data as a CSV file using the stored settings, unless the file's reader dictates its
 * delimiter or encoding (the badge generator reads comma-separated UTF-8 only).
 */
export const downloadCSV = ({
	header,
	data,
	filename,
	overrideDelimiter,
	overrideEncoding
}: {
	header: string[];
	data: string[][];
	filename: string;
	overrideDelimiter?: CsvDelimiter;
	overrideEncoding?: CsvEncoding;
}): void => {
	const settings = csvSettings.current;
	const delimiter = overrideDelimiter ?? settings.delimiter;

	const csv = [header, ...data];
	const csvContent = csvText({ rows: csv, delimiter });
	const blob = encodeContent({
		content: csvContent,
		encoding: overrideEncoding ?? settings.encoding
	});
	triggerDownload({ blob, filename });
};

/**
 * Downloads data as a JSON file
 */
export const downloadJSON = ({ data, filename }: { data: object; filename: string }): void => {
	const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
	triggerDownload({ blob, filename });
};

/**
 * Downloads generated PDF bytes as a file
 */
export const downloadPDF = ({ bytes, filename }: { bytes: Uint8Array; filename: string }): void => {
	triggerDownload({
		blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
		filename
	});
};

/**
 * Downloads a stored document, from its URL, under the given file name
 */
export const downloadFromURL = async ({
	url,
	filename
}: {
	url: string;
	filename: string;
}): Promise<void> => {
	triggerDownload({ blob: await (await fetch(url)).blob(), filename });
};

/**
 * Triggers a browser download for a blob. The object URL is revoked a second later, once the
 * click has handed the file over (revoking at once can cancel the download in some browsers).
 */
export const triggerDownload = ({ blob, filename }: { blob: Blob; filename: string }): void => {
	const url = URL.createObjectURL(blob);
	try {
		const a = document.createElement('a');
		a.href = url;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		a.remove();
	} finally {
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
};
