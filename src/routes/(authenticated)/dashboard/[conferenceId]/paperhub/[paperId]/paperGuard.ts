import { error } from '@sveltejs/kit';
import { client } from '#lib/api/rumbleClient/client';
import { hasErrorCode } from '#lib/api/errorCodes';
import { m } from '#lib/paraglide/messages';

/**
 * Answers a paper that does not exist, or that the caller may not read, with a 404. The page's own
 * fetch would fail inside its boundary instead, which answered a full load with a 500 (#577).
 */
export async function assertPaperFound(paperId: string) {
	try {
		await client.query.paper({ __args: { id: paperId }, type: true });
	} catch (err) {
		if (hasErrorCode({ err, code: 'NOT_FOUND' })) error(404, m.paperNotFound());
		throw err;
	}
}
