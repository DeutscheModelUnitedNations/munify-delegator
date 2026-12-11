import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { MESSAGE_STATISTICS } from '../seed/messageStatistics';

// The statistics' messages page: counts per kind of chat, small inbox counts withheld, and
// empty states where nobody wrote yet.

const { conferenceId, emptyConferenceId, caraId, cleoId } = MESSAGE_STATISTICS;

const messagesSection = (page: Page) =>
	page.getByRole('region', { name: 'Wie viel wird geschrieben?', exact: true });

test('participant care sees what participants wrote, small inbox counts withheld', async ({
	page
}) => {
	await loginAs(page, fixedTestUser(caraId), {
		startUrl: `/dashboard/${conferenceId}/team/stats/messages`
	});
	const section = messagesSection(page);
	const stat = (title: string) => section.locator('.stat').filter({ hasText: title });
	const inbox = (name: string) => section.getByRole('row', { name });

	// Six to participant care and one to the trusted persons, five between Pia and Paul
	await expect(stat('Nachrichten insgesamt').locator('.stat-value')).toHaveText('12');
	await expect(stat('An das Team').locator('.stat-value')).toHaveText('7');
	await expect(stat('Zwischen Teilnehmenden').locator('.stat-value')).toHaveText('5');

	// The one message to the trusted persons reads <5; participant care's six would give it away
	await expect(inbox('Vertrauenspersonen')).toContainText('<5');
	await expect(inbox('Teilnehmendenbetreuung')).toContainText('verborgen');
	await expect(inbox('Teilnehmendenbetreuung')).not.toContainText('6');

	await expect(page.getByRole('heading', { name: 'Wer schreibt', exact: true })).toBeVisible();
	await expect(
		page.getByRole('heading', { name: 'Antworten des Teams', exact: true })
	).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Wer wem schreibt', exact: true })).toBeVisible();
	await expect(page.getByText('Noch keine Direktnachrichten.')).toHaveCount(0);
});

test('a conference without chats shows the empty states', async ({ page }) => {
	await loginAs(page, fixedTestUser(cleoId), {
		startUrl: `/dashboard/${emptyConferenceId}/team/stats/messages`
	});
	const section = messagesSection(page);
	await expect(section.getByText('Noch keine Nachrichten.')).toBeVisible();
	await expect(page.getByText('Noch keine Direktnachrichten.')).toBeVisible();
});
