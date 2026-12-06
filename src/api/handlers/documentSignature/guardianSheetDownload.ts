import type { RequestEvent } from '@sveltejs/kit';
import { parse } from 'graphql';
import { yoga } from '#api/yoga';

const MAY_DOWNLOAD = parse(/* GraphQL */ `
	query MayDownloadGuardianSheet($conferenceId: ID!, $sheetId: ID!) {
		mayDownloadGuardianSheet(conferenceId: $conferenceId, sheetId: $sheetId)
	}
`);

/**
 * Whether the request's caller may download the sheet, asked through the API in-process so the
 * permission check runs with the caller's full context (`assertCanDownloadGuardianSheet`).
 */
export async function mayDownloadGuardianSheet({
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
	return result.data?.mayDownloadGuardianSheet === true;
}
