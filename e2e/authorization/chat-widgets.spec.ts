import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import { messagesFixture } from '../seed/messages';
import { graphql, type GraphQLResult } from '../support/graphql';

// Who may send which chat widget (`sendChatWidget`, `#lib/chatWidgets/catalog`): only somebody
// answering the inbox of a team chat, never a participant and never into a chat between
// participants; the trusted persons only widgets without personal data; a widget the conference
// has no use for yet is refused, its params are checked. `chatWidgetReach` warns about what the
// participant would not see, without refusing. The flows in the app are
// e2e/messages/chat-widgets.spec.ts (Anna's chats); these specs use the others of the fixture
// (e2e/seed/messages.ts, `widgets`), which starts every run without chats.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

const fixture = messagesFixture('widgets');
const CONFERENCE = fixture.conferenceId;
const GV = fixture.gvId;
const { bert, carla, dora } = fixture.delegates;
const { applicant } = fixture;
const { care, chair, member, tessa } = fixture.team;
const participant = (person: { id: string }) => fixture.participantId(person.id);

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(browser: import('@playwright/test').Browser, id: string) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id, fixture.claims(id)));
	return page;
}

const OPEN_DIRECT = `mutation ($c: ID!, $p: ID!) { openDirectChat(conferenceId: $c, participantId: $p) { id } }`;
const OPEN_TEAM = `mutation ($c: ID!, $inbox: ChatinboxEnum!, $committee: ID, $p: ID) {
	openTeamChat(conferenceId: $c, inbox: $inbox, committeeId: $committee, participantId: $p) { id }
}`;
const SEND_WIDGET = `mutation ($chat: ID!, $widget: ChatwidgetEnum!, $inbox: ChatinboxEnum, $calendarEntryId: ID, $guidePageId: ID, $paperId: ID) {
	sendChatWidget(chatId: $chat, widget: $widget, inbox: $inbox, calendarEntryId: $calendarEntryId, guidePageId: $guidePageId, paperId: $paperId) { id }
}`;
const REACH = `query ($chat: ID!, $widget: ChatwidgetEnum!, $inbox: ChatinboxEnum) {
	chatWidgetReach(chatId: $chat, widget: $widget, inbox: $inbox) { issues }
}`;
const MESSAGES = `query ($chat: ID!) {
	chatMessages(where: { chatId: { eq: $chat } }, orderBy: { createdAt: asc }) {
		body fromTeam widget widgetInbox teamAuthorUserId
	}
}`;

type MessageRow = {
	body: string;
	fromTeam: boolean;
	widget: string | null;
	widgetInbox: string | null;
	teamAuthorUserId: string | null;
};

async function openTeam(page: Page, args: { inbox: string; committee?: string; p?: string }) {
	const result = await graphql<{ openTeamChat: { id: string } }>({
		page,
		query: OPEN_TEAM,
		variables: { c: CONFERENCE, ...args },
		locale: 'en'
	});
	expect(result.errors).toBeUndefined();
	return result.data?.openTeamChat?.id ?? '';
}

const sendWidget = (
	page: Page,
	chat: string,
	widget: string,
	params: { inbox?: string; calendarEntryId?: string; guidePageId?: string; paperId?: string } = {}
) => graphql({ page, query: SEND_WIDGET, variables: { chat, widget, ...params }, locale: 'en' });

const reachOf = async (page: Page, chat: string, widget: string, inbox?: string) => {
	const result = await graphql<{ chatWidgetReach: { issues: string[] } }>({
		page,
		query: REACH,
		variables: { chat, widget, inbox },
		locale: 'en'
	});
	return { issues: result.data?.chatWidgetReach?.issues, result };
};

const messagesOf = async (page: Page, chat: string) =>
	(
		await graphql<{ chatMessages: MessageRow[] }>({
			page,
			query: MESSAGES,
			variables: { chat },
			locale: 'en'
		})
	).data?.chatMessages ?? [];

test('participant care sends widgets into its chat; the participant reads them and cannot send any', async ({
	browser
}) => {
	const carePage = await signedIn(browser, care.id);
	const bertPage = await signedIn(browser, bert.id);
	const chat = await openTeam(carePage, { inbox: 'PARTICIPANT_CARE', p: participant(bert) });

	expect(codeOf(await sendWidget(carePage, chat, 'STATUS'))).toBeUndefined();
	expect(codeOf(await sendWidget(carePage, chat, 'VENUE'))).toBeUndefined();
	expect(
		codeOf(await sendWidget(carePage, chat, 'INBOX_REFERRAL', { inbox: 'CHAIR' }))
	).toBeUndefined();

	// a widget is a message of its own: no text, only its name and what it is about
	// (the last three: a retry finds the chat with the first attempt's)
	const read = (await messagesOf(bertPage, chat)).slice(-3);
	expect(read.map((message) => message.widget)).toEqual(['STATUS', 'VENUE', 'INBOX_REFERRAL']);
	expect(read.every((message) => message.body === '' && message.fromTeam)).toBe(true);
	expect(read[2]?.widgetInbox).toBe('CHAIR');

	// the participant reads them, and sends none, not even into their own chat
	expect(codeOf(await sendWidget(bertPage, chat, 'VENUE'))).toBe('FORBIDDEN');
	expect(codeOf(await reachOf(bertPage, chat, 'VENUE').then(({ result }) => result))).toBe(
		'FORBIDDEN'
	);
	// and a team member who does not answer the inbox does not even find the chat
	const memberPage = await signedIn(browser, member.id);
	const before = (await messagesOf(carePage, chat)).length;
	expect(codeOf(await sendWidget(memberPage, chat, 'VENUE'))).toBe('NOT_FOUND');
	expect((await messagesOf(carePage, chat)).length).toBe(before);
});

