import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { and, desc, eq, inArray, lt, notInArray } from 'drizzle-orm';
import { z } from 'zod';
import { PRIVACY_POLICY_URL } from '$app/env/private';
import { db, schema } from '#api/db/db';
import { personalDataExportPubsub } from '#api/pubsub';
import { apiError } from '#api/services/errors';
import { runWithLocale } from '#api/services/requestLocale';
import { compileTypst } from '#api/services/typst';
import { buildArchive, archivePath, type ArchiveFile } from '#api/services/dataExport/archive';
import { collectTables } from '#api/services/dataExport/collect';
import { identityProviderData } from '#api/services/dataExport/identityProvider';
import { createPseudonyms, type PseudonymRole } from '#api/services/dataExport/pseudonyms';
import { EXPORT_REGISTRY } from '#api/services/dataExport/registry';
import { dataExportReportTypst, type ReportLabels } from '#api/services/dataExport/report';
import { loadExportSubject } from '#api/services/dataExport/subject';
import formatNames from '#lib/helpers/formatNames';
import { PERSONAL_DATA_EXPORT_DAYS } from '#lib/helpers/personalDataExport';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { isLocale, type Locale } from '#lib/paraglide/runtime';
import { downloadUrlOf, readStoredFile, storeGeneratedFile } from '../storedFile/storedFileService';

/**
 * Exports of everything stored about a person (GDPR Art. 15), `docs/architecture/data-export.md`.
 * Who may ask is `personalDataExportPermissions.ts`' business; nothing here checks it.
 *
 * An export is built in the background of the app server that was asked, one at a time: its row
 * goes from `QUEUED` over `RUNNING` to `READY` (or `FAILED`), publishing each step. The archive is
 * a stored file for `PERSONAL_DATA_EXPORT_DAYS`; then `file-cleanup` lets go of it and the row reads `EXPIRED`.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
/** How often this process says the exports it holds are alive, and looks for dead ones. */
const HEARTBEAT_MS = 2 * 60 * 1000;
/**
 * An unfinished export nobody said was alive for this long was cut off (a restart) and counts as
 * failed. Several heartbeats long, so a slow database write does not fail a live export.
 */
const STALE_MS = 10 * 60 * 1000;

export const exportLocaleSchema = z
	.string()
	.refine(isLocale, { error: () => m.dataExportUnknownLocale() });

const table = schema.personalDataExport;

/**
 * Tells about changed exports: by id, and without one for the list of a person's exports
 * (`personalDataExports`), which knows no ids to listen on.
 */
function announce(ids: string | string[]) {
	personalDataExportPubsub.updated(ids);
	personalDataExportPubsub.updated();
}

/** The exports of a person, the latest first, for the team's view of them. */
export async function exportsOf(subjectUserId: string) {
	startHeartbeat();
	await failStaleExports();
	const rows = await db
		.select({
			id: table.id,
			createdAt: table.createdAt,
			locale: table.locale,
			status: table.status,
			finishedAt: table.finishedAt,
			expiresAt: table.expiresAt,
			downloadedAt: table.downloadedAt,
			requestedById: table.requestedById,
			fileId: table.fileId
		})
		.from(table)
		.where(eq(table.subjectUserId, subjectUserId))
		.orderBy(desc(table.createdAt));
	const requesterIds = [
		...new Set(rows.map((row) => row.requestedById).filter((id) => id !== null))
	];
	const requesters = requesterIds.length
		? await db.query.user.findMany({
				where: { id: { in: requesterIds } },
				columns: { id: true, givenName: true, familyName: true }
			})
		: [];
	const names = new Map(requesters.map((user) => [user.id, formatNames(user)]));
	const now = new Date();
	return rows.map(({ fileId, requestedById, ...row }) => ({
		...row,
		status: effectiveStatus({ ...row, fileId, now }),
		requestedByName: requestedById ? (names.get(requestedById) ?? null) : null
	}));
}

/** A ready export reads expired once its time is up, before the cleanup job got to it. */
export function effectiveStatus({
	status,
	expiresAt,
	fileId,
	now
}: {
	status: (typeof table.$inferSelect)['status'];
	expiresAt: Date | null;
	fileId: string | null;
	now: Date;
}) {
	if (status === 'READY' && (!fileId || (expiresAt !== null && expiresAt <= now))) return 'EXPIRED';
	return status;
}

