import type { Page } from '@playwright/test';
import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_PREP_CONFERENCE_ID,
	E2E_PREP_PARTICIPANT_USER_ID,
	E2E_UNRELEASED_CONFERENCE_ID,
	E2E_UNRELEASED_PARTICIPANT_USER_ID
} from '../seed/seed';

// Read only: the participants' side navigation mirrors the dashboard's quick links
// (#lib/data/participantNav), so it only needs fixtures with and without released roles.

const menu = (page: Page) => page.getByRole('navigation', { name: 'Seitennavigation' });

test('a seated delegate finds the quick links in the side navigation', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_PREP_PARTICIPANT_USER_ID), {
		startUrl: `/dashboard/${E2E_PREP_CONFERENCE_ID}`
	});

	const nav = menu(page);
	await expect(nav.getByRole('link', { name: 'Übersicht', exact: true })).toBeVisible({
		timeout: 20_000
	});
	await expect(nav.getByText('Zu erledigen', { exact: true })).toBeVisible();
	await expect(nav.getByText('Konferenz', { exact: true })).toBeVisible();
	await expect(nav.getByText('Beitragszahlung')).toBeVisible();
	await expect(nav.getByRole('link', { name: 'Plätze der Konferenz' })).toBeVisible();

	// The menu leads from page to page and marks where the delegate is
	await nav.getByRole('link', { name: 'Plätze der Konferenz' }).click();
	await expect(page).toHaveURL(new RegExp(`/dashboard/${E2E_PREP_CONFERENCE_ID}/seats`));
	await expect(nav.getByRole('link', { name: 'Plätze der Konferenz' })).toHaveClass(/menu-active/);
	// The overview entry is the way back, so the page's own one steps aside
	await expect(page.getByRole('link', { name: 'Zurück zur Übersicht' })).toBeHidden();
});

test('the menu keeps the messages entry when the chats cannot be loaded', async ({ page }) => {
	// Only the browser asks for the chats over HTTP; the unread dot is all that is lost
	await page.route('**/api/graphql**', (route) => {
		const sent = `${route.request().url()} ${route.request().postData() ?? ''}`;
		if (!sent.includes('lastMessageAt')) return route.fallback();
		return route.fulfill({ status: 500, body: 'refused' });
	});
	await loginAs(page, fixedTestUser(E2E_PREP_PARTICIPANT_USER_ID), {
		startUrl: `/dashboard/${E2E_PREP_CONFERENCE_ID}/seats`
	});

	await expect(page.getByRole('heading', { name: 'Plätze der Konferenz', level: 1 })).toBeVisible({
		timeout: 20_000
	});
	await menu(page).getByRole('link', { name: 'Nachrichten' }).click();
	await expect(page).toHaveURL(new RegExp(`/dashboard/${E2E_PREP_CONFERENCE_ID}/messages`));
});

test('before the roles are released only what needs no role is offered', async ({ page }) => {
	await loginAs(page, fixedTestUser(E2E_UNRELEASED_PARTICIPANT_USER_ID), {
		startUrl: `/dashboard/${E2E_UNRELEASED_CONFERENCE_ID}`
	});

	const nav = menu(page);
	await expect(nav.getByRole('link', { name: 'Übersicht', exact: true })).toBeVisible({
		timeout: 20_000
	});
	await expect(nav.getByText('Zu erledigen', { exact: true })).toHaveCount(0);
	await expect(nav.getByText('Beitragszahlung')).toHaveCount(0);
	await expect(nav.getByText('Postalische Anmeldung')).toHaveCount(0);
});

test('a visitor gets no side navigation', async ({ page }) => {
	await page.goto(`/dashboard/${E2E_PREP_CONFERENCE_ID}`);
	await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 });
	await expect(page.locator('[data-conference-menu]')).toHaveCount(0);
});
