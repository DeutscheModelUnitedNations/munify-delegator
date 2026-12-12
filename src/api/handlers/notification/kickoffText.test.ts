import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', () => ({ SLACK_API_URL: 'https://slack.test/api' }));

import { DEFAULT_NOTIFICATION_SCHEDULE } from '#lib/helpers/notificationSchedule';
import {
	kickoffItems,
	kickoffSlackText,
	kickoffValues,
	settingsUrl,
	type KickoffFacts
} from './kickoffText';

const chair = {
	id: 'f-sr',
	committeeId: 'sr',
	roleId: null,
	kind: 'CHAIR',
	committee: { abbreviation: 'SR', name: 'Sicherheitsrat' },
	role: null
};
const trusted = {
	id: 'f-trust',
	committeeId: null,
	roleId: null,
	kind: 'TRUSTED_PERSON',
	committee: null,
	role: null
};
const press = {
	id: 'f-press',
	committeeId: null,
	roleId: 'press',
	kind: 'ROLE_SUPPORT',
	committee: null,
	role: { name: 'Presse' }
};

const facts = (over: Partial<KickoffFacts> = {}): KickoffFacts => ({
	member: { id: 'tm1', userId: 'u1', role: 'REVIEWER', functions: [chair] },
	preferences: [],
	mailByDefault: true,
	schedule: DEFAULT_NOTIFICATION_SCHEDULE,
	follows: 0,
	reviewedPapers: null,
	slack: { state: 'CONNECTED', workspace: 'DMUN' },
	functionId: 'f-sr',
	origin: 'https://app.test',
	...over
});

