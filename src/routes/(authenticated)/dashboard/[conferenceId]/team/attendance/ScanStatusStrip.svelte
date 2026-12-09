<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { documentStatusBadge, documentStatusLabel } from '#lib/components/documents/labels';
	import type { FoundPerson } from './scanLoad';

	interface Props {
		status: FoundPerson['status'];
	}

	let { status }: Props = $props();

	type AdministrativeStatus = FoundPerson['status']['paymentStatus'];

	const tone: Record<AdministrativeStatus, { badge: string; icon: string }> = {
		DONE: { badge: 'badge-success', icon: 'ph-check' },
		PENDING: { badge: 'badge-warning', icon: 'ph-hourglass-medium' },
		PROBLEM: { badge: 'badge-error', icon: 'ph-warning' },
		NEEDS_HUMAN_REVIEW: { badge: 'badge-warning', icon: 'ph-magnifying-glass' }
	};
</script>

{#snippet administrative(title: string, value: AdministrativeStatus)}
	<span class="badge badge-soft gap-1.5 {tone[value].badge}">
		<i aria-hidden="true" class="ph-duotone {tone[value].icon} text-xs"></i>
		{title}
	</span>
{/snippet}

<div class="flex flex-wrap items-center gap-2 text-sm">
	{@render administrative(m.payment(), status.paymentStatus)}
	{#if status.documentsStatus}
		<span class="badge badge-soft gap-1.5 {documentStatusBadge[status.documentsStatus]}">
			<i aria-hidden="true" class="ph-duotone ph-file-text text-xs"></i>
			{m.documentsTitle()}: {documentStatusLabel[status.documentsStatus]()}
		</span>
	{/if}
	<span class="badge badge-soft gap-1.5 {status.didAttend ? 'badge-success' : 'badge-neutral'}">
		<i
			aria-hidden="true"
			class="ph-duotone {status.didAttend ? 'ph-calendar-check' : 'ph-calendar-blank'} text-xs"
		></i>
		{m.attendance()}
	</span>
</div>