/** The exports this process has queued or is building: its lease on them, renewed by the heartbeat. */
const held = new Set<string>();
let heartbeat: ReturnType<typeof setInterval> | undefined;

/**
 * Every `HEARTBEAT_MS` while this process serves exports: renews `updatedAt` of the exports it
 * holds, and fails those nobody holds any more (`failStaleExports`), announcing it, so a card
 * waiting for one hears of the failure without a reload.
 */
function startHeartbeat() {
	heartbeat ??= setInterval(() => {
		keepExportsAlive().catch((error) => logger.warn('The data export heartbeat failed', error));
	}, HEARTBEAT_MS);
	heartbeat.unref?.();
}

async function keepExportsAlive() {
	if (held.size > 0) {
		await db
			.update(table)
			.set({ updatedAt: new Date() })
			.where(and(inArray(table.id, [...held]), inArray(table.status, ['QUEUED', 'RUNNING'])));
	}
	await failStaleExports();
}

/**
 * Exports left unfinished by a process that stopped - no heartbeat for `STALE_MS` - are marked
 * failed. Never one this process holds.
 */
async function failStaleExports() {
	const stale = await db
		.update(table)
		.set({ status: 'FAILED', error: 'The export was interrupted, most likely by a restart.' })
		.where(
			and(
				inArray(table.status, ['QUEUED', 'RUNNING']),
				lt(table.updatedAt, new Date(Date.now() - STALE_MS)),
				notInArray(table.id, [...held])
			)
		)
		.returning({ id: table.id });
	if (stale.length > 0) announce(stale.map((row) => row.id));
}

/**
 * Starts an export of the person's data, whose report is in `locale`, and answers its id. NOT_FOUND
 * for an account that does not exist, CONFLICT while one of theirs is still being built.
 */
export async function requestExport({
	subjectUserId,
	requestedById,
	locale
}: {
	subjectUserId: string;
	requestedById: string;
	locale: Locale;
}) {
	await failStaleExports();
	const id = await db.transaction(async (tx) => {
		// one at a time per person: the subject's account row is the lock
		const [subject] = await tx
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.id, subjectUserId))
			.for('update');
		if (!subject) throw apiError({ code: 'NOT_FOUND', message: m.dataExportUserNotFound() });
		const running = await tx.query.personalDataExport.findFirst({
			where: { subjectUserId, status: { in: ['QUEUED', 'RUNNING'] } },
			columns: { id: true }
		});
		if (running) throw apiError({ code: 'CONFLICT', message: m.dataExportAlreadyRunning() });
		const [row] = await tx
			.insert(table)
			.values({ subjectUserId, requestedById, locale })
			.returning({ id: table.id });
		return row.id;
	});
	personalDataExportPubsub.created();
	enqueue(id);
	return id;
}

/** The exports this process builds, one after the other. */
let queue: Promise<void> = Promise.resolve();

function enqueue(id: string) {
	held.add(id);
	startHeartbeat();
	queue = queue
		.then(() => runExport(id))
		.catch((error) =>
			logger.error('Running a personal data export failed', { exportId: id, error })
		);
}

/**
 * Builds the export `id`; never throws: a failure is recorded on the row. Its outcome is written
 * only while the export is still running, so one failed meanwhile (`failStaleExports`) is not
 * published after all; its archive, which nothing points at then, goes with the next cleanup.
 */
export async function runExport(id: string) {
	try {
		const started = await db
			.update(table)
			.set({ status: 'RUNNING', startedAt: new Date() })
			.where(and(eq(table.id, id), eq(table.status, 'QUEUED')))
			.returning({ subjectUserId: table.subjectUserId, locale: table.locale });
		if (started.length === 0) return;
		announce(id);
		const [{ subjectUserId, locale }] = started;
		const outcome = await buildOutcome({ subjectUserId, locale });
		const written = await db
			.update(table)
			.set(outcome)
			.where(and(eq(table.id, id), eq(table.status, 'RUNNING')))
			.returning({ id: table.id });
		if (written.length === 0) {
			logger.warn('A data export was failed while it was still being built', { exportId: id });
		}
		announce(id);
	} catch (error) {
		logger.error('Recording a personal data export failed', { exportId: id, error });
	} finally {
		held.delete(id);
	}
}

