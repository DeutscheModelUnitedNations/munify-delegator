<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { ResolvedPathname } from '$app/types';
	import { browser } from '$app/env';
	import { page } from '$app/state';

	interface Props {
		title: string;
		href: ResolvedPathname;
		icon: string;
		active?: boolean;
		/** Stay active on the pages below `href` too, e.g. a detail page of this list. */
		includeSubpages?: boolean;
		/**
		 * Something here wants a look: a small red dot that pings sits at the end of the entry.
		 * `attentionLabel` says what, for those who cannot see the dot.
		 */
		attention?: boolean;
		attentionLabel?: string;
		/** Not open yet: shown, but not a link (as the dashboard's locked quick-link cards). */
		disabled?: boolean;
		/** A short mark at the end of the entry, such as the quick links' "!" */
		badge?: { value: string | number; type: 'info' | 'warning' | 'success' | 'error' };
	}

	let {
		title,
		href,
		icon,
		active,
		includeSubpages = false,
		attention = false,
		attentionLabel,
		disabled = false,
		badge
	}: Props = $props();

	const badgeClass = {
		info: 'badge-info',
		warning: 'badge-warning',
		success: 'badge-success',
		error: 'badge-error'
	} as const;
	function isActivePath({
		pathname,
		target,
		withSubpages
	}: {
		pathname: string;
		target: string;
		withSubpages: boolean;
	}) {
		return pathname.endsWith(target) || (withSubpages && pathname.includes(`${target}/`));
	}

	let showAsActive = $derived(
		active ??
			(browser &&
				isActivePath({ pathname: page.url.pathname, target: href, withSubpages: includeSubpages }))
	);
</script>

<li class={['w-full', disabled && 'menu-disabled']} {title}>
	{#if disabled}
		<span class="flex w-full items-center gap-2" aria-disabled="true">
			<i aria-hidden="true" class="ph-duotone {icon} w-5 text-center"></i>
			<span class="truncate">{title}</span>
			<i aria-hidden="true" class="ph-duotone ph-lock-simple ml-auto text-xs"></i>
			<span class="sr-only">{m.navEntryNotOpenYet()}</span>
		</span>
	{:else}
		<a {href} class="flex w-full items-center gap-2 {showAsActive ? 'menu-active' : ''}">
			<i aria-hidden="true" class="{showAsActive ? 'ph-fill' : 'ph-duotone'} {icon} w-5 text-center"
			></i>

			<span class="truncate">{title}</span>
			{#if badge}
				<span class="badge badge-xs {badgeClass[badge.type]} ml-auto shrink-0">{badge.value}</span>
			{/if}
			{#if attention}
				<span
					class={['relative flex size-2.5 shrink-0', !badge && 'ml-auto']}
					title={attentionLabel}
				>
					<span
						class="bg-error absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
					></span>
					<span class="bg-error relative inline-flex size-2.5 rounded-full"></span>
					{#if attentionLabel}<span class="sr-only">{attentionLabel}</span>{/if}
				</span>
			{/if}
		</a>
	{/if}
</li>
