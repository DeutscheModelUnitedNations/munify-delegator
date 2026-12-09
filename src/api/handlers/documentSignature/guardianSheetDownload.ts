import type { RequestEvent } from '@sveltejs/kit';
import { parse } from 'graphql';
import { yoga } from '#api/yoga';

/** Who downloads a sheet; the first two fix the person's answers. */
const DOWNLOADERS = ['OWN', 'SUPERVISOR', 'TEAM'] as const;

const MAY_DOWNLOAD = parse(/* GraphQL */ `
	query GuardianSheetDownloader($conferenceId: ID!, $sheetId: ID!) {
		guardianSheetDownloader(conferenceId: $conferenceId, sheetId: $sheetId)
	}
`);

/**
 * Who the request's caller downloads the sheet as (`OWN`, `SUPERVISOR`, `TEAM`), or null when they may not,
 * asked through the API in-process so the permission check runs with the caller's full context
 * (`assertCanDownloadGuardianSheet`).
 */
export async function guardianSheetDownloader({
	event,
	conferenceId,
	sheetId
}: {
	event: RequestEvent;
	conferenceId: string;
	sheetId: string;
}) {
	const envelop = yoga.getEnveloped(event);
	const result = await envelop.execute({
		schema: envelop.schema,
		document: MAY_DOWNLOAD,
		variableValues: { conferenceId, sheetId },
		contextValue: await envelop.contextFactory()
	});
	if (Symbol.asyncIterator in result) throw new Error('Incremental delivery is not supported');
	const downloader = result.data?.guardianSheetDownloader;
	return DOWNLOADERS.find((known) => known === downloader) ?? null;
}
