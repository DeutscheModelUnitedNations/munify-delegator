import { describe, expect, it } from 'vitest';
import { nextThemeChoice, resolvedTheme, storedThemeChoice } from './theme';

describe('storedThemeChoice', () => {
	it('accepts light and dark, everything else follows the system', () => {
		expect(storedThemeChoice('light')).toBe('light');
		expect(storedThemeChoice('dark')).toBe('dark');
		expect(storedThemeChoice('system')).toBe('system');
		expect(storedThemeChoice(null)).toBe('system');
		expect(storedThemeChoice('undefined')).toBe('system');
	});
});

describe('resolvedTheme', () => {
	it('follows the system until someone chooses', () => {
		expect(resolvedTheme({ choice: 'system', systemPrefersDark: true })).toBe('dark');
		expect(resolvedTheme({ choice: 'system', systemPrefersDark: false })).toBe('light');
	});

	it('keeps a choice whatever the system says', () => {
		expect(resolvedTheme({ choice: 'light', systemPrefersDark: true })).toBe('light');
		expect(resolvedTheme({ choice: 'dark', systemPrefersDark: false })).toBe('dark');
	});
});

describe('nextThemeChoice', () => {
	it('cycles system, light, dark', () => {
		expect(nextThemeChoice('system')).toBe('light');
		expect(nextThemeChoice('light')).toBe('dark');
		expect(nextThemeChoice('dark')).toBe('system');
	});
});
