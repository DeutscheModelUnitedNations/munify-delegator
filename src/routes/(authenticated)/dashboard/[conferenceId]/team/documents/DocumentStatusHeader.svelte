<!--
	@component
	A conference document's heading as one bar, kept in view (the editor's tools as its second row): an icon for its kind, the title with a line of
	facts below (kind, the published version and since when, how many signed), the actions at the end.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { DocumentKind } from '#lib/documents/schema';
	import { documentKindLabel } from '#lib/components/documents/labels';

	interface Props {
		/** The heading (`#document-heading`), editable or not. */
		title: Snippet;
		/** At the end of the bar (view switch, save state, publish). */
		actions?: Snippet;
		/** A second row: the editor's text tools. */
		tools?: Snippet;
		kind: DocumentKind;
		version: { number: number; createdAt: Date } | null | undefined;
		/** Valid signatures; null for readers who may not count them. */
		signatures: number | null | undefined;
		/** A fixed step of the flow, named so in place of the kind. */
		step?: boolean;
		/** A step the app sets: always live, never published by the team. */
		locked?: boolean;
	}

	let {
		title,
		kind,
		version,
		signatures,
		actions,
		tools,
		step = false,
		locked = false
	}: Props = $props();

	const icon = $derived(
		step ? 'ph-list-numbers' : kind === 'SIGNED' ? 'ph-signature' : 'ph-book-open-text'
	);
</script>

<header
	class="bg-base-200 border-base-300 rounded-box sticky top-16 z-10 flex flex-col border shadow-sm"
	data-tour="team.documents.status"
>
	<div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
		<div class="flex min-w-0 flex-1 items-center gap-3">
			<span
				class={[
					'rounded-field grid size-11 shrink-0 place-items-center text-2xl',
					kind === 'SIGNED' && !step
						? 'bg-primary/15 text-primary'
						: 'bg-secondary/15 text-secondary'
				]}
			>
				<i aria-hidden="true" class="ph-duotone {icon}"></i>
			</span>
			<div class="flex min-w-0 flex-col">
				{@render title()}
				<p class="flex flex-wrap items-center gap-x-2 text-sm">
					<span class="opacity-70">{step ? m.documentStepBadge() : documentKindLabel[kind]()}</span>
					<span aria-hidden="true" class="opacity-40">·</span>
					{#if locked}
						<span class="text-success flex items-center gap-1">
							<i aria-hidden="true" class="ph-duotone ph-lightning"></i>
							{m.documentStepAlwaysLive()}
						</span>
					{:else if version}
						<span class="text-success flex items-center gap-1">
							<i aria-hidden="true" class="ph-duotone ph-check-circle"></i>
							{m.documentVersionNumber({ number: version.number })}
						</span>
						<span class="opacity-70">
							{m.documentPublishedAt({
								date: new Date(version.createdAt).toLocaleDateString(getLocale())
							})}
						</span>
					{:else}
						<span class="flex items-center gap-1 opacity-70">
							<i aria-hidden="true" class="ph-duotone ph-circle-dashed"></i>
							{m.documentUnpublished()}
						</span>
					{/if}
					{#if kind === 'SIGNED' && typeof signatures === 'number'}
						<span aria-hidden="true" class="opacity-40">·</span>
						<span class="flex items-center gap-1 opacity-70">
							<i aria-hidden="true" class="ph-duotone ph-users"></i>
							{m.documentSignedCount({ count: signatures })}
						</span>
					{/if}
				</p>
			</div>
		</div>
		{#if actions}{@render actions()}{/if}
	</div>
	{@render tools?.()}
</header>
