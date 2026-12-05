<!--
	@component
	A conference document's heading: title, kind, the published version and since when, and how
	many signed it.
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
		/** At the end of the badges' row (save state, publish). */
		actions?: Snippet;
		kind: DocumentKind;
		version: { number: number; createdAt: Date } | null | undefined;
		/** Valid signatures; null for readers who may not count them. */
		signatures: number | null | undefined;
		/** A fixed step of the flow, named so in place of the kind. */
		step?: boolean;
	}

	let { title, kind, version, signatures, actions, step = false }: Props = $props();
</script>

<header class="flex flex-col items-start gap-2" data-tour="team.documents.status">
	{@render title()}
	<div class="flex w-full flex-wrap items-center gap-3">
		{#if step}
			<span class="badge badge-soft badge-secondary">{m.documentStepBadge()}</span>
		{:else}
			<span class="badge badge-ghost">{documentKindLabel[kind]()}</span>
		{/if}
		{#if version}
			<span class="badge badge-success badge-soft">
				{m.documentVersionNumber({ number: version.number })}
			</span>
			<span class="text-sm opacity-70">
				{m.documentPublishedAt({
					date: new Date(version.createdAt).toLocaleDateString(getLocale())
				})}
			</span>
		{:else}
			<span class="badge badge-ghost">{m.documentUnpublished()}</span>
		{/if}
		{#if kind === 'SIGNED' && typeof signatures === 'number'}
			<span class="text-sm opacity-70">{m.documentSignedCount({ count: signatures })}</span>
		{/if}
		{#if actions}<div class="ms-auto">{@render actions()}</div>{/if}
	</div>
</header>
