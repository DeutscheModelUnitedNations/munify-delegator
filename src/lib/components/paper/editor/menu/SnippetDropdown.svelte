<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import DropdownMenu from '#lib/components/DropdownMenu.svelte';
	import type { SnippetItem } from '../extensions/SnippetSuggestion';

	interface Props {
		snippets: SnippetItem[];
		onSelect: (snippet: SnippetItem) => void;
	}

	let { snippets, onSelect }: Props = $props();
</script>

<li class="md:tooltip md:tooltip-bottom" data-tip={m.snippets()}>
	<!-- the wrapper is the toolbar's item, so the menu's own summary keeps its look -->
	<div>
		<DropdownMenu
			label={m.snippets()}
			triggerClass="flex cursor-pointer items-center gap-1"
			menuClass="w-56"
		>
			{#snippet trigger()}
				<i aria-hidden="true" class="ph-duotone ph-bookmark-simple"></i>
				<i aria-hidden="true" class="ph-duotone ph-caret-down text-[10px] opacity-60"></i>
				<span class="sr-only">{m.snippets()}</span>
			{/snippet}
			{#if snippets.length === 0}
				<li class="disabled">
					<span class="text-base-content/50 cursor-default text-sm">
						{m.noSnippetsYet()}
					</span>
				</li>
			{:else}
				{#each snippets as snippet (snippet.id)}
					<li>
						<button type="button" class="cursor-pointer" onclick={() => onSelect(snippet)}>
							<i aria-hidden="true" class="ph-duotone ph-bookmark-simple text-primary"></i>
							<span class="truncate">{snippet.name}</span>
						</button>
					</li>
				{/each}
			{/if}
		</DropdownMenu>
	</div>
</li>