/** What becomes of a run: ready with its archive, or failed with why. */
async function buildOutcome({
	subjectUserId,
	locale
}: {
	subjectUserId: string;
	locale: string;
}): Promise<Partial<typeof table.$inferInsert>> {
	try {
		const fileId = await runWithLocale({
			locale: isLocale(locale) ? locale : 'de',
			fn: () => buildExport({ subjectUserId, locale })
		});
		const now = new Date();
		return {
			status: 'READY',
			fileId,
			finishedAt: now,
			expiresAt: new Date(now.getTime() + PERSONAL_DATA_EXPORT_DAYS * DAY_MS)
		};
	} catch (error) {
		logger.error('Building a personal data export failed', error);
		return {
			status: 'FAILED',
			finishedAt: new Date(),
			error: error instanceof Error ? error.message.slice(0, 1000) : 'unknown error'
		};
	}
}

function pseudonymLabel(role: PseudonymRole, number: number) {
	const labels = {
		person: m.dataExportPseudonymPerson,
		team: m.dataExportPseudonymTeam,
		reviewer: m.dataExportPseudonymReviewer
	} satisfies Record<PseudonymRole, (inputs: { number: number }) => string>;
	return labels[role]({ number });
}

/** Collects, renders and stores the archive; answers its stored file's id. In the export's locale. */
async function buildExport({ subjectUserId, locale }: { subjectUserId: string; locale: string }) {
	const subject = await loadExportSubject(subjectUserId);
	if (!subject) throw new Error('The account no longer exists');
	const pseudonyms = createPseudonyms({ ownIds: subject.ownIds, label: pseudonymLabel });
	const tables = await collectTables({ registry: EXPORT_REGISTRY, subject, pseudonyms });
	const identityProvider = await identityProviderData(subjectUserId);

	const storedFiles = await db
		.select({
			id: schema.storedFile.id,
			key: schema.storedFile.key,
			purpose: schema.storedFile.purpose,
			fileName: schema.storedFile.fileName
		})
		.from(schema.storedFile)
		.where(inArray(schema.storedFile.id, subject.fileIds));
	const files: ArchiveFile[] = [];
	const missingFiles: string[] = [];
	for (const file of storedFiles) {
		const bytes = await readStoredFile(file.key);
		if (bytes)
			files.push({ fileId: file.id, purpose: file.purpose, fileName: file.fileName, bytes });
		else missingFiles.push(file.id);
	}

	const [account, conferences] = await Promise.all([
		db.query.user.findFirst({
			where: { id: subjectUserId },
			columns: { givenName: true, familyName: true }
		}),
		db.query.conference.findMany({
			where: { id: { in: subject.conferenceIds } },
			columns: { title: true },
			orderBy: { startConference: 'asc' }
		})
	]);
	const name = account ? formatNames(account) : subjectUserId;
	const now = new Date();
	const day = now.toLocaleDateString(locale, { dateStyle: 'medium', timeZone: 'Europe/Berlin' });
	const reportName = m.dataExportReportFileName();

	const report = await renderReport({
		lang: locale === 'en' ? 'en' : 'de',
		locale,
		tables,
		files: files.map(archivePath),
		labels: reportLabels({
			name,
			userId: subjectUserId,
			day,
			conferences: conferences.map((conference) => conference.title),
			reportName,
			identityProvider
		})
	});

	const archive = buildArchive({
		data: {
			format: 'munify-delegator/personal-data-export@1',
			generatedAt: now,
			subjectUserId,
			locale,
			database: Object.fromEntries(tables.map(({ table: name, rows }) => [name, rows])),
			identityProvider,
			files: files.map((file) => ({ fileId: file.fileId, path: archivePath(file) })),
			missingFiles
		},
		reportName,
		report,
		files
	});
	return storeGeneratedFile({
		userId: subjectUserId,
		purpose: 'personalDataExport/archive',
		fileName: m.dataExportArchiveFileName({ name, date: now.toISOString().slice(0, 10) }),
		mimeType: 'application/zip',
		bytes: archive
	});
}

