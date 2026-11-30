<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { genericPromiseToastMessages } from '#lib/utils/toast';

	/**
	 * Switches AI assistants for a conference on or off at once, without saving. Read-only for whoever
	 * may not change it (`canSwitch`), who still sees whether it is on.
	 */
	interface Props {
		conferenceId: string;
		enabled: boolean;
		canSwitch: boolean;
		label: string;
		/** Shows the label next to the switch; otherwise it only names it for screen readers. */
		showLabel?: boolean;
	}

	let { conferenceId, enabled, canSwitch, label, showLabel = true }: Props = $props();

	let saving = $state(false);

	async function setEnabled(input: HTMLInputElement) {
		const value = input.checked;
		saving = true;
		try {
			const promise = Promise.resolve(
				client.mutate.setConferenceMcpEnabled({ __args: { conferenceId, enabled: value } })
			);
			toast.promise(promise, genericPromiseToastMessages);
			await promise;
		} catch {
			// The toast shows the error; the switch goes back to what is stored.
			input.checked = enabled;
		} finally {
			saving = false;
		}
	}
</script>

<label class="label cursor-pointer justify-start gap-3 whitespace-normal">
	<input
		type="checkbox"
		class="toggle toggle-primary shrink-0"
		checked={enabled}
		disabled={saving || !canSwitch}
		aria-label={showLabel ? undefined : label}
		onchange={(event) => setEnabled(event.currentTarget)}
	/>
	{#if showLabel}
		<span class="label-text">{label}</span>
	{/if}
</label>
