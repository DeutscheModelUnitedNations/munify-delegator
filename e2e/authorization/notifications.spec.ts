import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
import { notificationsFixture as fixture } from '../seed/notifications';

// The team's notification settings (`src/api/handlers/notification/`): everybody reads and
// changes only their own, per topic they can be told about (an inbox they answer, the reports for
// participant care, the mails to the team) and channel or summary, and when they are told; the Slack workspaces are the system admins', and
// which one a conference is told in is its project management's. A bot token is no field of the
// API. The specs build on each other's choices, so they run in order (the fixture,
// e2e/seed/notifications.ts, starts every run without any).
test.describe.configure({ mode: 'serial', timeout: 90_000 });

type GraphQLResult<T = Record<string, unknown>> = {
	data?: T | null;
	errors?: { message: string; extensions?: { code?: string } }[];
};

async function gql<T = Record<string, unknown>>(
	page: Page,
	query: string,
	variables: Record<string, unknown> = {}
) {
	const res = await page.request.post('/api/graphql', {
		headers: { 'x-locale': 'en' },
		data: { query, variables }
	});
	return (await res.json()) as GraphQLResult<T>;
}

const codeOf = (result: GraphQLResult) => result.errors?.[0]?.extensions?.code;

async function signedIn(browser: import('@playwright/test').Browser, id: string, roles?: string[]) {
	const page = await (await browser.newContext()).newPage();
	await loginAs(page, fixedTestUser(id, { ...fixture.claims(id), ...(roles ? { roles } : {}) }));
	return page;
}

const CONFERENCE = fixture.conferenceId;
const { care, chair, trusted, plain, management, quiet } = fixture.team;

type Setting = {
	topic: string;
	teamFunctionId: string | null;
	email: boolean;
	slack: boolean;
	digest: boolean | null;
};
type Settings = {
	myNotificationSettings: {
		conferenceId: string;
		slackWorkspaceName: string | null;
		settings: Setting[];
	}[];
};
const SETTINGS = `{
	myNotificationSettings {
		conferenceId slackWorkspaceName
		settings { topic teamFunctionId functionKind committeeAbbreviation email slack digest }
	}
}`;
const SET = `mutation ($c: ID!, $topic: NotificationtopicEnum!, $fn: ID, $channel: NotificationchannelEnum!, $on: Boolean!) {
	setNotificationPreference(conferenceId: $c, topic: $topic, teamFunctionId: $fn, channel: $channel, enabled: $on)
}`;

/** The caller's lines in the fixture's conference. */
async function settingsOf(page: Page) {
	const result = await gql<Settings>(page, SETTINGS);
	expect(result.errors).toBeUndefined();
	return (
		result.data?.myNotificationSettings.find((entry) => entry.conferenceId === CONFERENCE) ?? null
	);
}

const topicsOf = (settings: { settings: Setting[] } | null) =>
	settings?.settings.map((setting) => setting.topic);

/** The lines of what waits, without the mails to the team, which come by mail alone at first. */
const waitingLines = (settings: { settings: Setting[] } | null) =>
	settings?.settings.filter((setting) => setting.topic !== 'TEAM_MAILS') ?? [];
const teamMailsLine = (settings: { settings: Setting[] } | null) =>
	settings?.settings.find((setting) => setting.topic === 'TEAM_MAILS');

test('everybody is offered exactly the topics they can be told about, all on', async ({
	browser
}) => {
	const carePage = await signedIn(browser, care.id);
	const careSettings = await settingsOf(carePage);
	expect(topicsOf(careSettings)).toEqual([
		'PARTICIPANT_CARE',
		'CHAT_REPORT',
		'SCAN_PROBLEM',
		'TEAM_MAILS'
	]);
	expect(waitingLines(careSettings).every((setting) => setting.email && setting.slack)).toBe(true);
	// in the summary, except the scanner's problems, which are kept nowhere
	expect(waitingLines(careSettings).map((setting) => setting.digest)).toEqual([true, true, null]);
	expect(teamMailsLine(careSettings)).toMatchObject({ email: true, slack: false, digest: null });
	// no workspace picked yet
	expect(careSettings?.slackWorkspaceName).toBeNull();

	const chairSettings = await settingsOf(await signedIn(browser, chair.id));
	expect(chairSettings?.settings).toEqual([
		expect.objectContaining({
			topic: 'COMMITTEE_INBOX',
			teamFunctionId: fixture.chairFunctionId,
			functionKind: 'CHAIR',
			committeeAbbreviation: fixture.gv
		}),
		// the chair is in the committee's group too, by the same function
		expect.objectContaining({
			topic: 'CHAT_GROUP',
			teamFunctionId: fixture.chairFunctionId,
			functionKind: 'CHAIR',
			committeeAbbreviation: fixture.gv
		}),
		expect.objectContaining({ topic: 'TEAM_MAILS' })
	]);

	expect(topicsOf(await settingsOf(await signedIn(browser, trusted.id)))).toEqual([
		'TRUSTED_SHARED',
		'TRUSTED_PERSONAL',
		'TEAM_MAILS'
	]);
	// on the team, but answering nothing: only the mails to the team
	expect(topicsOf(await settingsOf(await signedIn(browser, plain.id)))).toEqual(['TEAM_MAILS']);
});

