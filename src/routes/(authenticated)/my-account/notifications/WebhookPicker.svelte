<!--
	@component
	Picks one of the caller's webhooks (or none) for what it is told by, with a test of the picked
	one. `onpick` saves the choice and puts the select back when that fails.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import WebhookTestButton from './WebhookTestButton.svelte';

	interface Props {
		label: string;
		value: string | null | undefined;
		webhooks: { id: string; name: string; disabled: boolean }[];
		testId: string;
		onpick: (select: HTMLSelectElement) => void;
	}

	let { label, value, webhooks, testId, onpick }: Props = $props();

	const webhook = $derived(webhooks.find((candidate) => candidate.id === value));
</script>

<span class="flex items-center gap-1">
	<select
		class="select select-sm w-48"
		aria-label={label}
		value={value ?? ''}
		onchange={(event) => onpick(event.currentTarget)}
		data-testid={testId}
	>
		<option value="">{m.followAgendaItemNoWebhook()}</option>
		{#each webhooks as candidate (candidate.id)}
			<option value={candidate.id}>
				{candidate.disabled
					? m.followAgendaItemWebhookOff({ name: candidate.name })
					: candidate.name}
			</option>
		{/each}
	</select>
	{#if webhook}
		<WebhookTestButton webhookId={webhook.id} name={webhook.name} />
	{/if}
</span>
