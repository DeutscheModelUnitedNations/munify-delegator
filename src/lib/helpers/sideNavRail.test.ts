import { describe, expect, it } from 'vitest';
import { navIsRail, navRailChoiceFromCookies, navRailCookie, tapOpensRail } from './sideNavRail';

describe('navRailChoiceFromCookies', () => {
	it('reads the choice among other cookies', () => {
		expect(navRailChoiceFromCookies('a=1; nav-rail=rail; b=2')).toBe('rail');
		expect(navRailChoiceFromCookies('nav-rail=full')).toBe('full');
	});

	it('falls back to auto', () => {
		expect(navRailChoiceFromCookies('')).toBe('auto');
		expect(navRailChoiceFromCookies('nav-rail=sideways')).toBe('auto');
		expect(navRailChoiceFromCookies('other-nav-rail=rail')).toBe('auto');
	});

	it('reads what navRailCookie writes', () => {
		expect(navRailChoiceFromCookies(navRailCookie('rail').split(';')[0])).toBe('rail');
	});
});

describe('navIsRail', () => {
	it('is never a rail below sm, where the menu is the drawer', () => {
		expect(navIsRail({ choice: 'rail', width: 639, height: 800 })).toBe(false);
		expect(navIsRail({ choice: 'auto', width: 400, height: 300 })).toBe(false);
	});

	it('follows a choice from sm up', () => {
		expect(navIsRail({ choice: 'rail', width: 1920, height: 1080 })).toBe(true);
		expect(navIsRail({ choice: 'full', width: 800, height: 390 })).toBe(false);
	});

	it('folds cramped screens without a choice', () => {
		// a phone held sideways
		expect(navIsRail({ choice: 'auto', width: 844, height: 390 })).toBe(true);
		// a tablet upright
		expect(navIsRail({ choice: 'auto', width: 768, height: 1024 })).toBe(true);
		// a low but wide window
		expect(navIsRail({ choice: 'auto', width: 1440, height: 560 })).toBe(true);
		expect(navIsRail({ choice: 'auto', width: 1280, height: 800 })).toBe(false);
	});
});

describe('tapOpensRail', () => {
	const tap = { rail: true, peek: false, pointerType: 'touch', onToggle: false, detail: 1 };

	it('opens the folded rail on a tap instead of following the link', () => {
		expect(tapOpensRail(tap)).toBe(true);
		expect(tapOpensRail({ ...tap, pointerType: 'pen' })).toBe(true);
	});

	it('lets the click through otherwise', () => {
		expect(tapOpensRail({ ...tap, rail: false })).toBe(false);
		expect(tapOpensRail({ ...tap, peek: true })).toBe(false);
		expect(tapOpensRail({ ...tap, pointerType: 'mouse' })).toBe(false);
		expect(tapOpensRail({ ...tap, onToggle: true })).toBe(false);
		expect(tapOpensRail({ ...tap, detail: 0 })).toBe(false);
	});
});
