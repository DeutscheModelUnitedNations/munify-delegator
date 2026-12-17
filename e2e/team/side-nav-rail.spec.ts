import type { Page } from '@playwright/test';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { E2E_ASSIGNMENT_ADMIN_ID, E2E_CONFERENCE_ID } from '../seed/seed';

// Read only: the side navigation folded to its rail (`SideNavigationDrawer`,
// `#lib/helpers/sideNavRail`). The choice lives in a cookie of the browser context, so every
// test starts from the screen's default.

const START = `/dashboard/${E2E_CONFERENCE_ID}/team/stats`;

const menu = (page: Page) =>
	page.getByRole('navigation', { name: /seitennavigation|page navigation/i });
const panel = (page: Page) => page.locator('[data-nav-panel]');
const toggle = (page: Page) => page.locator('[data-nav-toggle]');

async function signIn(page: Page) {
	await loginAs(page, fixedTestUser(E2E_ASSIGNMENT_ADMIN_ID, { roles: ['admin'] }), {
		startUrl: START
	});
	await waitForHydration(page);
	await expect(panel(page).locator('a').first()).toBeAttached({ timeout: 20_000 });
}

/** Where each entry's icon stands, top to bottom: the rail must not move them up or down */
const iconTops = (page: Page) =>
	panel(page)
		.locator('.menu li > :is(a, button, span) > i:first-child')
		.evaluateAll((icons) => icons.map((icon) => Math.round(icon.getBoundingClientRect().top)));

/** Chooses the rail on this browser, as the toggle would, and loads the page again */
async function chooseRail(page: Page) {
	await page.evaluate(() => {
		document.cookie = 'nav-rail=rail; path=/';
	});
	await page.goto(START);
	await waitForHydration(page);
}

const panelWidth = async (page: Page) => (await panel(page).boundingBox())?.width ?? 0;

/** Waits for the panel's width to settle at about `width` (it springs a little on the way) */
async function expectPanelWidth(page: Page, width: number) {
	await expect.poll(() => panelWidth(page)).toBeGreaterThan(width - 4);
	await expect.poll(() => panelWidth(page)).toBeLessThan(width + 4);
}

