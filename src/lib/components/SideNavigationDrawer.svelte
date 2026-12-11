<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { afterNavigate } from '$app/navigation';
	import {
		releaseOpenNavCallback,
		setHeaderStatus
	} from '#lib/state/authenticatedHeaderStatus.svelte.js';
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	/** Only the mobile drawer opens and closes; from `sm` up the menu is always shown. */
	let mobileOpen = $state(false);

	// One function for the drawer's whole life, so teardown can tell whether it still owns the
	// header's menu button
	const open = () => {
		mobileOpen = true;
	};

	$effect(() => {
		if (!mobileOpen) setHeaderStatus({ openNavCallback: open });
	});

	// Leaving for a page without a side navigation (the conference list) takes the header's menu
	// button along; otherwise it stayed, opened nothing and hid the logo on phones.
	$effect(() => () => releaseOpenNavCallback(open));

	// An entry that does something on the page rather than navigate (the tour) closes the drawer
	// itself by carrying `data-close-drawer`, so the page is not covered while it runs.
	function closeOnAction(event: MouseEvent) {
		if (event.target instanceof Element && event.target.closest('[data-close-drawer]')) {
			mobileOpen = false;
		}
	}

	afterNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;

		mobileOpen = false;
	});
</script>

<!-- Both stay mounted on mobile so they can transition; `invisible` takes the closed drawer out of
the tab order and the accessibility tree once the slide has finished. -->
<button
	aria-label={m.a11yCloseNavigation()}
	aria-hidden="true"
	tabindex="-1"
	class="fixed top-0 left-0 z-40 h-full w-full bg-black transition-opacity duration-200 sm:hidden {mobileOpen
		? 'opacity-40'
		: 'pointer-events-none opacity-0'}"
	onclick={() => (mobileOpen = false)}
></button>

<!-- `view-transition-name`: the menu stays put while the page beside it cross-fades.
`data-sveltekit-preload-code`: the code of every entry in view is fetched ahead, so opening one
waits for its data at most. -->
<nav
	aria-label={m.a11yPageNavigation()}
	class="fixed top-0 left-0 z-50 h-full py-4 pl-3 transition-[translate,visibility] duration-200 ease-out sm:visible sm:sticky sm:z-20 sm:top-[var(--header-height,0px)] sm:h-[calc(100dvh-var(--header-height,0px))] sm:w-60 sm:shrink-0 sm:translate-x-0 sm:py-0 sm:pl-0 sm:transition-none {mobileOpen
		? 'translate-x-0'
		: 'invisible -translate-x-full'}"
	style:view-transition-name="team-nav"
	data-sveltekit-preload-code="viewport"
>
	<!-- Clicks are delegated from the buttons inside, which handle the keyboard themselves -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div
		onclick={closeOnAction}
		class="bg-base-100 rounded-box h-full w-60 overflow-y-auto px-3 py-2 shadow-lg sm:bg-transparent sm:shadow-none"
	>
		{@render children()}
	</div>
</nav>
