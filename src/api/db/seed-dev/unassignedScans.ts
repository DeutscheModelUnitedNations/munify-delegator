import type * as schema from '../schema';
import type { DevAccountSub } from '../seed-data/devAccounts';
import type { SeedBatch } from './batch';
import { addSeedFile } from './files';
import { seedConferenceId } from './plans';
import { blurredPhoto, extraPage } from './postalScans';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The pages a scanner delivered that came to nobody, in its owner's queue on their profile: one for each
 * reason, of two deliveries, one about to be removed. The files lie where the queue stores split pages
 * (under the owner, not a conference).
 */
export async function addUnassignedScans(batch: SeedBatch) {
	const userId: DevAccountSub = 'dev-team-care';
	const queue = ({
		file,
		daysAgo,
		...page
	}: {
		file: { bytes: Uint8Array; mimeType: string; fileName: string };
		daysAgo: number;
	} & Pick<
		typeof schema.unassignedScan.$inferInsert,
		'fileName' | 'page' | 'reason' | 'conferenceId' | 'accessName'
	>) => {
		const fileId = addSeedFile({
			batch,
			file: { ...file, userId, kind: 'postalScan', field: 'scan' }
		});
		const at = new Date(Date.now() - daysAgo * DAY_MS);
		batch.unassignedScan.push({ ...page, userId, fileId, createdAt: at, updatedAt: at });
	};
	const pdf = async (fileName: string, text: string) => ({
		bytes: await extraPage(text),
		mimeType: 'application/pdf',
		fileName
	});

	const copier = 'Kopierer Geschäftsstelle';
	queue({
		accessName: copier,
		fileName: 'Stapel-Montag.pdf',
		page: 4,
		reason: 'noCode',
		file: await pdf('Stapel-Montag_4.pdf', 'Seed: Anschreiben der Schule, ohne Code'),
		daysAgo: 2
	});
	queue({
		accessName: copier,
		fileName: 'Stapel-Montag.pdf',
		page: 9,
		reason: 'otherCode',
		file: await pdf('Stapel-Montag_9.pdf', 'Seed: Seite einer fremden Konferenz'),
		daysAgo: 2
	});
	queue({
		accessName: copier,
		fileName: 'Stapel-Montag.pdf',
		page: 12,
		reason: 'notRegistered',
		conferenceId: seedConferenceId('preparation'),
		file: await pdf('Stapel-Montag_12.pdf', 'Seed: Seite einer zurückgezogenen Bewerbung'),
		daysAgo: 2
	});
	queue({
		accessName: copier,
		fileName: 'Stapel-Montag.pdf',
		page: 13,
		reason: 'failed',
		file: await pdf('Stapel-Montag_13.pdf', 'Seed: Seite, deren Übernahme fehlschlug'),
		daysAgo: 2
	});
	// a picture the reader could not open, about to be removed
	queue({
		accessName: 'Handscanner',
		fileName: 'IMG_2041.png',
		page: 1,
		reason: 'pageUnreadable',
		file: {
			bytes: blurredPhoto('Seed: unlesbarer Scan'),
			mimeType: 'image/png',
			fileName: 'IMG_2041.png'
		},
		daysAgo: 29
	});
}