/** The report's texts in the current locale. */
function reportLabels({
	name,
	userId,
	day,
	conferences,
	reportName,
	identityProvider
}: {
	name: string;
	userId: string;
	day: string;
	conferences: string[];
	reportName: string;
	identityProvider: Awaited<ReturnType<typeof identityProviderData>>;
}): ReportLabels {
	const identityProviderText = identityProvider.available
		? [
				m.dataExportIdpAvailable({ count: identityProvider.logs.length }),
				identityProvider.logsTruncated
					? m.dataExportIdpTruncated({ count: identityProvider.logs.length })
					: ''
			]
				.filter(Boolean)
				.join(' ')
		: m.dataExportIdpUnavailable();
	return {
		title: m.dataExportReportTitle(),
		intro: m.dataExportReportIntro({ date: day }),
		facts: [
			{ label: m.dataExportFactName(), value: name },
			{ label: m.dataExportFactAccount(), value: userId },
			{ label: m.dataExportFactCreated(), value: day },
			{ label: m.dataExportFactConferences(), value: conferences.join(', ') || '–' }
		],
		contentsHeading: m.dataExportContentsHeading(),
		contents: [
			m.dataExportContentsReport({ file: reportName }),
			m.dataExportContentsJson(),
			m.dataExportContentsFiles()
		],
		pseudonymsNote: m.dataExportPseudonymsNote(),
		information: [
			[m.dataExportInfoPurposesHeading(), m.dataExportInfoPurposesText()],
			[m.dataExportInfoCategoriesHeading(), m.dataExportInfoCategoriesText()],
			[m.dataExportInfoRecipientsHeading(), m.dataExportInfoRecipientsText()],
			[m.dataExportInfoRetentionHeading(), m.dataExportInfoRetentionText()],
			[m.dataExportInfoRightsHeading(), m.dataExportInfoRightsText()],
			[m.dataExportInfoComplaintHeading(), m.dataExportInfoComplaintText()],
			[m.dataExportInfoSourceHeading(), m.dataExportInfoSourceText()],
			[m.dataExportInfoAutomatedHeading(), m.dataExportInfoAutomatedText()]
		].map(([heading, text]) => ({ heading, text })),
		privacyPolicy: PRIVACY_POLICY_URL
			? { label: m.dataExportPrivacyPolicy(), url: PRIVACY_POLICY_URL }
			: undefined,
		identityProviderHeading: m.dataExportIdpHeading(),
		identityProviderText,
		dataHeading: m.dataExportDataHeading(),
		noData: m.dataExportNoData(),
		filesHeading: m.dataExportFilesHeading(),
		noFiles: m.dataExportNoFiles(),
		seeJson: m.dataExportSeeJson(),
		yes: m.yes(),
		no: m.no(),
		row: (number, total) => m.dataExportRow({ number, total }),
		moreRows: (count) => m.dataExportMoreRows({ count }),
		footer: m.dataExportFooter()
	};
}

async function renderReport(args: Parameters<typeof dataExportReportTypst>[0]) {
	const dir = await mkdtemp(join(tmpdir(), 'personal-data-export-'));
	try {
		return new Uint8Array(await compileTypst({ dir, source: dataExportReportTypst(args) }));
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}

/**
 * A download URL of a ready export, recording that it was handed out. NOT_FOUND for none,
 * CONFLICT once it expired or failed.
 */
export async function exportDownloadUrl(id: string) {
	const row = await db.query.personalDataExport.findFirst({
		where: { id },
		columns: { status: true, expiresAt: true, fileId: true }
	});
	if (!row) throw apiError({ code: 'NOT_FOUND', message: m.dataExportNotAvailable() });
	if (effectiveStatus({ ...row, now: new Date() }) !== 'READY') {
		throw apiError({ code: 'CONFLICT', message: m.dataExportNotAvailable() });
	}
	const url = await downloadUrlOf(row.fileId);
	if (!url) throw apiError({ code: 'CONFLICT', message: m.dataExportNotAvailable() });
	await db.update(table).set({ downloadedAt: new Date() }).where(eq(table.id, id));
	announce(id);
	return url;
}
