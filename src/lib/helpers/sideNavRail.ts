/**
 * The side navigation folded to a rail of icons (`SideNavigationDrawer`). From `sm` up it is
 * either the full menu or the rail; below `sm` it is the burger's drawer and never a rail. The
 * choice is kept per browser in a cookie; without one, cramped screens (narrow, or as low as a
 * phone held sideways) get the rail. `src/app.html` repeats `navIsRail` before the first paint,
 * setting `data-nav-rail` on `<html>`, which the `nav-rail`/`nav-folded` variants (`app.css`) read.
 */

const NAV_RAIL_COOKIE = 'nav-rail';

export type NavRailChoice = 'auto' | 'rail' | 'full';

/** Below this the menu is the burger's drawer (Tailwind's `sm`) */
const DRAWER_BELOW_WIDTH = 640;
/** Without a choice, narrower or lower screens get the rail */
const AUTO_RAIL_BELOW_WIDTH = 1024;
const AUTO_RAIL_BELOW_HEIGHT = 600;

/** The choice in a `document.cookie` string; anything else is `auto`. */
export function navRailChoiceFromCookies(cookies: string): NavRailChoice {
	const value = cookies
		.split(';')
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${NAV_RAIL_COOKIE}=`))
		?.slice(NAV_RAIL_COOKIE.length + 1);
	return value === 'rail' || value === 'full' ? value : 'auto';
}

export function navIsRail({
	choice,
	width,
	height
}: {
	choice: NavRailChoice;
	width: number;
	height: number;
}): boolean {
	if (width < DRAWER_BELOW_WIDTH) return false;
	if (choice !== 'auto') return choice === 'rail';
	return width < AUTO_RAIL_BELOW_WIDTH || height < AUTO_RAIL_BELOW_HEIGHT;
}

/** A year, site-wide, readable by `app.html`'s script */
export function navRailCookie(choice: NavRailChoice): string {
	return `${NAV_RAIL_COOKIE}=${choice}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Touch has no hover: a click on the folded rail (folded when the press began) (not on its toggle) opens it instead of following
 * the link, unless a mouse made it. Keyboard "clicks" (`detail` 0) come with focus, which opened it
 * already.
 */
export function tapOpensRail({
	rail,
	peek,
	pointerType,
	onToggle,
	detail
}: {
	rail: boolean;
	peek: boolean;
	pointerType: string;
	onToggle: boolean;
	detail: number;
}): boolean {
	return rail && !peek && pointerType !== 'mouse' && !onToggle && detail !== 0;
}
