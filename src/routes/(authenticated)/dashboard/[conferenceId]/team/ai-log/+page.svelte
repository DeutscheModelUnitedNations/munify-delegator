<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import FormFieldset from '#lib/components/form/FormFieldset.svelte';
	import AiAccessSwitch from '#lib/components/aiAccess/AiAccessSwitch.svelte';
	import AiAuditLog from '#lib/components/aiAccess/AiAuditLog.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	// The page is keyed by its pathname, so the conference never changes under it.
	const conferenceId = untrack(() => params.conferenceId);

	const conference = $derived(
		await client.liveQuery.conference({ __args: { id: conferenceId }, mcpEnabled: true })
	);
</script>

<div class="flex flex-col gap-6">
	<div class="alert max-w-3xl" data-tour="team.aiLog.connect">
		<i aria-hidden="true" class="ph-duotone ph-plugs-connected"></i>
		<span>{m.aiLogConnectHint()}</span>
		<a class="btn btn-sm btn-primary" href={resolve('my-account/ai-access')}>
			<i aria-hidden="true" class="ph-duotone ph-robot"></i>
			{m.aiLogConnectLink()}
		</a>
	</div>

	<FormFieldset title={m.aiAccess()}>
		<div data-tour="team.aiLog.switch">
			<AiAccessSwitch
				{conferenceId}
				enabled={conference?.mcpEnabled ?? false}
				canSwitch={conference !== undefined}
				label={m.aiAccessEnabledLabel()}
			/>
		</div>
		<p class="mt-1 text-xs opacity-50">{m.aiAccessEnabledHint()}</p>
	</FormFieldset>

	<section class="flex flex-col gap-2" data-tour="team.aiLog.log">
		<h2 class="text-xl font-bold">{m.aiAccessLogTitle()}</h2>
		<p class="text-sm opacity-70">{m.aiAccessLogDescription()}</p>
		<AiAuditLog {conferenceId} />
	</section>
</div>
