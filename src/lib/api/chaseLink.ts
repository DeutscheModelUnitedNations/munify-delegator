import { client } from '#lib/api/rumbleClient/client';

/**
 * The CHASE instance this one is linked to, if any (`docs/plans/chase-link.md`). Everything about
 * CHASE in the UI - hints, links, settings - shows only while there is one. Everyone may read
 * where the link points; the row exists while the link is configured.
 */
export async function fetchActiveChaseLink() {
	const links = await client.liveQuery.instanceLinks({
		remoteUrl: true,
		lastReconcileAt: true
	});
	return links.at(0);
}

/**
 * The configured CHASE links as a live list, for a component that stays mounted and must follow a
 * link appearing or going: read its first entry in a `$derived` of its own (as
 * `fetchActiveChaseLink` picks it), so the read is tracked.
 */
export function fetchChaseLinks() {
	return client.liveQuery.instanceLinks({ remoteUrl: true, lastReconcileAt: true });
}
