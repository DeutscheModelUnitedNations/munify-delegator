import { browser } from '$app/env';
import { innerHeight, innerWidth } from 'svelte/reactivity/window';
import {
	navIsRail,
	navRailChoiceFromCookies,
	navRailCookie,
	type NavRailChoice
} from '#lib/helpers/sideNavRail';

// Only ever written in the browser: on the server nothing is known about the screen
let choice = $state<NavRailChoice>(browser ? navRailChoiceFromCookies(document.cookie) : 'auto');

/** Whether the side navigation is folded to its rail now; false on the server */
export function navRailActive(): boolean {
	if (!browser) return false;
	return navIsRail({ choice, width: innerWidth.current ?? 0, height: innerHeight.current ?? 0 });
}

/** Folds the menu (`true`) or keeps it open (`false`) on this browser from now on */
export function setNavRail(rail: boolean) {
	choice = rail ? 'rail' : 'full';
	document.cookie = navRailCookie(choice);
}

/**
 * Keeps `data-nav-rail` on `<html>` in step with the choice and the window's size. `src/app.html`
 * set it before the first paint; the side navigation calls this while it is shown.
 */
export function applyNavRail() {
	$effect(() => {
		const root = document.documentElement;
		if (navRailActive()) root.dataset.navRail = '';
		else delete root.dataset.navRail;
	});
}
