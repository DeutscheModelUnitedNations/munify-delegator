import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { messagesFixture } from '../seed/messages';

// Reading on purpose (docs/architecture/messages.md, "Reading"): a team inbox reads a chat only by
// its status at the end of the chat or by an answer, never by opening it; the participant is told
// that the team saw their message or is on it; everybody marks a chat unread again, from the
// header, the list or a message on; the groups are marked read all at once. The specs build on
// each other's chats, so they run in order; the fixture (e2e/seed/messages.ts, `read`) starts
// every run without any.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

const fixture = messagesFixture('read');
const DASHBOARD = `/dashboard/${fixture.conferenceId}`;
const MESSAGES = `${DASHBOARD}/messages`;
const TEAM_MESSAGES = `${DASHBOARD}/team/messages`;
const { anna, bert, carla } = fixture.delegates;
const { care } = fixture.team;

async function signedIn(
	browser: import('@playwright/test').Browser,
	{ id, startUrl }: { id: string; startUrl: string }
) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id, fixture.claims(id)), { startUrl });
	return page;
}

/** Writes a message as somebody who has agreed to the terms: it just goes. */
async function write(page: Page, text: string) {
	await page.getByTestId('chat-input').fill(text);
	await page.getByTestId('chat-send').click();
	await expect(page.getByTestId('chat-message').filter({ hasText: text })).toBeVisible();
	await expect(page.getByTestId('chat-input')).toHaveValue('');
}

const listItem = (page: Page, title: string | RegExp) =>
	page.getByTestId('chat-list').getByRole('button', { name: title });
const openChat = (page: Page, title: string | RegExp) => listItem(page, title).click();
/** The unread count a chat of the list shows */
const unreadBadge = (page: Page, title: string | RegExp) =>
	listItem(page, title).locator('.badge-primary');

test('an inbox reads a chat only on purpose, and the participant learns of it', async ({
	browser
}) => {
	const bertPage = await signedIn(browser, { id: bert.id, startUrl: MESSAGES });
	await bertPage.getByTestId('chat-new').click();
	await bertPage
		.getByTestId('chat-inbox-option')
		.filter({ hasText: 'Teilnehmendenbetreuung' })
		.click();
	await write(bertPage, 'Wann kommt die Rechnung?');
	await expect(bertPage.getByTestId('chat-acknowledgement')).toHaveCount(0);

	const carePage = await signedIn(browser, { id: care.id, startUrl: TEAM_MESSAGES });
	await openChat(carePage, /Deutschland · MRSR/);
	await expect(carePage.getByTestId('chat-message')).toContainText(['Wann kommt die Rechnung?']);
	// opening it read nothing: the chat stays unread for the inbox, and the end of it says so
	const status = carePage.getByTestId('chat-team-status');
	await expect(status).toHaveAttribute('data-status', 'NONE');
	await expect(status).toContainText(
		'Noch niemand aus dem Postfach hat diesen Chat als gelesen markiert.'
	);
	await expect(unreadBadge(carePage, /Deutschland · MRSR/)).toHaveText(/1/);
	await carePage.reload();
	await waitForHydration(carePage);
	await expect(unreadBadge(carePage, /Deutschland · MRSR/)).toHaveText(/1/);

	// "seen" reads it for the inbox and tells the participant, without a name
	await openChat(carePage, /Deutschland · MRSR/);
	await carePage.getByTestId('chat-team-status-SEEN').click();
	await expect(status).toHaveAttribute('data-status', 'SEEN');
	await expect(carePage.getByTestId('chat-team-status-line')).toContainText(
		`Gesehen · ${care.given} ${care.family}`
	);
	await expect(unreadBadge(carePage, /Deutschland · MRSR/)).toHaveCount(0);
	const acknowledgement = bertPage.getByTestId('chat-acknowledgement');
	await expect(acknowledgement).toHaveText('Das Team hat deine Nachricht gesehen und meldet sich.');
	await expect(bertPage.locator('body')).not.toContainText(care.family);

	// "we're on it" shows in the inbox's list and its filter, and to the participant
	await carePage.getByTestId('chat-team-status-IN_PROGRESS').click();
	await expect(listItem(carePage, /Deutschland · MRSR/).getByTestId('chat-list-status')).toHaveText(
		'In Arbeit'
	);
	await carePage.getByTestId('chat-status-filter-IN_PROGRESS').click();
	await expect(listItem(carePage, /Deutschland · MRSR/)).toBeVisible();
	await carePage.getByTestId('chat-status-filter-ALL').click();
	await expect(acknowledgement).toHaveAttribute('data-status', 'IN_PROGRESS');
	await expect(acknowledgement).toContainText('Das Team kümmert sich darum');

	// a new message is unread again, and the participant is told nothing until the team says so
	await write(bertPage, 'Ich brauche sie für die Schule.');
	await expect(acknowledgement).toHaveCount(0);
	await expect(unreadBadge(carePage, /Deutschland · MRSR/)).toHaveText(/1/);
	await expect(status).toContainText('Seitdem ist Neues gekommen.');
	// still being worked on, so the list keeps the label
	await expect(listItem(carePage, /Deutschland · MRSR/).getByTestId('chat-list-status')).toHaveText(
		'In Arbeit'
	);

	// an answer reads and settles it, and the end of the chat suggests the archive
	await write(carePage, 'Sie ist unterwegs.');
	await expect(status).toHaveAttribute('data-status', 'ANSWERED');
	await expect(unreadBadge(carePage, /Deutschland · MRSR/)).toHaveCount(0);
	await carePage.getByTestId('chat-status-filter-OPEN').click();
	await expect(carePage.getByText('Keine Chats mit diesem Stand.')).toBeVisible();
	await carePage.getByTestId('chat-status-filter-ALL').click();
	await openChat(carePage, /Deutschland · MRSR/);
	await carePage.getByTestId('chat-archive-suggested').click();
	await expect(carePage.getByTestId('chat-thread')).toBeHidden();

	for (const page of [bertPage, carePage]) await page.context().close();
});

