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
		/** Not open yet: shown with a lock in place of its icon, not a link (a locked quick link). */
		disabled?: boolean;
		/**
		 * Something here is left to do (a quick link's "!"): the entry pulses softly in the warning
		 * colour, a pulsing warning sign in place of its icon. Not while it is the open page, which
		 * keeps the usual mark so it stays readable.
		 */
		warning?: boolean;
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
		warning = false
	}: Props = $props();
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
	const showWarning = $derived(warning && !showAsActive);
	const linkClass = $derived([
		'relative isolate flex w-full items-center gap-2',
		showAsActive && 'menu-active',
		// the soft pulse behind the entry; still for who asked their system for less motion
		showWarning &&
			'before:bg-warning/25 before:rounded-field before:absolute before:inset-0 before:-z-10 motion-safe:before:animate-pulse'
	]);
	const iconClass = $derived([
		'w-5 shrink-0 text-center',
		showWarning
			? 'ph-fill ph-warning text-warning motion-safe:animate-pulse'
			: [showAsActive ? 'ph-fill' : 'ph-duotone', icon]
	]);
</script>

<li class={['w-full', disabled && 'menu-disabled']} {title}>
	{#if disabled}
		<span class="flex w-full items-center gap-2" aria-disabled="true" data-nav-entry>
			<i aria-hidden="true" class="ph-duotone ph-lock-simple w-5 shrink-0 text-center"></i>
			<span class="truncate">{title}</span>
			<span class="sr-only">{m.navEntryNotOpenYet()}</span>
		</span>
	{:else}
		<a {href} class={linkClass} data-nav-entry>
			<i aria-hidden="true" class={iconClass}></i>
			{#if attention}
				<!-- the dot at the end is clipped off the folded rail (`SideNavigationDrawer`): there it
				sits on the icon -->
				<span
					aria-hidden="true"
					class="nav-rail-keep bg-error nav-folded:opacity-100 pointer-events-none absolute top-1.5 left-6 size-2 rounded-full opacity-0"
				></span>
			{/if}

			<span class="truncate">{title}</span>
			{#if warning}<span class="sr-only">{m.navEntryToDo()}</span>{/if}
			{#if attention}
				<span class="relative ml-auto flex size-2.5 shrink-0" title={attentionLabel}>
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
