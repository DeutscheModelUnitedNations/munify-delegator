<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	interface Props {
		active: boolean;
		disabled?: boolean;
		title: string;
		icon?: string;
		onclick?: () => void;
		/** A tab that is a page of its own: a link. Without it the tab is a button. */
		href?: ResolvedPathname;
	}
	let { active, disabled = false, title, icon, onclick, href }: Props = $props();
</script>

{#snippet label()}
	<span class="inline-flex items-center gap-2 {active && 'font-bold'}">
		{#if icon}
			<i aria-hidden="true" class="ph-duotone ph-{icon.replace(/^ph-/, '')}"></i>
		{/if}
		{title}
	</span>
{/snippet}

{#if href}
	<a
		role="tab"
		class="tab shrink-0 whitespace-nowrap {active && 'tab-active'} {disabled && 'tab-disabled'}"
		aria-selected={active}
		aria-disabled={disabled}
		tabindex={disabled ? -1 : 0}
		{onclick}
		href={disabled ? undefined : href}
	>
		{@render label()}
	</a>
{:else}
	<button
		type="button"
		role="tab"
		class="tab shrink-0 whitespace-nowrap {active && 'tab-active'}"
		aria-selected={active}
		{disabled}
		{onclick}
	>
		{@render label()}
	</button>
{/if}
