<!--
	@component
	What the icons of the document columns in the supervisor's matrix stand for.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { documentStatusLabel } from '#lib/components/documents/labels';
	import { DOCUMENT_STATUS_LOOK } from '#lib/components/userCard/sections/documentRowOptions';
	import ToneIcon from '#lib/components/userCard/ui/ToneIcon.svelte';
	import type { DocumentStatus } from '#lib/documents/status';

	const SHOWN: readonly DocumentStatus[] = [
		'OPEN',
		'IN_PROGRESS',
		'RESIGN',
		'AWAITING_GUARDIAN',
		'PROBLEM',
		'COMPLETE',
		'NOT_REQUIRED'
	];
</script>

<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-hidden="true">
	<span class="text-base-content/70">{m.studentDocumentsLegend()}</span>
	{#each SHOWN as status (status)}
		{@const look = DOCUMENT_STATUS_LOOK[status]}
		<span class="flex items-center gap-1">
			<ToneIcon icon={look.icon} tone={look.tone} small />
			{documentStatusLabel[status]()}
		</span>
	{/each}
</div>