describe('kickoffItems', () => {
	it('lists each topic with how it reaches the member by default, papers only in the summary', () => {
		expect(kickoffItems(facts())).toEqual([
			'Postfach Vorsitz SR – E-Mail, Slack und Zusammenfassung',
			'Gruppe SR – E-Mail, Slack und Zusammenfassung',
			'Papiere Vorsitz SR – nur in der Zusammenfassung',
			'Ankündigungen und weitere Mails an das Team – E-Mail'
		]);
	});

	it('follows what the member chose', () => {
		const items = kickoffItems(
			facts({
				preferences: [
					{ topic: 'COMMITTEE_INBOX', teamFunctionId: 'f-sr', channel: 'EMAIL', enabled: false },
					{ topic: 'CHAT_GROUP', teamFunctionId: 'f-sr', channel: 'EMAIL', enabled: false },
					{ topic: 'CHAT_GROUP', teamFunctionId: 'f-sr', channel: 'SLACK', enabled: false },
					{ topic: 'CHAT_GROUP', teamFunctionId: 'f-sr', channel: 'DIGEST', enabled: false },
					{ topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f-sr', channel: 'DIGEST', enabled: false },
					{ topic: 'TEAM_MAILS', teamFunctionId: null, channel: 'SLACK', enabled: true }
				]
			})
		);
		expect(items).toEqual([
			'Postfach Vorsitz SR – Slack und Zusammenfassung',
			'Gruppe SR – aus',
			'Papiere Vorsitz SR – aus',
			'Ankündigungen und weitere Mails an das Team – E-Mail und Slack'
		]);
	});
});

describe('kickoffValues', () => {
	it('names the function just given', () => {
		const values = kickoffValues(
			facts({ member: { ...facts().member, functions: [chair, trusted] } })
		);
		expect(values.function).toBe('Vorsitz des Gremiums Sicherheitsrat (SR)');
	});

	it('names all functions when sent by hand, and the team role without any', () => {
		const member = { ...facts().member, functions: [chair, trusted, press] };
		expect(kickoffValues(facts({ member, functionId: null })).function).toBe(
			'Vorsitz des Gremiums Sicherheitsrat (SR), Vertrauensperson und Betreuung der Rolle Presse'
		);
		expect(
			kickoffValues(facts({ member: { ...member, functions: [] }, functionId: null })).function
		).toBe('Bewerter*in');
	});

	it('tells the defaults: after 15 minutes, a daily summary at 8 by mail', () => {
		const { timing } = kickoffValues(facts());
		expect(timing).toContain('nach 15 Min.');
		expect(timing).not.toContain('frühestens');
		expect(timing).toContain('jeden Tag um 8:00 Uhr (deutsche Zeit) per E-Mail');
	});

	it('tells a chosen schedule: right away, a pause, no summary', () => {
		const { timing } = kickoffValues(
			facts({
				schedule: {
					...DEFAULT_NOTIFICATION_SCHEDULE,
					delayMinutes: 0,
					cooldownMinutes: 120,
					digestIntervalDays: null
				}
			})
		);
		expect(timing).toContain('sofort');
		expect(timing).toContain('frühestens nach 2 Std.');
		expect(timing).toContain('Eine Zusammenfassung bekommst du nicht.');
	});

	it('tells a summary every few days on both channels', () => {
		const { timing } = kickoffValues(
			facts({
				schedule: { ...DEFAULT_NOTIFICATION_SCHEDULE, digestIntervalDays: 3, digestSlack: true }
			})
		);
		expect(timing).toContain('alle 3 Tage um 8:00 Uhr (deutsche Zeit) per E-Mail und Slack');
	});

	it('tells how changes on reviewed papers reach whoever hears of them', () => {
		const on = { email: true, slack: false, digest: true, webhook: true };
		expect(kickoffValues(facts({ follows: null, reviewedPapers: on })).follows).toContain(
			'E-Mail, Zusammenfassung und Webhook'
		);
		const off = { email: false, slack: false, digest: false, webhook: false };
		expect(kickoffValues(facts({ follows: null, reviewedPapers: off })).follows).toContain(
			'ausgeschaltet'
		);
	});

	it('tells the follows only to who may follow agenda items', () => {
		expect(kickoffValues(facts({ follows: null })).follows).toBe('');
		expect(kickoffValues(facts({ follows: 0 })).follows).toContain('bisher folgst du keinem');
		expect(kickoffValues(facts({ follows: 3 })).follows).toContain('gerade sind das 3');
	});

	it('tells whether Slack reaches the member', () => {
		const slack = (state: KickoffFacts['slack']) => kickoffValues(facts({ slack: state })).slack;
		expect(slack({ state: 'NO_WORKSPACE' })).toContain('noch kein Slack-Workspace');
		expect(slack({ state: 'CONNECTED', workspace: 'DMUN' })).toContain(
			'erreicht dich im Workspace DMUN'
		);
		expect(slack({ state: 'NOT_FOUND', workspace: 'DMUN' })).toContain('nur per E-Mail');
		expect(slack({ state: 'UNAVAILABLE', workspace: 'DMUN' })).toContain('nicht erreichbar');
	});

	it('links the settings', () => {
		expect(kickoffValues(facts()).settingsLink).toBe(settingsUrl('https://app.test'));
		expect(settingsUrl('https://app.test')).toBe('https://app.test/my-account/notifications');
	});
});

describe('kickoffSlackText', () => {
	it('says what the mail says, with Slack links, bullets and the settings link', () => {
		const text = kickoffSlackText({
			filled: {
				subject: 'ignored',
				heading: 'Deine <Benachrichtigungen>',
				paragraphs: ['du bist dabei.'],
				items: ['Gruppe SR – E-Mail & Slack'],
				closing: ['Ändere es in den [Einstellungen](https://app.test/my-account/notifications).']
			},
			greeting: 'Guten Tag Ada,',
			button: { label: 'Benachrichtigungen einstellen', url: 'https://app.test/s' }
		});
		expect(text.split('\n')).toEqual([
			'*Deine &lt;Benachrichtigungen&gt;*',
			'',
			'Guten Tag Ada,',
			'',
			'du bist dabei.',
			'',
			'• Gruppe SR – E-Mail &amp; Slack',
			'',
			'Ändere es in den <https://app.test/my-account/notifications|Einstellungen>.',
			'',
			':gear: <https://app.test/s|Benachrichtigungen einstellen>'
		]);
	});
});
