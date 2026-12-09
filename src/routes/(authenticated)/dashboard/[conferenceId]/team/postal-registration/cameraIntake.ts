import { client } from '#lib/api/rumbleClient/client';
import formatNames from '#lib/helpers/formatNames';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { keepScan } from '#lib/components/postal/uploadScan';
import type { CameraPage } from '#lib/components/scanner/pageCamera.svelte';
import { z } from 'zod';
import { keptOutcomeSchema, type KeptOutcome } from '#lib/paperScan/intake/rescan';
import { contentKeyOf, hashOf } from '#lib/paperScan/intake/scanFile';
import { sheetFieldsOf, sheetReadingsOf } from '#lib/documents/guardianSheet';
import { errorToastMessage } from '#lib/utils/toast';

/**
 * Taking in the pages the camera reads, each by itself as it comes, unattended as a batch is
 * (`importPostalScan`): the photo is kept as the person's scan, what is clear is entered, nothing is
 * set back. Nobody confirms anything; a person only looks at what went wrong.
 */

/** What became of a page the camera read: whose it is, and what a person has to look at. */
export interface CameraTaken {
	userId: string;
	outcome: KeptOutcome | 'failed';
	/** What a person has to look at, if anything. */
	problem?: string;
	/** Whether the camera has to say so yet: it told of unclear fields itself, when it read them. */
	newProblem: boolean;
}

/**
 * A page the camera read, as listed: whose it is, by name, and what became of it. A photo that came to
 * no page is nobody's.
 */
export type CameraLogEntry = Omit<CameraTaken, 'userId'> & {
	userId?: string;
	id: number;
	name: string;
};

/** A photo that came to no page, as listed: not stored, and why. */
export const unreadPhotoEntry = ({
	id,
	problem
}: {
	id: number;
	problem: string;
}): CameraLogEntry => ({
	id,
	name: m.paperCameraUnknownPage(),
	outcome: 'failed',
	problem,
	newProblem: false
});

/** What is left for a person of a page read and kept as it was. */
function problemOf({ outcome, readings }: Pick<CameraPage, 'readings'> & { outcome: KeptOutcome }) {
	if (outcome === 'differs') return { problem: m.paperCameraDiffers(), newProblem: true };
	if (!readings) return { problem: m.paperPageNotReadable(), newProblem: false };
	const unclear = readings.some(({ state }) => state === 'unclear');
	return unclear ? { problem: m.paperCameraUnclear(), newProblem: false } : { newProblem: false };
}

/** Keeps a page the camera read as a scan of its person, and enters what it says. */
export async function takeCameraPage({
	page: { code, userId, sheetPage, readings: read, file },
	conferenceId
}: {
	page: CameraPage;
	conferenceId: string;
}): Promise<CameraTaken> {
	// read for two guardians: a sheet for one leaves the second column blank
	const count = sheetPage?.guardianCount ?? 2;
	const readings = read && sheetReadingsOf({ readings: read, count });
	try {
		const page = { page: 1, code, fields: sheetFieldsOf(count), readings };
		const contentKey = contentKeyOf({ hash: await hashOf(file.bytes), page: 1 });
		const args = { userId, page, contentKey, file };
		const outcome = await keepScan({ args, source: 'CAMERA', conferenceId });
		return { userId, outcome, ...problemOf({ outcome, readings }) };
	} catch (error) {
		logger.warn('Keeping a photographed page failed', error);
		return { userId, outcome: 'failed', problem: errorToastMessage(error), newProblem: true };
	}
}

/** The name a page's person is listed by; their id where it cannot be loaded. */
export async function nameOfUser(userId: string) {
	try {
		const user = await client.query.user({
			__args: { id: userId },
			givenName: true,
			familyName: true
		});
		const name = formatNames({
			givenName: user?.givenName ?? undefined,
			familyName: user?.familyName ?? undefined
		});
		return name || userId;
	} catch {
		return userId;
	}
}

/** A line of the list as it was written to the browser's storage. */
const storedLine = z.object({
	id: z.number(),
	name: z.string(),
	userId: z.string().optional(),
	outcome: z.union([keptOutcomeSchema, z.literal('failed')]),
	problem: z.string().optional(),
	newProblem: z.boolean()
});

/**
 * The list as the browser kept it, so a reload or a phone gone to sleep loses no page to look at:
 * its lines that are lines still, none where nothing (usable) was kept.
 */
export const storedLog = (value: unknown): CameraLogEntry[] =>
	Array.isArray(value)
		? value.flatMap((line) => {
				const parsed = storedLine.safeParse(line);
				return parsed.success ? [parsed.data] : [];
			})
		: [];

/** What the camera's pages came to so far: stored (new or in an earlier one's place), there already, to look at. */
export function logSummary(entries: readonly CameraLogEntry[]) {
	const problems = entries.filter(({ problem }) => problem).length;
	const done = entries.filter(({ problem }) => !problem);
	return {
		pages: entries.length,
		stored: done.filter(({ outcome }) => outcome === 'stored' || outcome === 'replaced').length,
		known: done.filter(({ outcome }) => outcome === 'known').length,
		problems
	};
}
