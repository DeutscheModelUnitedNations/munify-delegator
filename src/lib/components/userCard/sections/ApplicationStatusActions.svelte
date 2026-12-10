<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import { toast } from 'svelte-sonner';
	import AppliedBadge from './AppliedBadge.svelte';

	/**
	 * Whether a delegation or single participant has applied, with participant care's way to change
	 * it: revoke a sent application, or send one that is not sent yet. Sending for them skips the
	 * plausibility checks (age limits, profile), so it asks first and says so.
	 */
	interface Props {
		applied: boolean;
		/** Participant care may send and revoke (`canManageParticipants`); others only see the state. */
		canChange: boolean;
		/** The conference still takes applications (`acceptsApplications`). */
		acceptsApplications: boolean;
		/** Revoking is offered during the registration stage. */
		registrationStage: boolean;
		/** Writes `applied`; rejects with the API's error. */
		setApplied: (applied: boolean) => Promise<unknown>;
	}

	let { applied, canChange, acceptsApplications, registrationStage, setApplied }: Props = $props();

	async function change({ to, confirmed }: { to: boolean; confirmed: Promise<boolean> }) {
		if (!(await confirmed)) return;
		const promise = setApplied(to);
		toast.promise(promise, genericPromiseToastMessages);
		try {
			await promise;
		} catch {
			// the toast shows what went wrong
		}
	}

	const revoke = () =>
		change({
			to: false,
			confirmed: confirmDialog({
				text: m.confirmRevokeApplication(),
				confirmLabel: m.revokeApplication(),
				danger: true
			})
		});

	const send = () =>
		change({
			to: true,
			confirmed: confirmDialog({
				title: m.confirmSendApplicationForParticipantsTitle(),
				text: m.confirmSendApplicationForParticipants(),
				confirmLabel: m.sendApplicationForParticipants()
			})
		});
</script>

<AppliedBadge {applied} />
{#if canChange && applied && registrationStage}
	<button class="btn btn-ghost btn-sm text-error" onclick={revoke}>
		<i aria-hidden="true" class="ph-duotone ph-file-x text-lg"></i>
		{m.revokeApplication()}
	</button>
{:else if canChange && !applied && acceptsApplications}
	<button class="btn btn-ghost btn-sm text-warning" onclick={send}>
		<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt text-lg"></i>
		{m.sendApplicationForParticipants()}
	</button>
{/if}
