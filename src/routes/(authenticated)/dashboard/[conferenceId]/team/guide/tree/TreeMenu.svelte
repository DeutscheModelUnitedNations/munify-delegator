<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import DropdownMenu from '#lib/components/DropdownMenu.svelte';
	import type { TreeMenuItem } from './treeMenu';

	/** The "…" menu of a row or heading of the guide tree. Closes on a choice or a click elsewhere. */
	let { items, label = m.guideTreeActions() }: { items: readonly TreeMenuItem[]; label?: string } =
		$props();
</script>

<DropdownMenu
	{label}
	class="shrink-0"
	triggerClass="btn btn-ghost btn-xs btn-square"
	menuClass="z-30 w-64 p-1"
>
	{#each items as item, index (index)}
		<li class={[item.disabled && 'menu-disabled', item.indent && 'ps-4']}>
			{#if item.onSelect}
				<button
					type="button"
					class={item.danger ? 'text-error' : ''}
					disabled={item.disabled}
					onclick={() => item.onSelect?.()}
				>
					{#if item.icon}<i class="ph-duotone {item.icon}" aria-hidden="true"></i>{/if}
					{item.label}
				</button>
			{:else}
				<span class="menu-title">{item.label}</span>
			{/if}
		</li>
	{/each}
</DropdownMenu>
