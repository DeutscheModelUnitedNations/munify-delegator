<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';

	interface Props {
		title?: string;
		withEmail?: boolean;
		withCommittee?: boolean;
		withDocumentsStatus?: boolean;
		withPaymentStatus?: boolean;
		withPaperCount?: boolean;
		children: Snippet;
	}

	let {
		title,
		withEmail = false,
		withCommittee = false,
		withDocumentsStatus = false,
		withPaymentStatus = false,
		withPaperCount = false,
		children
	}: Props = $props();
</script>

<div class="overflow-x-auto">
	{#if title}
		<h3 class="mb-2 font-semibold">{title}</h3>
	{/if}
	<table class="table">
		<thead>
			<tr>
				<th>{m.name()}</th>
				<th>{m.pronouns()}</th>
				{#if withCommittee}
					<th>{m.committee()}</th>
				{/if}
				{#if withEmail}
					<th>{m.email()}</th>
				{/if}
				{#if withDocumentsStatus}
					<th class="text-center">
						<div class="tooltip" data-tip={m.postalRegistration()}>
							<i aria-hidden="true" class="ph-duotone ph-envelope-simple"></i>
							<span class="sr-only">{m.postalRegistration()}</span>
						</div>
					</th>
				{/if}
				{#if withPaymentStatus}
					<th class="text-center">
						<div class="tooltip" data-tip={m.payment()}>
							<i aria-hidden="true" class="ph-duotone ph-money-wavy"></i>
							<span class="sr-only">{m.payment()}</span>
						</div>
					</th>
				{/if}
				{#if withPaperCount}
					<th class="text-center">
						<div class="tooltip" data-tip={m.papers()}>
							<i aria-hidden="true" class="ph-duotone ph-file-text"></i>
							<span class="sr-only">{m.papers()}</span>
						</div>
					</th>
				{/if}
				<th><span class="sr-only">{m.actions()}</span></th>
			</tr>
		</thead>
		<tbody>
			{#if children}
				{@render children()}
			{:else}
				<tr>
					<td>{m.noMembersFound()}</td>
				</tr>
			{/if}
		</tbody>
	</table>
</div>