test('mail starts off for whoever switched the unread mails off before, Slack on', async ({
	browser
}) => {
	const settings = await settingsOf(await signedIn(browser, quiet.id));
	// participant care's topics: their inbox, chat reports and scan problems; the mails to the team
	// never depended on that switch
	expect(settings?.settings.map(({ email, slack }) => ({ email, slack }))).toEqual([
		{ email: false, slack: true },
		{ email: false, slack: true },
		{ email: false, slack: true },
		{ email: true, slack: false }
	]);
});

test('somebody on no team has no settings, and a visitor none at all', async ({ browser }) => {
	const outsider = await signedIn(browser, fixture.outsiderId);
	expect(await settingsOf(outsider)).toBeNull();
	const refused = await gql(outsider, SET, {
		c: CONFERENCE,
		topic: 'PARTICIPANT_CARE',
		channel: 'EMAIL',
		on: false
	});
	expect(codeOf(refused)).toBe('NOT_FOUND');

	const visitor = await (await browser.newContext()).newPage();
	expect(codeOf(await gql(visitor, SETTINGS))).toBe('UNAUTHENTICATED');
});

test('a choice is stored for the caller alone', async ({ browser }) => {
	const carePage = await signedIn(browser, care.id);
	const saved = await gql(carePage, SET, {
		c: CONFERENCE,
		topic: 'CHAT_REPORT',
		channel: 'SLACK',
		on: false
	});
	expect(saved.errors).toBeUndefined();
	expect((await settingsOf(carePage))?.settings).toEqual([
		expect.objectContaining({ topic: 'PARTICIPANT_CARE', email: true, slack: true }),
		expect.objectContaining({ topic: 'CHAT_REPORT', email: true, slack: false }),
		expect.objectContaining({ topic: 'SCAN_PROBLEM', email: true, slack: true }),
		expect.objectContaining({ topic: 'TEAM_MAILS', email: true, slack: false })
	]);
	// project management answers the same inbox and keeps their own choices
	const managementSettings = await settingsOf(await signedIn(browser, management.id));
	expect(waitingLines(managementSettings).every((setting) => setting.slack)).toBe(true);

	// and back on
	await gql(carePage, SET, { c: CONFERENCE, topic: 'CHAT_REPORT', channel: 'SLACK', on: true });
	expect(waitingLines(await settingsOf(carePage)).every((setting) => setting.slack)).toBe(true);
});

test('nobody chooses for a topic that is not theirs', async ({ browser }) => {
	const chairPage = await signedIn(browser, chair.id);
	// the participant care inbox is not a chair's
	const notTheirs = await gql(chairPage, SET, {
		c: CONFERENCE,
		topic: 'PARTICIPANT_CARE',
		channel: 'EMAIL',
		on: false
	});
	expect(codeOf(notTheirs)).toBe('INVALID_INPUT');
	// a committee inbox needs the caller's own function
	const carePage = await signedIn(browser, care.id);
	const borrowed = await gql(carePage, SET, {
		c: CONFERENCE,
		topic: 'COMMITTEE_INBOX',
		fn: fixture.chairFunctionId,
		channel: 'EMAIL',
		on: false
	});
	expect(codeOf(borrowed)).toBe('INVALID_INPUT');
	// their own works
	const own = await gql(chairPage, SET, {
		c: CONFERENCE,
		topic: 'COMMITTEE_INBOX',
		fn: fixture.chairFunctionId,
		channel: 'EMAIL',
		on: false
	});
	expect(own.errors).toBeUndefined();
	expect((await settingsOf(chairPage))?.settings[0]).toMatchObject({ email: false, slack: true });
	// and the committee's group, which the same function puts them in
	const group = await gql(chairPage, SET, {
		c: CONFERENCE,
		topic: 'CHAT_GROUP',
		fn: fixture.chairFunctionId,
		channel: 'SLACK',
		on: false
	});
	expect(group.errors).toBeUndefined();
	expect((await settingsOf(chairPage))?.settings[1]).toMatchObject({
		topic: 'CHAT_GROUP',
		email: true,
		slack: false
	});
});

