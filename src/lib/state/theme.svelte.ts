import { browser } from '$app/env';
import { MediaQuery } from 'svelte/reactivity';
import { COLORS } from '@deutschemodelunitednations/munify-brand';
import {
	THEME_STORAGE_KEY,
	nextThemeChoice,
	resolvedTheme,
	storedThemeChoice,
	type Theme,
	type ThemeChoice
} from '#lib/helpers/theme';

// Only ever written in the browser: on the server every request reads 'system' and light
const systemDark = new MediaQuery('prefers-color-scheme: dark');
let choice = $state<ThemeChoice>(browser ? readChoice() : 'system');

function readChoice(): ThemeChoice {
	try {
		return storedThemeChoice(localStorage.getItem(THEME_STORAGE_KEY));
	} catch {
		return 'system';
	}
}

export function themeChoice(): ThemeChoice {
	return choice;
}

/** The theme on screen; reactive, so maps and the like can follow it */
export function currentTheme(): Theme {
	return resolvedTheme({ choice, systemPrefersDark: systemDark.current });
}

export function cycleTheme() {
	choice = nextThemeChoice(choice);
	try {
		localStorage.setItem(THEME_STORAGE_KEY, choice);
	} catch {
		// Private mode: it still applies until the page is left
	}
}

/**
 * Keeps `data-theme` on the chosen or the system's theme. `src/app.html` set it before the first
 * paint; the root layout calls this once.
 */
export function applyTheme() {
	$effect(() => {
		const theme = currentTheme();
		document.documentElement.dataset.theme = theme;
		// BrandHead's theme colours follow the system; the installed app's title bar follows the choice
		for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
			meta.setAttribute('content', theme === 'dark' ? COLORS.navy : COLORS.white);
		}
	});
}
