import { createHash } from 'node:crypto';
import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { renderPdfPage, simulateScan, type Pixels } from '#lib/paperScan/scanSimulation';
import type * as schema from '../schema';
import type { DevAccountSub } from '../seed-data/devAccounts';
import type { ConferenceSeed } from './context';
import { addSeedFile } from './files';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A page without a code, kept on the person's card: a scanned letter, or a photo nothing can be read off. */
type KeptPage = 'letter' | 'photo';

/** What a persona sent in, and how it came. */
interface PaperPlan {
	source: (typeof schema.postalScan.$inferInsert)['source'];
	pages: readonly KeptPage[];
}

type PaperPlans = Partial<Record<DevAccountSub, PaperPlan>>;

/**
 * Pages of the preparing conference without a code: the app keeps them on the card and reads
 * nothing off them. `dev-head-delegate` has sent nothing.
 */
const preparationPaper: PaperPlans = {
	'dev-delegate': { source: 'WEBDAV', pages: ['letter'] },
	'dev-delegate-minor': { source: 'WEBDAV', pages: ['letter', 'letter'] },
	// a blurred photo and a cover letter, uploaded by hand
	'dev-single': { source: 'UPLOAD', pages: ['photo', 'letter'] }
};

/** Once the conference runs: a few more letters, from every source. */
const conferencePaper: PaperPlans = {
	'dev-head-delegate': { source: 'UPLOAD', pages: ['letter'] },
	'dev-nsa-delegate': { source: 'WEBDAV', pages: ['letter'] },
	'dev-single': { source: 'FOLDER', pages: ['letter'] }
};

/** Whose paper was scanned in a conference of this state, in a typed order to walk them in. */
export function paperPlans(state: ConferenceSeed['plan']['conference']['state']) {
	const plans = state === 'PREPARATION' ? preparationPaper : conferencePaper;
	const holders: DevAccountSub[] = [
		'dev-head-delegate',
		'dev-delegate',
		'dev-delegate-minor',
		'dev-nsa-delegate',
		'dev-single'
	];
	return holders.flatMap((userId) => {
		const plan = plans[userId];
		return plan ? [{ userId, plan }] : [];
	});
}

/** `picture` as a JPEG. */
function jpegOf(picture: Pixels) {
	const canvas = createCanvas(picture.width, picture.height);
	const context = canvas.getContext('2d');
	const image = context.createImageData(picture.width, picture.height);
	image.data.set(picture.data);
	context.putImageData(image, 0, 0);
	return canvas.toBuffer('image/jpeg', 80);
}

/** A scanner's PDF: the scanned picture as its one page, the size of the paper. */
async function scannerPdf({
	jpeg,
	size
}: {
	jpeg: Uint8Array;
	size: { width: number; height: number };
}) {
	const pdf = await PDFDocument.create();
	const image = await pdf.embedJpg(jpeg);
	pdf.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, ...size });
	return pdf.save();
}

const A4 = { width: 595, height: 842 };

/** A cover letter without a code, which says nothing of what it is. */
async function letterPdf() {
	const pdf = await PDFDocument.create();
	const font = await pdf.embedFont(StandardFonts.Helvetica);
	const page = pdf.addPage([A4.width, A4.height]);
	page.drawText('Seed: Anschreiben ohne Code', { x: 60, y: 760, size: 18, font });
	page.drawText('Anbei die Unterlagen meines Kindes.', { x: 60, y: 720, size: 11, font });
	return pdf.save();
}

/**
 * A letter as it came back from a scanner, a little crooked: a scanner's PDF or, uploaded, a JPEG.
 */
export async function scannedLetter({ angle, asPicture }: { angle: number; asPicture: boolean }) {
	const printed = await renderPdfPage({ bytes: await letterPdf(), dpi: 150 });
	const jpeg = jpegOf(simulateScan({ picture: printed, angle, scale: 0.98, noise: 12 }));
	return asPicture
		? { bytes: jpeg, mimeType: 'image/jpeg' }
		: { bytes: await scannerPdf({ jpeg, size: A4 }), mimeType: 'application/pdf' };
}

/** A photo nothing can be read off. */
function blurredPhoto() {
	const canvas = createCanvas(620, 877);
	const context = canvas.getContext('2d');
	context.fillStyle = '#b8b4aa';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.fillStyle = '#8f8b82';
	context.font = '28px sans-serif';
	context.fillText('Seed: unscharfes Foto', 60, 120);
	return canvas.toBuffer('image/png');
}

/** The kept file of the `index`th page of a pile. */
async function pageFile({
	page,
	index,
	asPicture
}: {
	page: KeptPage;
	index: number;
	asPicture: boolean;
}) {
	if (page === 'photo') {
		return { bytes: blurredPhoto(), fileName: 'IMG_2041.png', mimeType: 'image/png' };
	}
	// each page a little otherwise crooked, as fed in by hand
	const scan = await scannedLetter({ angle: ((index % 5) - 2) * 0.6, asPicture });
	return { ...scan, fileName: `Stapel_${index + 1}.${asPicture ? 'jpg' : 'pdf'}` };
}

/**
 * Pages the personas sent in where the conference has statuses, kept on their cards without a
 * code. Guardian sheets are not seeded, so no page here is read.
 */
export async function addPostalScans(cs: ConferenceSeed) {
	if (!cs.plan.with.participantStatus) return;
	// in time for the conference, and not in the future
	const at = new Date(Math.min(Date.now() - 5 * DAY_MS, +cs.startConference - 10 * DAY_MS));

	for (const { userId, plan } of paperPlans(cs.plan.conference.state)) {
		const { id: conferenceParticipantId } = cs.participant(userId);
		const asPicture = plan.source === 'UPLOAD';
		for (const [index, page] of plan.pages.entries()) {
			const file = await pageFile({ page, index, asPicture });
			cs.batch.postalScan.push({
				conferenceParticipantId,
				source: plan.source,
				fields: [],
				readings: null,
				fileId: addSeedFile({
					batch: cs.batch,
					file: { conferenceId: cs.id, kind: 'postalScan', field: 'scan', ...file }
				}),
				// a hash, as the app's is
				pageKey: createHash('sha256')
					.update(`${conferenceParticipantId}:${page}:${index}`)
					.digest('hex'),
				uploadedById: 'dev-team-care',
				createdAt: at,
				updatedAt: at
			});
		}
	}
}
