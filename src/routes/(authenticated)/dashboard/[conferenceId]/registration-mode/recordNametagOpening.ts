import { client } from '#lib/api/rumbleClient/client';
import { takeEntry } from '#lib/state/entryPath';
import { markErrorShown } from '#lib/utils/toast';

/**
 * Tells the team's search that the caller just scanned the counter's QR code. Only when the page
 * is where the browser came in: somebody who opens their nametag from the dashboard is not
 * necessarily standing at the counter. Best effort: the nametag works without it.
 */
export async function recordNametagOpening(conferenceId: string) {
	if (!takeEntry(location.pathname)) return;
	try {
		await Promise.resolve(client.mutate.recordNametagOpening({ __args: { conferenceId } }));
	} catch (error) {
		markErrorShown(error);
	}
}
