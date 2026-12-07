import { expect, type Page } from './test';

/**
 * Opens a committee or topic of the paper hub's team view by its name. The server renders the
 * committees and topics, so a click right after the page loads can land before hydration attaches
 * the handler: clicked again until the group says it is expanded (never toggling it shut).
 */
export async function openPaperGroup(page: Page, name: string): Promise<void> {
	const button = page.getByRole('button', { name, exact: false });
	await expect(async () => {
		if ((await button.getAttribute('aria-expanded', { timeout: 2_000 })) !== 'true') {
			await button.click({ timeout: 2_000 });
		}
		await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 2_000 });
	}).toPass({ timeout: 15_000 });
}
