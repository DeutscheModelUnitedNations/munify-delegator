<!--
	@component
	A list of documents or templates to pick from: title, kind, audience, guardian flag, and for
	conference documents the published version and how many signed.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentListEntry } from './documentSettings';
	import DocumentListItem from './DocumentListItem.svelte';

	interface Props {
		documents: readonly DocumentListEntry[];
		selectedId: string | undefined;
		onSelect: (id: string) => void;
		onAdd?: () => void;
		/** Templates have no versions. */
		versioned?: boolean;
	}

	let { documents, selectedId, onSelect, onAdd, versioned = true }: Props = $props();
</script>

<nav
	aria-labelledby="document-list-heading"
	class="border-base-300 bg-base-100 rounded-box flex flex-col overflow-hidden border"
>
	<div
		class="border-base-300 bg-base-200 flex items-center justify-between gap-2 border-b py-1 ps-4 pe-1"
	>
		<h2
			id="document-list-heading"
			class="text-base-content/70 text-xs font-semibold tracking-wide uppercase"
		>
			{m.documentsTitle()}
			<span class="ms-1 font-normal">{documents.length}</span>
		</h2>
		{#if onAdd}
			<button
				type="button"
				class="btn btn-ghost btn-sm btn-square"
				aria-label={m.documentAdd()}
				title={m.documentAdd()}
				data-tour="team.documents.add"
				onclick={onAdd}
			>
				<i aria-hidden="true" class="ph-duotone ph-plus"></i>
			</button>
		{/if}
	</div>

	{#if documents.length === 0}
		<p class="p-4 text-sm opacity-70">{m.documentsEmpty()}</p>
	{:else}
		<ul
			class="menu divide-base-300 w-full divide-y p-0 [&_li>*]:rounded-none"
			data-tour="team.documents.list"
		>
			{#each documents as document (document.id)}
				<DocumentListItem
					{document}
					active={document.id === selectedId}
					{versioned}
					onSelect={() => onSelect(document.id)}
				/>
			{/each}
		</ul>
	{/if}
</nav>