test('the summary is a choice per topic, the mails to the team keep a channel', async ({
	browser
}) => {
	const carePage = await signedIn(browser, care.id);
	const out = await gql(carePage, SET, {
		c: CONFERENCE,
		topic: 'CHAT_REPORT',
		channel: 'DIGEST',
		on: false
	});
	expect(out.errors).toBeUndefined();
	expect((await settingsOf(carePage))?.settings[1]).toMatchObject({
		topic: 'CHAT_REPORT',
		email: true,
		slack: true,
		digest: false
	});
	await gql(carePage, SET, { c: CONFERENCE, topic: 'CHAT_REPORT', channel: 'DIGEST', on: true });

	// the mails to the team are no part of the summary
	expect(
		codeOf(
			await gql(carePage, SET, { c: CONFERENCE, topic: 'TEAM_MAILS', channel: 'DIGEST', on: true })
		)
	).toBe('INVALID_INPUT');
	// and never come nowhere: mail goes off only once Slack is on
	expect(
		codeOf(
			await gql(carePage, SET, { c: CONFERENCE, topic: 'TEAM_MAILS', channel: 'EMAIL', on: false })
		)
	).toBe('INVALID_INPUT');
	await gql(carePage, SET, { c: CONFERENCE, topic: 'TEAM_MAILS', channel: 'SLACK', on: true });
	const slackOnly = await gql(carePage, SET, {
		c: CONFERENCE,
		topic: 'TEAM_MAILS',
		channel: 'EMAIL',
		on: false
	});
	expect(slackOnly.errors).toBeUndefined();
	expect(teamMailsLine(await settingsOf(carePage))).toMatchObject({ email: false, slack: true });
	expect(
		codeOf(
			await gql(carePage, SET, { c: CONFERENCE, topic: 'TEAM_MAILS', channel: 'SLACK', on: false })
		)
	).toBe('INVALID_INPUT');
	// back to mail alone
	await gql(carePage, SET, { c: CONFERENCE, topic: 'TEAM_MAILS', channel: 'EMAIL', on: true });
	await gql(carePage, SET, { c: CONFERENCE, topic: 'TEAM_MAILS', channel: 'SLACK', on: false });
	expect(teamMailsLine(await settingsOf(carePage))).toMatchObject({ email: true, slack: false });
});

const SCHEDULE = `{
	myNotificationSchedule { id delayMinutes cooldownMinutes digestIntervalDays digestHour digestEmail digestSlack }
}`;
const SET_SCHEDULE = `mutation ($delay: Int, $cooldown: Int, $days: Int, $hour: Int, $email: Boolean, $slack: Boolean) {
	updateNotificationSchedule(delayMinutes: $delay, cooldownMinutes: $cooldown, digestIntervalDays: $days, digestHour: $hour, digestEmail: $email, digestSlack: $slack)
}`;
type Schedule = {
	myNotificationSchedule: {
		id: string;
		delayMinutes: number;
		cooldownMinutes: number;
		digestIntervalDays: number | null;
		digestHour: number;
		digestEmail: boolean;
		digestSlack: boolean;
	};
};

