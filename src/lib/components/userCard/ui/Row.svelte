<script lang="ts">
	import type { Snippet } from 'svelte';
	import ToneIcon, { type Tone } from './ToneIcon.svelte';

	/** One fact of a `Section`: what it is, its value below, what changes it beside it. */
	interface Props {
		icon: string;
		title: string;
		tone?: Tone;
		/** Read out but not shown, where the section's heading already says it */
		titleHidden?: boolean;
		children?: Snippet;
		actions?: Snippet;
	}

	let { icon, title, tone = 'neutral', titleHidden = false, children, actions }: Props = $props();
</script>

<div class="flex items-start gap-x-3 py-1.5">
	<!-- Beside the value, where there is one, as the actions are; else beside the title -->
	<span class={['flex items-center', children && !titleHidden ? 'mt-5 h-6' : 'h-11']}>
		<ToneIcon {icon} {tone} />
	</span>
	<div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
		<!-- As high with a value as without, so the rows of every section keep one rhythm.
		     As wide as a status's name at least, so what follows stands in one line down the section -->
		<div class="flex min-h-11 max-w-full min-w-56 flex-col justify-center gap-1">
			<span
				class={[titleHidden ? 'sr-only' : children ? 'text-base-content/60 text-xs' : 'text-sm']}
			>
				{title}
			</span>
			{#if children}
				<div class="text-sm/6">{@render children()}</div>
			{/if}
		</div>
		{#if actions}
			<!-- On the value's line, centred on it whatever their height; centred on the title without one -->
			<div
				class={[
					'flex flex-wrap items-center gap-1',
					children && !titleHidden && 'h-6 self-end',
					(!children || titleHidden) && 'min-h-11'
				]}
			>
				{@render actions()}
			</div>
		{/if}
	</div>
</div>
