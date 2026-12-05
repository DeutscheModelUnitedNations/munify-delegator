<!--
	@component
	A conference document's heading: title, kind, the published version and since when, and how
	many signed it.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { DocumentKind } from '#lib/documents/schema';
	import { documentKindLabel } from '#lib/components/documents/labels';

	interface Props {
		title: string;
		kind: DocumentKind;
		version: { number: number; createdAt: Date } | null | undefined;
		/** Valid signatures; null for readers who may not count them. */
		signatures: number | null | undefined;
	}

	let { title, kind, version, signatures }: Props = $props();
</script>

<header class="flex flex-wrap items-center gap-3" data-tour="team.documents.status">
	<h2 id="document-heading" class="text-xl font-bold">{title}</h2>
	<span class="badge badge-ghost">{documentKindLabel[kind]()}</span>
	{#if version}
		<span class="badge badge-success badge-soft">
			{m.documentVersionNumber({ number: version.number })}
		</span>
		<span class="text-sm opacity-70">
			{m.documentPublishedAt({ date: new Date(version.createdAt).toLocaleDateString(getLocale()) })}
		</span>
	{:else}
		<span class="badge badge-ghost">{m.documentUnpublished()}</span>
	{/if}
	{#if kind === 'SIGNED' && typeof signatures === 'number'}
		<span class="text-sm opacity-70">{m.documentSignedCount({ count: signatures })}</span>
	{/if}
</header>