test('when somebody is told is theirs alone, within the offered options', async ({ browser }) => {
	const chairPage = await signedIn(browser, chair.id);
	const scheduleOf = async (page: Page) =>
		(await gql<Schedule>(page, SCHEDULE)).data?.myNotificationSchedule;
	expect(await scheduleOf(chairPage)).toEqual({
		id: chair.id,
		delayMinutes: 15,
		cooldownMinutes: 0,
		digestIntervalDays: 1,
		digestHour: 8,
		digestEmail: true,
		digestSlack: false
	});

	// a change names only what changes
	const changed = await gql(chairPage, SET_SCHEDULE, { delay: 60, cooldown: 120, hour: 18 });
	expect(changed.errors).toBeUndefined();
	expect(await scheduleOf(chairPage)).toMatchObject({
		delayMinutes: 60,
		cooldownMinutes: 120,
		digestIntervalDays: 1,
		digestHour: 18
	});
	// nobody else's changed
	expect(await scheduleOf(await signedIn(browser, care.id))).toMatchObject({ delayMinutes: 15 });

	// the summary switched off, and on again by Slack alone
	expect((await gql(chairPage, SET_SCHEDULE, { days: null })).errors).toBeUndefined();
	expect((await scheduleOf(chairPage))?.digestIntervalDays).toBeNull();
	await gql(chairPage, SET_SCHEDULE, { days: 3, slack: true, email: false });
	expect(await scheduleOf(chairPage)).toMatchObject({
		digestIntervalDays: 3,
		digestEmail: false,
		digestSlack: true
	});

	// what the page does not offer, and a summary that reaches nobody, are refused
	for (const variables of [
		{ delay: 7 },
		{ cooldown: 2880 },
		{ days: 4 },
		{ hour: 24 },
		{ slack: false }
	]) {
		expect(codeOf(await gql(chairPage, SET_SCHEDULE, variables)), JSON.stringify(variables)).toBe(
			'INVALID_INPUT'
		);
	}

	// a visitor has none
	const visitor = await (await browser.newContext()).newPage();
	expect(codeOf(await gql(visitor, SCHEDULE))).toBe('UNAUTHENTICATED');

	// back to the defaults for the specs after this one
	await gql(chairPage, SET_SCHEDULE, {
		delay: 15,
		cooldown: 0,
		days: 1,
		hour: 8,
		email: true,
		slack: false
	});
});

test('the summary is sent on request, and says when nothing waits', async ({ browser }) => {
	const PREVIEW = `mutation { sendDigestPreview }`;
	// on the team, but answering nothing: nothing to sum up
	const plainPage = await signedIn(browser, plain.id);
	expect(
		(await gql<{ sendDigestPreview: string }>(plainPage, PREVIEW)).data?.sendDigestPreview
	).toBe('NOTHING');
	const visitor = await (await browser.newContext()).newPage();
	expect(codeOf(await gql(visitor, PREVIEW))).toBe('UNAUTHENTICATED');
});

const TEST = `mutation ($c: ID!, $topic: NotificationtopicEnum!, $fn: ID, $channel: NotificationchannelEnum!) {
	sendNotificationTest(conferenceId: $c, topic: $topic, teamFunctionId: $fn, channel: $channel)
}`;
const TEST_LOGS = `query ($c: ID!, $u: ID!) {
	emailLogs(where: { conferenceId: { eq: $c }, userId: { eq: $u } }) { kind trigger subjectKey }
}`;

test('a test notification goes to the caller alone, for their own topics', async ({ browser }) => {
	const carePage = await signedIn(browser, care.id);
	// mailed the way the real one is, logged as sent by hand; whether SMTP takes it does not matter
	const mailed = await gql<{ sendNotificationTest: string }>(carePage, TEST, {
		c: CONFERENCE,
		topic: 'CHAT_REPORT',
		channel: 'EMAIL'
	});
	expect(mailed.errors).toBeUndefined();
	expect(['SENT', 'UNAVAILABLE']).toContain(mailed.data?.sendNotificationTest);
	const logs = await gql<{ emailLogs: { kind: string; trigger: string; subjectKey: string }[] }>(
		carePage,
		TEST_LOGS,
		{ c: CONFERENCE, u: care.id }
	);
	expect(logs.data?.emailLogs).toContainEqual({
		kind: 'CHAT_REPORTED',
		trigger: 'MANUAL',
		subjectKey: expect.stringMatching(/^test:CHAT_REPORT:/)
	});

	// no workspace is picked yet
	const slack = await gql(carePage, TEST, {
		c: CONFERENCE,
		topic: 'PARTICIPANT_CARE',
		channel: 'SLACK'
	});
	expect(codeOf(slack)).toBe('CONFLICT');

	// nobody tests somebody else's topic, and somebody on no team nothing
	const borrowed = await gql(carePage, TEST, {
		c: CONFERENCE,
		topic: 'COMMITTEE_INBOX',
		fn: fixture.chairFunctionId,
		channel: 'EMAIL'
	});
	expect(codeOf(borrowed)).toBe('INVALID_INPUT');
	const outsider = await signedIn(browser, fixture.outsiderId);
	expect(
		codeOf(await gql(outsider, TEST, { c: CONFERENCE, topic: 'CHAT_REPORT', channel: 'EMAIL' }))
	).toBe('NOT_FOUND');
});