test('widgets go into team chats only, never into a chat between participants', async ({
	browser
}) => {
	const carlaPage = await signedIn(browser, carla.id);
	const direct = await graphql<{ openDirectChat: { id: string } }>({
		page: carlaPage,
		query: OPEN_DIRECT,
		variables: { c: CONFERENCE, p: participant(dora) },
		locale: 'en'
	});
	const chat = direct.data?.openDirectChat?.id ?? '';
	expect(chat).not.toBe('');
	expect(codeOf(await sendWidget(carlaPage, chat, 'VENUE'))).toBe('FORBIDDEN');
	// participant care does not take part in it either (it reads it only while a report is open)
	const carePage = await signedIn(browser, care.id);
	expect(codeOf(await sendWidget(carePage, chat, 'VENUE'))).not.toBeUndefined();
});

test('the trusted persons send only widgets without personal data', async ({ browser }) => {
	const doraPage = await signedIn(browser, dora.id);
	const chat = await openTeam(doraPage, { inbox: 'TRUSTED_PERSON' });
	const tessaPage = await signedIn(browser, tessa.id);

	for (const widget of ['STATUS', 'ROLE', 'PAPERHUB', 'DOCUMENTS']) {
		expect(codeOf(await sendWidget(tessaPage, chat, widget)), widget).toBe('INVALID_INPUT');
	}
	expect(codeOf(await sendWidget(tessaPage, chat, 'CHECK_IN'))).toBeUndefined();
	expect(
		codeOf(await sendWidget(tessaPage, chat, 'INBOX_REFERRAL', { inbox: 'PARTICIPANT_CARE' }))
	).toBeUndefined();
	expect((await messagesOf(doraPage, chat)).slice(-2).map((message) => message.widget)).toEqual([
		'CHECK_IN',
		'INBOX_REFERRAL'
	]);
});

test('a chair sends personal widgets blind, and the conference decides what makes sense', async ({
	browser
}) => {
	const chairPage = await signedIn(browser, chair.id);
	const chat = await openTeam(chairPage, { inbox: 'CHAIR', committee: GV, p: participant(carla) });

	// the chair may not read Carla's status, and still sends it: she sees it, they see the frame
	expect(codeOf(await sendWidget(chairPage, chat, 'ROLE'))).toBeUndefined();
	expect(codeOf(await sendWidget(chairPage, chat, 'STATUS'))).toBeUndefined();
	// the certificate only once the conference is over
	expect(codeOf(await sendWidget(chairPage, chat, 'CERTIFICATE'))).toBe('CONFLICT');
	// params that do not fit
	expect(codeOf(await sendWidget(chairPage, chat, 'INBOX_REFERRAL'))).toBe('INVALID_INPUT');
	expect(codeOf(await sendWidget(chairPage, chat, 'VENUE', { inbox: 'CHAIR' }))).toBe(
		'INVALID_INPUT'
	);
	expect(codeOf(await sendWidget(chairPage, chat, 'GUIDE_PAGE'))).toBe('INVALID_INPUT');
	// a paper that is not Carla's
	expect(codeOf(await sendWidget(chairPage, chat, 'PAPERHUB', { paperId: fixture.paperId }))).toBe(
		'INVALID_INPUT'
	);

	expect((await messagesOf(chairPage, chat)).slice(-2).map((message) => message.widget)).toEqual([
		'ROLE',
		'STATUS'
	]);
});

test('the team learns before sending what the participant would not see', async ({ browser }) => {
	const carePage = await signedIn(browser, care.id);
	const carlaChat = await openTeam(carePage, {
		inbox: 'PARTICIPANT_CARE',
		p: participant(carla)
	});

	// the conference does not show its calendar to participants yet
	expect((await reachOf(carePage, carlaChat, 'UPCOMING_EVENTS')).issues).toEqual([
		'CALENDAR_HIDDEN'
	]);
	expect((await reachOf(carePage, carlaChat, 'VENUE')).issues).toEqual([]);
	// Carla sits in GV and reaches its chairs
	expect((await reachOf(carePage, carlaChat, 'INBOX_REFERRAL', 'CHAIR')).issues).toEqual([]);

	// Emil's delegation got no role: no committee whose chairs he could write to
	const emilChat = await openTeam(carePage, {
		inbox: 'PARTICIPANT_CARE',
		p: participant(applicant)
	});
	expect((await reachOf(carePage, emilChat, 'INBOX_REFERRAL', 'CHAIR')).issues).toEqual([
		'INBOX_UNREACHABLE'
	]);
	expect((await reachOf(carePage, emilChat, 'INBOX_REFERRAL', 'PARTICIPANT_CARE')).issues).toEqual(
		[]
	);
	// a warning only: it still goes
	expect(
		codeOf(await sendWidget(carePage, emilChat, 'INBOX_REFERRAL', { inbox: 'CHAIR' }))
	).toBeUndefined();
});