test('an inbox marks a chat unread again, which takes its status back', async ({ browser }) => {
	const carePage = await signedIn(browser, { id: care.id, startUrl: TEAM_MESSAGES });
	await carePage.getByTestId('chat-archive-toggle').click();
	// a URL parameter written before the navigation of the last one is through takes that one back
	await expect(carePage).toHaveURL(/[?&]archive=1/);
	await openChat(carePage, /Deutschland · MRSR/);
	await carePage.getByTestId('chat-mark-unread').click();
	await expect(carePage.getByTestId('chat-team-status')).toHaveAttribute('data-status', 'NONE');
	await expect(unreadBadge(carePage, /Deutschland · MRSR/)).toHaveText(/1/);
	await carePage.getByTestId('chat-team-status-DONE').click();
	await expect(carePage.getByTestId('chat-team-status')).toHaveAttribute('data-status', 'DONE');
	await expect(unreadBadge(carePage, /Deutschland · MRSR/)).toHaveCount(0);
	await carePage.context().close();
});

test('a participant marks a chat unread, from the header, a message or the list', async ({
	browser
}) => {
	const bertPage = await signedIn(browser, { id: bert.id, startUrl: MESSAGES });
	await bertPage.getByTestId('chat-new').click();
	await bertPage.getByTestId('chat-contact-search').fill('frank mrgv');
	await bertPage.getByTestId('chat-contact').click();
	await write(bertPage, 'Erste Frage');
	await write(bertPage, 'Zweite Frage');

	const carlaPage = await signedIn(browser, { id: carla.id, startUrl: MESSAGES });
	// Carla sits in GV, Bert in SR: she knows him as Germany in SR
	await openChat(carlaPage, /Deutschland · MRSR/);
	await expect(unreadBadge(carlaPage, /Deutschland · MRSR/)).toHaveCount(0);

	// from the header: it stays unread while the chat is open
	await carlaPage.getByTestId('chat-menu').click();
	await carlaPage.getByTestId('chat-mark-unread').click();
	await expect(unreadBadge(carlaPage, /Deutschland · MRSR/)).toHaveText(/1/);
	await expect(carlaPage.getByTestId('chat-unread-divider')).toBeVisible();

	// from a message on: both messages are unread
	const first = carlaPage.getByTestId('chat-message').filter({ hasText: 'Erste Frage' });
	await first.hover();
	await first.getByTestId('chat-message-mark-unread').click();
	await expect(unreadBadge(carlaPage, /Deutschland · MRSR/)).toHaveText(/2/);

	// a new message reads the open chat again
	await write(bertPage, 'Dritte Frage');
	await expect(unreadBadge(carlaPage, /Deutschland · MRSR/)).toHaveCount(0);

	// from the list, without opening it
	await carlaPage.goto(MESSAGES);
	const item = listItem(carlaPage, /Deutschland · MRSR/);
	await item.hover();
	await carlaPage.getByRole('button', { name: 'Als ungelesen markieren' }).click();
	await expect(unreadBadge(carlaPage, /Deutschland · MRSR/)).toHaveText(/1/);
	await item.hover();
	await carlaPage.getByRole('button', { name: 'Als gelesen markieren' }).click();
	await expect(unreadBadge(carlaPage, /Deutschland · MRSR/)).toHaveCount(0);

	for (const page of [bertPage, carlaPage]) await page.context().close();
});

test('the groups are marked read all at once', async ({ browser }) => {
	const bertPage = await signedIn(browser, { id: bert.id, startUrl: MESSAGES });
	await bertPage.getByTestId('chat-start-option').filter({ hasText: 'Meine Delegation' }).click();
	await write(bertPage, 'Treffen wir uns vor der Sitzung?');
	await write(bertPage, 'Um 9 Uhr am Eingang.');

	const annaPage = await signedIn(browser, { id: anna.id, startUrl: MESSAGES });
	const markAll = annaPage.getByTestId('chat-mark-groups-read');
	await expect(markAll).toBeVisible();
	await markAll.click();
	await expect(annaPage.getByTestId('chat-list').locator('.badge-primary')).toHaveCount(0);
	await expect(markAll).toHaveCount(0);

	for (const page of [bertPage, annaPage]) await page.context().close();
});