const WORKSPACES = `query ($c: ID) { slackWorkspaces(conferenceId: $c) { id name conferenceCount } }`;
const PICK = `mutation ($c: ID!, $w: ID) { setConferenceSlackWorkspace(conferenceId: $c, slackWorkspaceId: $w) }`;

test('the workspaces are the system admins’, the choice is project management’s', async ({
	browser
}) => {
	const carePage = await signedIn(browser, care.id);
	const managementPage = await signedIn(browser, management.id);
	const adminPage = await signedIn(browser, 'e2e-ntf-admin', ['admin']);

	// the whole list is for system admins
	expect(codeOf(await gql(carePage, WORKSPACES))).toBe('FORBIDDEN');
	expect(codeOf(await gql(managementPage, WORKSPACES))).toBe('FORBIDDEN');
	const all = await gql<{ slackWorkspaces: { id: string }[] }>(adminPage, WORKSPACES);
	expect(all.data?.slackWorkspaces.map((workspace) => workspace.id)).toContain(fixture.workspaceId);

	// adding one is, too; a token Slack never issued is refused before anything is asked
	const ADD = `mutation ($token: String!) { createSlackWorkspace(name: "Nope", botToken: $token) }`;
	expect(codeOf(await gql(managementPage, ADD, { token: 'xoxb-e2e-1' }))).toBe('FORBIDDEN');
	expect(codeOf(await gql(adminPage, ADD, { token: 'not-a-bot-token' }))).toBe('INVALID_INPUT');

	// project management sees the choices for its conference and picks; participant care does not
	expect(codeOf(await gql(carePage, WORKSPACES, { c: CONFERENCE }))).toBe('FORBIDDEN');
	expect(codeOf(await gql(carePage, PICK, { c: CONFERENCE, w: fixture.workspaceId }))).toBe(
		'FORBIDDEN'
	);
	const choices = await gql<{ slackWorkspaces: { id: string }[] }>(managementPage, WORKSPACES, {
		c: CONFERENCE
	});
	expect(choices.data?.slackWorkspaces.map((workspace) => workspace.id)).toContain(
		fixture.workspaceId
	);
	expect(codeOf(await gql(managementPage, PICK, { c: CONFERENCE, w: 'no-such-workspace' }))).toBe(
		'NOT_FOUND'
	);
	const picked = await gql(managementPage, PICK, { c: CONFERENCE, w: fixture.workspaceId });
	expect(picked.errors).toBeUndefined();

	// the team now reads which workspace tells it
	expect((await settingsOf(carePage))?.slackWorkspaceName).toBe(fixture.workspaceName);
});

test('a bot token is no field of the API', async ({ browser }) => {
	const adminPage = await signedIn(browser, 'e2e-ntf-admin', ['admin']);
	for (const field of ['botToken', 'botTokenCiphertext']) {
		const result = await gql(adminPage, `{ slackWorkspaces { id ${field} } }`);
		expect(result.data ?? null).toBeNull();
		expect(result.errors?.length).toBeGreaterThan(0);
	}
});

