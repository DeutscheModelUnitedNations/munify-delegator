/**
 * Light or dark: the DMUN themes (`app.css`) under `data-theme` on `<html>`. It follows the
 * system's colour scheme until someone chooses on this device (footer `ThemeSwitcher`, cycling
 * system → light → dark). `src/app.html` repeats `resolvedTheme` before the first paint.
 */

export const THEME_STORAGE_KEY = 'theme';

const THEME_CHOICES = ['system', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];
export type Theme = Exclude<ThemeChoice, 'system'>;

/** What was chosen on this device; anything else (nothing stored) follows the system. */
export function storedThemeChoice(stored: string | null): ThemeChoice {
	return stored === 'light' || stored === 'dark' ? stored : 'system';
}

export function resolvedTheme({
	choice,
	systemPrefersDark
}: {
	choice: ThemeChoice;
	systemPrefersDark: boolean;
}): Theme {
	if (choice !== 'system') return choice;
	return systemPrefersDark ? 'dark' : 'light';
}

export function nextThemeChoice(choice: ThemeChoice): ThemeChoice {
	return THEME_CHOICES[(THEME_CHOICES.indexOf(choice) + 1) % THEME_CHOICES.length];
}
