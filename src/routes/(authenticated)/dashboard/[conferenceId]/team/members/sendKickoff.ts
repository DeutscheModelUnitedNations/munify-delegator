import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages';
import { client } from '#lib/api/rumbleClient/client';
import { confirmDialog } from '#lib/state/dialogs.svelte.js';
import { errorToastMessage } from '#lib/utils/toast';

/** How sending the kickoff went (`sendTeamKickoff`). */
export interface KickoffCounts {
	mailed: number;
	onSlack: number;
	failed: number;
}

/** What the toast says once the kickoffs went out: how many, how many on Slack, how many failed. */
export function kickoffResultMessage({ mailed, onSlack, failed }: KickoffCounts) {
	const sent = m.teamKickoffSent({ mailed, onSlack });
	return failed > 0 ? `${sent} ${m.teamKickoffFailed({ failed })}` : sent;
}

/**
 * Sends the kickoff to team members after asking: to one by name, or to the selection by count.
 * Answers whether it was sent.
 */
export async function sendKickoff({
	conferenceId,
	members
}: {
	conferenceId: string;
	members: readonly { id: string; name: string }[];
}) {
	const [only] = members;
	const text =
		members.length === 1 && only
			? m.teamKickoffConfirmOne({ name: only.name })
			: m.teamKickoffConfirmMany({ count: members.length });
	if (
		!(await confirmDialog({ title: m.teamKickoffSend(), text, confirmLabel: m.teamKickoffSend() }))
	)
		return false;
	const promise = Promise.resolve(
		client.mutate.sendTeamKickoff({
			__args: { conferenceId, teamMemberIds: members.map(({ id }) => id) },
			mailed: true,
			onSlack: true,
			failed: true
		})
	);
	toast.promise(promise, {
		loading: m.teamKickoffSending(),
		success: (counts) => kickoffResultMessage(counts),
		error: errorToastMessage
	});
	try {
		await promise;
		return true;
	} catch {
		// the toast told it
		return false;
	}
}
