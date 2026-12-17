<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { afterNavigate } from '$app/navigation';
	import {
		releaseOpenNavCallback,
		setHeaderStatus
	} from '#lib/state/authenticatedHeaderStatus.svelte.js';
	import { onMount, type Snippet } from 'svelte';
	import { applyNavRail, navRailActive, setNavRail } from '#lib/state/sideNavRail.svelte.js';
	import { tapOpensRail } from '#lib/helpers/sideNavRail';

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
		// A tap opened it over the page; a mouse keeps it open until it leaves
		if (!mouseInside) peek = false;
	});

	// --- The rail (`#lib/helpers/sideNavRail`) ---
	// From `sm` up the menu can be folded to its icons. Hovering it, tapping it or tabbing into it
	// opens it over the page ("peek") without moving anything: the folded panel is the same menu,
	// only clipped, so every icon stays where it is in the full one. Leaving folds it back.
	// Looks come from CSS (`data-nav-rail` on `<html>`, set before the first paint by `app.html`);
	// `rail` is for behaviour only, and false until mounted so the server's markup hydrates.

	applyNavRail();
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});
	const rail = $derived(mounted && navRailActive());

	let peek = $state(false);
	let panel: HTMLDivElement | undefined = $state();
	let lastPointer = '';
	// The mouse is over the panel: then it stays open (it closes when the mouse leaves), whatever
	// the focus does. Not the last press, which may be long ago when the keyboard takes over.
	let mouseInside = false;
	// Whether it was open when the press began: a tap focuses the link before its click, and focus
	// opens it, so by the click it would always count as open and the link would be followed
	let peekOnPress = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	/** Opens after a short hover, so the pointer passing over on its way to the page does nothing;
	 * closes a little after leaving, forgiving a slight overshoot. */
	function peekLater(open: boolean) {
		clearTimeout(timer);
		timer = setTimeout(() => (peek = open), open ? 150 : 300);
	}

	$effect(() => {
		if (!rail) {
			clearTimeout(timer);
			peek = false;
		}
	});
	$effect(() => () => clearTimeout(timer));

	// A tap or click outside closes it at once
	$effect(() => {
		if (!peek) return;
		const outside = (event: PointerEvent) => {
			if (event.target instanceof Node && !panel?.contains(event.target)) peek = false;
		};
		document.addEventListener('pointerdown', outside);
		return () => document.removeEventListener('pointerdown', outside);
	});

	function onpointerdown(event: PointerEvent) {
		lastPointer = event.pointerType;
		peekOnPress = peek;
	}

	function onpointerenter(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		mouseInside = true;
		if (rail) peekLater(true);
	}

	function onpointerleave(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		mouseInside = false;
		if (rail) peekLater(false);
	}

	/** Touch has no hover: the first tap on the folded rail opens it instead of following a link */
	function onclickcapture(event: MouseEvent) {
		const onToggle =
			event.target instanceof Element && event.target.closest('[data-nav-toggle]') !== null;
		if (
			!tapOpensRail({
				rail,
				peek: peekOnPress,
				pointerType: lastPointer,
				onToggle,
				detail: event.detail
			})
		)
			return;
		event.preventDefault();
		event.stopPropagation();
		clearTimeout(timer);
		peek = true;
	}

	function onfocusin() {
		if (!rail) return;
		clearTimeout(timer);
		peek = true;
	}

	function onfocusout(event: FocusEvent) {
		if (event.relatedTarget instanceof Node && panel?.contains(event.relatedTarget)) return;
		if (!mouseInside) peek = false;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') closePeek();
	}

	/** Folds it back and takes the focus out, which would open it again */
	function closePeek() {
		// a hover begun just before must not open it again
		clearTimeout(timer);
		peek = false;
		const focused = document.activeElement;
		if (focused instanceof HTMLElement && panel?.contains(focused)) focused.blur();
	}

	function toggleRail() {
		clearTimeout(timer);
		peek = false;
		setNavRail(!rail);
	}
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
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={panel}
		data-nav-panel
		data-peek={peek || undefined}
		onclick={closeOnAction}
		{onclickcapture}
		onpointerdowncapture={onpointerdown}
		{onpointerenter}
		{onpointerleave}
		{onfocusin}
		{onfocusout}
		{onkeydown}
		class="panel bg-base-100 rounded-box h-full w-60 overflow-x-hidden overflow-y-auto px-3 py-2 shadow-lg sm:bg-transparent sm:shadow-none"
	>
		<!-- Top right, shown only while the menu is hovered (or focused, or on touch screens):
		folds the menu, or keeps the opened rail open -->
		<div class="-mb-1 hidden h-7 justify-end sm:flex">
			<button
				type="button"
				data-nav-toggle
				class="nav-toggle btn btn-ghost btn-xs btn-square text-base-content/40 hover:text-base-content focus-visible:text-base-content"
				aria-label={rail ? m.navKeepMenuOpen() : m.navCollapseMenu()}
				title={rail ? m.navKeepMenuOpen() : m.navCollapseMenu()}
				onclick={toggleRail}
			>
				<i
					aria-hidden="true"
					class={['ph-duotone text-base', rail ? 'ph-push-pin' : 'ph-sidebar-simple']}
				></i>
			</button>
		</div>
		<!-- Laid out at the full width always, so folding only clips it -->
		<div class="sm:w-54">
			{@render children()}
		</div>
	</div>
