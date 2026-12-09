<script lang="ts">
	import { logger } from '#lib/logger';
	import { fly } from 'svelte/transition';
	import type { ResolvedPathname } from '$app/types';
	import { revealAfter } from './revealAfter';

	interface Props {
		caption?: string;
		choices: {
			icon: string;
			title: string;
			class?: string;
			onClick?: () => void;
			/** A dashboard path, possibly with a query (`applyHref`). */
			href?: ResolvedPathname | `${ResolvedPathname}?${string}`;
		}[];
		delay?: number;
	}

	let { caption, choices, delay = 0 }: Props = $props();
</script>

<div
	{@attach revealAfter(delay)}
	class="flex w-full flex-col gap-2 py-6"
	in:fly={{ y: 10, duration: 300, delay }}
>
	{#if caption}
		<h3 class="w-full text-center text-sm tracking-wider uppercase">
			{caption}
		</h3>
	{/if}

	{#each choices as btn (btn.title)}
		{#if btn.href}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- applyHref resolves it -->
			<a class="btn w-full {btn.class ?? ''}" href={btn.href}>
				{#if btn.icon}
					<i aria-hidden="true" class={`ph-duotone ph-${btn.icon} w-5`}></i>
				{/if}
				<div>{btn.title}</div>
			</a>
		{:else}
			<button
				class="btn w-full {btn.class ?? ''}"
				onclick={() => {
					if (btn.onClick) {
						btn.onClick();
					} else {
						logger.warn('No onClick handler provided');
					}
				}}
			>
				{#if btn.icon}
					<i aria-hidden="true" class={`ph-duotone ph-${btn.icon} w-5`}></i>
				{/if}
				<div>{btn.title}</div>
			</button>
		{/if}
	{/each}
</div>
