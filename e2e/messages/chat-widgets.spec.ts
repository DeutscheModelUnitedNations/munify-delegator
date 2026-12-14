import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { messagesFixture } from '../seed/messages';
import { graphql } from '../support/graphql';

// Chat widgets as people use them: participant care picks one under the plus button, sees the
// preview (with a warning where the participant would not see it yet) and sends it; Anna reads the
// card and has no plus button; a chair who may not read her state sees the card greyed. Who may
// send what is e2e/authorization/chat-widgets.spec.ts (the fixture's other people). The fixture
// (e2e/seed/messages.ts, `widgets`) starts every run without chats.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

const fixture = messagesFixture('widgets');
const DASHBOARD = `/dashboard/${fixture.conferenceId}`;
const { anna } = fixture.delegates;
const { care, chair } = fixture.team;

const OPEN_TEAM = `mutation ($c: ID!, $inbox: ChatinboxEnum!, $committee: ID, $p: ID) {
	openTeamChat(conferenceId: $c, inbox: $inbox, committeeId: $committee, participantId: $p) { id }
}`;
const SEND_WIDGET = `mutation ($chat: ID!, $widget: ChatwidgetEnum!) { sendChatWidget(chatId: $chat, widget: $widget) { id } }`;

async function signedIn(
	browser: import('@playwright/test').Browser,
	{ id, startUrl }: { id: string; startUrl?: string }
) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id, fixture.claims(id)), startUrl ? { startUrl } : undefined);
	return page;
}

async function openTeamChat(page: Page, args: { inbox: string; committee?: string }) {
	const result = await graphql<{ openTeamChat: { id: string } }>({
		page,
		query: OPEN_TEAM,
		variables: { c: fixture.conferenceId, p: fixture.participantId(anna.id), ...args },
		locale: 'en'
	});
	expect(result.errors).toBeUndefined();
	return result.data?.openTeamChat?.id ?? '';
}

const widgetCard = (page: Page, title: string) =>
	page.getByTestId('chat-widget').and(page.getByRole('article', { name: title }));

test('participant care sends a widget from the picker and Anna reads it', async ({ browser }) => {
	const carePage = await signedIn(browser, { id: care.id });
	const chat = await openTeamChat(carePage, { inbox: 'PARTICIPANT_CARE' });
	await carePage.goto(`${DASHBOARD}/team/messages?chat=${chat}`);

	await carePage.getByTestId('chat-widget-open').click();
	const picker = carePage.getByTestId('chat-widget-picker');
	await expect(picker).toBeVisible();
	const options = picker.getByTestId('chat-widget-option');
	// participant care is offered the whole catalog the conference has a use for (no certificate
	// before it is over, no payment or documents before they are unlocked)
	await expect(options.first()).toBeVisible();
	await expect(picker.locator('[data-widget="CERTIFICATE"]')).toHaveCount(0);

	// the search narrows the list
	await picker.getByTestId('chat-widget-search').fill('atlantis');
	await expect(picker).toContainText('Kein Widget passt zur Suche.');
	await picker.getByTestId('chat-widget-search').fill('Termine');
	await options.filter({ hasText: 'Termine' }).first().click();

	// the calendar is not shown to participants yet: a warning, and sending still works
	const warning = picker.getByTestId('chat-widget-reach-warning');
	await expect(warning).toContainText('Die Person sieht das so noch nicht');
	await expect(warning).toContainText('Kalender');
	await expect(picker.getByTestId('chat-widget-send')).toBeEnabled();

	// back to the list, the status overview has nothing to warn about
	await picker.getByRole('button', { name: 'Zurück' }).click();
	await picker.getByTestId('chat-widget-search').fill('Status');
	await options.filter({ hasText: 'Status-Überblick' }).click();
	await expect(widgetCard(carePage, 'Dein Anmeldestand')).toBeVisible();
	await expect(picker.getByTestId('chat-widget-reach-warning')).toHaveCount(0);
	await picker.getByTestId('chat-widget-send').click();

	await expect(picker).toBeHidden();
	const sent = carePage.getByTestId('chat-message').getByTestId('chat-widget');
	await expect(sent).toHaveCount(1);
	await expect(sent).toHaveAccessibleName('Dein Anmeldestand');

	// Anna reads the card, and has nothing to send widgets with
	const annaPage = await signedIn(browser, {
		id: anna.id,
		startUrl: `${DASHBOARD}/messages?chat=${chat}`
	});
	await expect(
		annaPage.getByTestId('chat-message').getByRole('article', { name: 'Dein Anmeldestand' })
	).toBeVisible();
	await expect(annaPage.getByTestId('chat-widget-private')).toHaveCount(0);
	await expect(annaPage.getByTestId('chat-widget-open')).toHaveCount(0);
});

test('a chair who may not read her state sees the card greyed, Anna sees her own', async ({
	browser
}) => {
	const chairPage = await signedIn(browser, { id: chair.id });
	const chat = await openTeamChat(chairPage, { inbox: 'CHAIR', committee: fixture.gvId });
	const sent = await graphql({
		page: chairPage,
		query: SEND_WIDGET,
		variables: { chat, widget: 'STATUS' },
		locale: 'en'
	});
	expect(sent.errors).toBeUndefined();

	await chairPage.goto(`${DASHBOARD}/team/messages?chat=${chat}`);
	const chairCard = chairPage.getByTestId('chat-message').getByTestId('chat-widget');
	await expect(chairCard).toHaveAccessibleName('Dein Anmeldestand');
	await expect(chairCard.getByTestId('chat-widget-private')).toBeVisible();
	await expect(chairCard).toContainText('Nur für die Person selbst sichtbar');

	const annaPage = await signedIn(browser, {
		id: anna.id,
		startUrl: `${DASHBOARD}/messages?chat=${chat}`
	});
	const annaCard = annaPage.getByTestId('chat-message').getByTestId('chat-widget');
	await expect(annaCard).toHaveAccessibleName('Dein Anmeldestand');
	await expect(annaCard.getByTestId('chat-widget-private')).toHaveCount(0);
});