test.describe('on a desktop screen', () => {
	test.use({ viewport: { width: 1280, height: 800 } });

	test('the menu folds to a rail that opens over the page on hover', async ({ page }) => {
		test.setTimeout(120_000);
		await signIn(page);
		const participants = menu(page).getByRole('link', { name: /teilnehmende|participants/i });

		// Wide enough: the full menu, its toggle out of sight until the pointer is on it
		await expectPanelWidth(page, 240);
		await page.mouse.move(900, 400);
		await expect(toggle(page)).toHaveCSS('opacity', '0');
		await panel(page).hover();
		await expect(toggle(page)).toHaveCSS('opacity', '1');
		await expect(toggle(page)).toHaveAccessibleName(/einklappen|collapse/i);
		const fullTops = await iconTops(page);

		// Folding leaves the icons, at the same height
		await toggle(page).click();
		await page.mouse.move(900, 400);
		await expectPanelWidth(page, 68);
		await expect(page.locator('html')).toHaveAttribute('data-nav-rail');
		await expect(participants.locator('span').first()).toHaveCSS('opacity', '0');
		expect(await iconTops(page)).toEqual(fullTops);

		// Hovering opens it over the page (the page beside it does not move) ...
		const pageLeft = (await page.locator('main').first().boundingBox())?.x;
		await participants.hover();
		await expect(panel(page)).toHaveAttribute('data-peek');
		await expectPanelWidth(page, 240);
		await expect(participants.locator('span').first()).toHaveCSS('opacity', '1');
		expect((await page.locator('main').first().boundingBox())?.x).toBe(pageLeft);
		expect(await iconTops(page)).toEqual(fullTops);
		await expect(toggle(page)).toHaveAccessibleName(/offen halten|keep menu open/i);

		// ... and leaving folds it back
		await page.mouse.move(900, 400);
		await expect(panel(page)).not.toHaveAttribute('data-peek');
		await expectPanelWidth(page, 68);

		// The choice outlives the page
		await page.goto(START);
		await waitForHydration(page);
		await expect(page.locator('html')).toHaveAttribute('data-nav-rail');
		await expectPanelWidth(page, 68);

		// The pin keeps it open again
		await panel(page).hover();
		await expect(panel(page)).toHaveAttribute('data-peek');
		await toggle(page).click();
		await expect(page.locator('html')).not.toHaveAttribute('data-nav-rail');
		await page.mouse.move(900, 400);
		await expectPanelWidth(page, 240);
	});

	test('a pointer passing over the rail does not open it', async ({ page }) => {
		await signIn(page);
		await chooseRail(page);
		await expectPanelWidth(page, 68);

		const box = await panel(page).boundingBox();
		if (!box) throw new Error('no panel');
		await page.mouse.move(box.x + 30, box.y + 200);
		await page.mouse.move(900, box.y + 200);
		// longer than the delay before it opens
		await page.waitForTimeout(400);
		await expect(panel(page)).not.toHaveAttribute('data-peek');
	});

	test('the keyboard opens the rail and Escape folds it', async ({ page }) => {
		await signIn(page);
		await chooseRail(page);

		await menu(page)
			.getByRole('link', { name: /teilnehmende|participants/i })
			.focus();
		await expect(panel(page)).toHaveAttribute('data-peek');
		await page.keyboard.press('Escape');
		await expect(panel(page)).not.toHaveAttribute('data-peek');
	});

	test('focus leaving folds it even after an earlier mouse click in the menu', async ({ page }) => {
		await signIn(page);
		await chooseRail(page);

		// a click with the mouse that leads nowhere, then the mouse leaves and the rail folds
		await panel(page).locator('li.menu-title').first().click();
		await page.mouse.move(900, 400);
		await expect(panel(page)).not.toHaveAttribute('data-peek');

		const link = menu(page).getByRole('link', { name: /teilnehmende|participants/i });
		await link.focus();
		await expect(panel(page)).toHaveAttribute('data-peek');
		await link.blur();
		await expect(panel(page)).not.toHaveAttribute('data-peek');
	});

	test('Escape is not undone by a hover that began just before', async ({ page }) => {
		await signIn(page);
		await chooseRail(page);

		await menu(page)
			.getByRole('link', { name: /teilnehmende|participants/i })
			.focus();
		await expect(panel(page)).toHaveAttribute('data-peek');
		const box = await panel(page).boundingBox();
		if (!box) throw new Error('The menu has no box');
		await page.mouse.move(box.x + 30, box.y + 200);
		await page.keyboard.press('Escape');
		await page.waitForTimeout(400);
		await expect(panel(page)).not.toHaveAttribute('data-peek');
	});
});

test.describe('on a phone held sideways', () => {
	test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

	test('the rail is the default, and a tap opens it before an entry is followed', async ({
		page
	}) => {
		test.setTimeout(120_000);
		await signIn(page);
		await expect(page.locator('html')).toHaveAttribute('data-nav-rail');
		await expectPanelWidth(page, 68);
		// no hover here: the toggle stays in sight
		await expect(toggle(page)).toHaveCSS('opacity', '1');

		const participants = menu(page).getByRole('link', { name: /teilnehmende|participants/i });
		await participants.tap();
		await expect(panel(page)).toHaveAttribute('data-peek');
		await expect(page).toHaveURL(new RegExp(`${START}$`));

		await participants.tap();
		await expect(page).toHaveURL(new RegExp(`/dashboard/${E2E_CONFERENCE_ID}/team/participants`), {
			timeout: 20_000
		});
		await expect(panel(page)).not.toHaveAttribute('data-peek');
	});
});

test.describe('on a phone held upright', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

	test('the menu stays the burger drawer, never a rail', async ({ page }) => {
		await signIn(page);
		await chooseRail(page);
		await expect(page.locator('html')).not.toHaveAttribute('data-nav-rail');
		await expect(toggle(page)).toBeHidden();
		await expect(menu(page)).toBeHidden();
	});
});