</nav>

<style>
	/* The rail: one column of icons, the width of an entry's icon with its padding */
	@media (min-width: 640px) {
		nav {
			/* the column itself changes at once: the panel is laid out wider than a growing column */
			--rail-width: 4.25rem;
		}
		:global(html[data-nav-rail]) nav {
			width: var(--rail-width);
		}
		:global(html[data-nav-rail]) .panel {
			position: absolute;
			inset-block: 0;
			left: 0;
			width: var(--rail-width);
			/* a little spring on the way out */
			transition:
				width 220ms cubic-bezier(0.34, 1.3, 0.64, 1),
				box-shadow 200ms ease-out,
				background-color 200ms ease-out;
			scrollbar-width: none;
		}
		:global(html[data-nav-rail]) .panel[data-peek] {
			width: 15rem;
			background-color: var(--color-base-100);
			box-shadow:
				0 10px 25px -5px rgb(0 0 0 / 0.15),
				0 8px 10px -6px rgb(0 0 0 / 0.1);
			scrollbar-width: thin;
			transition:
				width 200ms cubic-bezier(0.34, 1.3, 0.64, 1),
				box-shadow 150ms ease-out,
				background-color 150ms ease-out;
		}
		/* Folded, only the icons show: labels, arrows and dots fade (the dot is redrawn on the icon) */
		:global(html[data-nav-rail])
			.panel:not([data-peek])
			:global(.menu li > :is(a, button, span) > :not(i:first-child, .nav-rail-keep)) {
			opacity: 0;
		}
		.panel :global(.menu li > :is(a, button, span) > *) {
			transition: opacity 150ms ease-out;
		}
		/* …and the open page's mark (and a to-do's tint) ends as far from the rail's edge as it starts, rounded, instead
		   of being cut off. Only `NavMenuButton`s (`data-nav-entry`), whose labels never wrap. */
		.panel :global([data-nav-entry]) {
			transition: max-width 200ms ease-out;
		}
		:global(html[data-nav-rail]) .panel:not([data-peek]) :global([data-nav-entry]) {
			max-width: calc(var(--rail-width) - 1.5rem);
		}
		/* …and the dividers span the same width, centred on the icons */
		.panel :global(.menu .divider) {
			transition: max-width 200ms ease-out;
		}
		:global(html[data-nav-rail]) .panel:not([data-peek]) :global(.menu .divider) {
			max-width: calc(var(--rail-width) - 1.5rem);
		}
		/* Folded, a group's entries stand in the one column too: the indent and its guide line come
		   back as it opens, sliding the entries into place */
		.panel :global(.menu li > ul) {
			transition:
				margin-inline-start 200ms ease-out,
				padding-inline-start 200ms ease-out;
		}
		.panel :global(.menu li > ul::before) {
			transition: opacity 150ms ease-out;
		}
		:global(html[data-nav-rail]) .panel:not([data-peek]) :global(.menu li > ul) {
			margin-inline-start: 0;
			padding-inline-start: 0;
		}
		:global(html[data-nav-rail]) .panel:not([data-peek]) :global(.menu li > ul::before) {
			opacity: 0;
		}
	}

	/* The toggle stays out of sight until the pointer is on the menu. Touch screens have no hover,
	   so there it always shows. */
	@media (hover: hover) {
		.nav-toggle {
			opacity: 0;
			transition: opacity 150ms ease-out;
		}
		.panel:hover .nav-toggle,
		.panel[data-peek] .nav-toggle,
		.nav-toggle:focus-visible {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		nav,
		.panel {
			transition: none !important;
		}
	}
</style>
