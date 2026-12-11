import { test, expect } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { MESSAGE_STATISTICS } from '../seed/messageStatistics';

// The statistics are an overview of topic cards and one page per topic, split into chapters.
// The cards lead to a topic and straight to its chapters; the tabs keep the filter in view.

const { conferenceId, caraId } = MESSAGE_STATISTICS;

test('the overview leads to a topic and to its chapters', async ({ page }) => {
	await loginAs(page, fixedTestUser(caraId), {
		startUrl: `/dashboard/${conferenceId}/team/stats`
	});

	await expect(page.getByText('Gerade offen')).toBeVisible();
	await page.getByRole('link', { name: 'Nachrichten öffnen' }).click();
	await expect(page).toHaveURL(new RegExp(`/team/stats/messages$`));

	// the chapter list names every question of the page, each a section of its own
	const chapters = page.getByRole('navigation', { name: 'Kapitel' });
	await expect(chapters.getByRole('link')).toHaveCount(4);
	await expect(page.getByRole('region', { name: 'Wer schreibt wem?', exact: true })).toBeAttached();

	// the filter stays in the bar above every topic
	await expect(page.getByLabel('Filter')).toBeVisible();

	// back on the overview, a chapter link opens the topic at that chapter
	await page.getByRole('tab', { name: 'Übersicht' }).click();
	await page.getByRole('link', { name: 'Sind die Gremien voll?' }).click();
	await expect(page).toHaveURL(new RegExp(`/team/stats/roles#committees$`));
	await expect(page.getByRole('heading', { name: 'Sind die Gremien voll?' })).toBeVisible();
});