test('the page lists the topics and a switch saves', async ({ browser }) => {
	const page = await signedIn(browser, care.id);
	await page.goto('/dashboard');
	// a click before hydration attaches the handler is lost
	await waitForHydration(page);
	await page.getByRole('button', { name: /Nora Care/ }).click();
	// the notifications are a tab of the account
	await page.locator('a[href$="/my-account"]').click();
	await page.getByRole('tab', { name: /Benachrichtigungen|Notifications/ }).click();
	await expect(page).toHaveURL(/\/my-account\/notifications$/);

	const section = page.getByTestId('notifications-conference').filter({ hasText: fixture.title });
	// their inbox, chat reports, scan problems and the mails to the team
	await expect(section.getByTestId('notification-row')).toHaveCount(4);
	// when they are told, above the conferences
	await expect(page.getByTestId('notification-delay')).toHaveValue('15');
	await expect(section.getByTestId('slack-connection')).toBeVisible();

	const mailForCare = section.getByRole('checkbox', {
		name: 'E-Mail für Teilnehmendenbetreuung'
	});
	await expect(mailForCare).toBeChecked();
	await mailForCare.click();
	await expect(mailForCare).not.toBeChecked();
	await expect
		.poll(async () => (await settingsOf(page))?.settings[0])
		.toMatchObject({ topic: 'PARTICIPANT_CARE', email: false, slack: true });

	// each line sends a test of itself, by mail whatever the switch says
	const careRow = section.getByTestId('notification-row').first();
	const testMail = careRow.getByRole('button', {
		name: 'Test-Mail für Teilnehmendenbetreuung an mich senden'
	});
	await expect(testMail).toBeEnabled();
	await testMail.click();
	await expect(page.getByText(/Test-Mail/)).toBeVisible();

	// the choice is still there after a reload
	await page.reload();
	await expect(
		section.getByRole('checkbox', { name: 'E-Mail für Teilnehmendenbetreuung' })
	).not.toBeChecked();
});

test('a conference is switched off and on at once', async ({ browser }) => {
	const page = await signedIn(browser, care.id);
	await page.goto('/my-account/notifications');
	// the switches are server-rendered: a click before hydration is lost and nothing is saved
	await waitForHydration(page);
	const section = page.getByTestId('notifications-conference').filter({ hasText: fixture.title });
	const switches = section.getByRole('checkbox');
	// mail, Slack and summary for the inbox and the reports, mail and Slack for the scanner's
	// problems and the mails to the team
	await expect(switches).toHaveCount(10);
	const teamMailByMail = section.getByRole('checkbox', {
		name: 'E-Mail für Ankündigungen und weitere Mails an das Team'
	});

	await section
		.getByRole('button', { name: `Alle Benachrichtigungen für ${fixture.title} ausschalten` })
		.click();
	await expect
		.poll(async () => (await settingsOf(page))?.settings)
		.toEqual([
			expect.objectContaining({ email: false, slack: false, digest: false }),
			expect.objectContaining({ email: false, slack: false, digest: false }),
			expect.objectContaining({ email: false, slack: false, digest: null }),
			// the mails to the team keep coming by mail, and that switch cannot go off alone
			expect.objectContaining({ topic: 'TEAM_MAILS', email: true, slack: false })
		]);
	await expect(teamMailByMail).toBeChecked();
	await expect(teamMailByMail).toBeDisabled();
	for (const toggle of await switches.all()) {
		if (
			(await toggle.getAttribute('aria-label')) ===
			(await teamMailByMail.getAttribute('aria-label'))
		)
			continue;
		await expect(toggle).not.toBeChecked();
	}

	await page
		.getByRole('button', { name: 'Alle Benachrichtigungen in allen Konferenzen einschalten' })
		.click();
	for (const toggle of await switches.all()) await expect(toggle).toBeChecked();
	// with Slack on too, mail can go off again
	await expect(teamMailByMail).toBeEnabled();
	// back to mail alone for the mails to the team
	await gql(page, SET, { c: CONFERENCE, topic: 'TEAM_MAILS', channel: 'SLACK', on: false });
});

test('a member without an inbox only chooses how the mails to the team come', async ({
	browser
}) => {
	const page = await signedIn(browser, plain.id);
	await page.goto('/my-account/notifications');
	const section = page.getByTestId('notifications-conference').filter({ hasText: fixture.title });
	await expect(section.getByTestId('notification-row')).toHaveCount(1);
	await expect(section.getByTestId('notification-row')).toHaveAttribute(
		'data-topic',
		'TEAM_MAILS:'
	);
	// by mail alone, which cannot go off before Slack is on; not part of the summary
	await expect(section.getByRole('checkbox')).toHaveCount(2);
	await expect(
		section.getByRole('checkbox', {
			name: 'E-Mail für Ankündigungen und weitere Mails an das Team'
		})
	).toBeDisabled();
	await expect(section).toContainText('Nicht Teil der Zusammenfassung');
});
