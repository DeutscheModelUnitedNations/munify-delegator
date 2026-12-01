import { strToU8, zipSync, type Zippable } from 'fflate';

/** A file of the person going into the archive. */
export interface ArchiveFile {
	fileId: string;
	/** What the file is (`postalScan/scan`). */
	purpose: string;
	fileName: string | null;
	bytes: Uint8Array;
}

/** Where a file lies in the archive: `files/<purpose>/<id>-<name>`, safe as a path on any system. */
export function archivePath(file: Pick<ArchiveFile, 'fileId' | 'purpose' | 'fileName'>) {
	const safe = (part: string) => part.replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 120);
	const name = file.fileName ? `${file.fileId}-${safe(file.fileName)}` : file.fileId;
	const folder = file.purpose.split('/').map(safe).join('/');
	return `files/${folder}/${name}`;
}

/**
 * The export's ZIP: `data.json` (complete and machine-readable, also Art. 20), the readable report
 * and the files. Files and PDF are stored as they are; compressing them again gains nothing.
 */
export function buildArchive({
	data,
	reportName,
	report,
	files
}: {
	data: unknown;
	reportName: string;
	report: Uint8Array;
	files: ArchiveFile[];
}): Uint8Array {
	const entries: Zippable = {
		'data.json': strToU8(JSON.stringify(data, null, 2)),
		[reportName]: [report, { level: 0 }]
	};
	for (const file of files) entries[archivePath(file)] = [file.bytes, { level: 0 }];
	return zipSync(entries, { level: 6 });
}
