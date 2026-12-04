import { describe, expect, it } from 'vitest';
import {
	allSwitchedTo,
	defaultPreference,
	groupTopicsOf,
	hasDigest,
	hearsOfReports,
	teamMailChannels,
	TEAM_MAILS_KEY,
	inboxKey,
	paperTopicsOf,
	topicOfInbox,
	topicsOf,
	wantsNotification,
	wantsGroupNotification,
	wantsPaperNotification,
	type NotifiedInbox,
	type NotifiedMember,
	type StoredPreference
} from './teamNotifications';

const carer: NotifiedMember = { userId: 'u-carer', role: 'PARTICIPANT_CARE', functions: [] };
const lead: NotifiedMember = { userId: 'u-lead', role: 'PROJECT_MANAGEMENT', functions: [] };
const chair: NotifiedMember = {
	userId: 'u-chair',
	role: 'MEMBER',
	functions: [
		{ id: 'f-chair-ga', committeeId: 'ga', kind: 'CHAIR' },
		{ id: 'f-consult-sc', committeeId: 'sc', kind: 'CONSULTANT' }
	]
};
const trusted: NotifiedMember = {
	userId: 'u-trusted',
	role: 'MEMBER',
	functions: [{ id: 'f-trusted', committeeId: null, kind: 'TRUSTED_PERSON' }]
};
const support: NotifiedMember = {
	userId: 'u-support',
	role: 'MEMBER',
	functions: [{ id: 'f-press', committeeId: null, roleId: 'press', kind: 'ROLE_SUPPORT' }]
};
const plain: NotifiedMember = { userId: 'u-plain', role: 'MEMBER', functions: [] };

const care: NotifiedInbox = { inbox: 'PARTICIPANT_CARE', committeeId: null, trustedUserId: null };
const chairsOfGa: NotifiedInbox = { inbox: 'CHAIR', committeeId: 'ga', trustedUserId: null };
const sharedTrust: NotifiedInbox = {
	inbox: 'TRUSTED_PERSON',
	committeeId: null,
	trustedUserId: null
};

describe('topicsOf', () => {
	it('gives participant care its inbox, the reports and its scanners', () => {
		for (const member of [carer, lead]) {
			expect(topicsOf(member)).toEqual([
				{ topic: 'PARTICIPANT_CARE', teamFunctionId: null },
				{ topic: 'CHAT_REPORT', teamFunctionId: null },
				{ topic: 'SCAN_PROBLEM', teamFunctionId: null },
				{ topic: 'TEAM_MAILS', teamFunctionId: null }
			]);
		}
	});

	it("gives one line per committee function for its inbox, and one for its committee's group", () => {
		expect(topicsOf(chair)).toEqual([
			{ topic: 'COMMITTEE_INBOX', teamFunctionId: 'f-chair-ga' },
			{ topic: 'COMMITTEE_INBOX', teamFunctionId: 'f-consult-sc' },
			{ topic: 'CHAT_GROUP', teamFunctionId: 'f-chair-ga' },
			{ topic: 'CHAT_GROUP', teamFunctionId: 'f-consult-sc' },
			{ topic: 'TEAM_MAILS', teamFunctionId: null }
		]);
	});

	it("gives whoever supports a custom role the role's inbox and group", () => {
		expect(topicsOf(support)).toEqual([
			{ topic: 'ROLE_INBOX', teamFunctionId: 'f-press' },
			{ topic: 'CHAT_GROUP', teamFunctionId: 'f-press' },
			{ topic: 'TEAM_MAILS', teamFunctionId: null }
		]);
	});

	it('gives a trusted person the shared chat and their own, apart', () => {
		expect(topicsOf(trusted)).toEqual([
			{ topic: 'TRUSTED_SHARED', teamFunctionId: null },
			{ topic: 'TRUSTED_PERSONAL', teamFunctionId: null },
			{ topic: 'TEAM_MAILS', teamFunctionId: null }
		]);
	});

	it('adds the papers of each committee function for the paper team', () => {
		expect(topicsOf({ ...chair, role: 'REVIEWER' })).toEqual([
			{ topic: 'COMMITTEE_INBOX', teamFunctionId: 'f-chair-ga' },
			{ topic: 'COMMITTEE_INBOX', teamFunctionId: 'f-consult-sc' },
			{ topic: 'CHAT_GROUP', teamFunctionId: 'f-chair-ga' },
			{ topic: 'CHAT_GROUP', teamFunctionId: 'f-consult-sc' },
			{ topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f-chair-ga' },
			{ topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f-consult-sc' },
			{ topic: 'TEAM_MAILS', teamFunctionId: null }
		]);
	});

	it('gives a member who answers no inbox only the mails to the team', () => {
		expect(topicsOf(plain)).toEqual([{ topic: 'TEAM_MAILS', teamFunctionId: null }]);
	});

	it('lists every topic of somebody with a role and functions', () => {
		const both = { ...carer, functions: [...chair.functions, ...trusted.functions] };
		expect(topicsOf(both).map((key) => key.topic)).toEqual([
			'PARTICIPANT_CARE',
			'COMMITTEE_INBOX',
			'COMMITTEE_INBOX',
			'CHAT_GROUP',
			'CHAT_GROUP',
			'COMMITTEE_PAPERS',
			'COMMITTEE_PAPERS',
			'TRUSTED_SHARED',
			'TRUSTED_PERSONAL',
			'CHAT_REPORT',
			'SCAN_PROBLEM',
			'TEAM_MAILS'
		]);
	});
});

describe('topicOfInbox', () => {
	it('is the participant care topic for the care roles only', () => {
		expect(topicOfInbox({ member: carer, inbox: care })?.topic).toBe('PARTICIPANT_CARE');
		expect(topicOfInbox({ member: chair, inbox: care })).toBeNull();
	});

	it('names the function a committee inbox is answered by', () => {
		expect(topicOfInbox({ member: chair, inbox: chairsOfGa })).toEqual({
			topic: 'COMMITTEE_INBOX',
			teamFunctionId: 'f-chair-ga'
		});
		// a consultant of another committee, a chair of none
		expect(topicOfInbox({ member: chair, inbox: { ...chairsOfGa, committeeId: 'sc' } })).toBeNull();
		expect(topicOfInbox({ member: carer, inbox: chairsOfGa })).toBeNull();
	});

	it('tells the shared trusted chat from the one written to a person alone', () => {
		expect(topicOfInbox({ member: trusted, inbox: sharedTrust })?.topic).toBe('TRUSTED_SHARED');
		expect(
			topicOfInbox({ member: trusted, inbox: { ...sharedTrust, trustedUserId: 'u-trusted' } })
				?.topic
		).toBe('TRUSTED_PERSONAL');
	});

	it('keeps a chat with one trusted person from the others, and from participant care', () => {
		const toOther = { ...sharedTrust, trustedUserId: 'u-other' };
		expect(topicOfInbox({ member: trusted, inbox: toOther })).toBeNull();
		expect(topicOfInbox({ member: carer, inbox: toOther })).toBeNull();
		expect(topicOfInbox({ member: carer, inbox: sharedTrust })).toBeNull();
	});

	it('only offers what topicsOf lists', () => {
		const inboxes = [care, chairsOfGa, sharedTrust, { ...sharedTrust, trustedUserId: 'u-trusted' }];
		for (const member of [carer, chair, trusted, plain]) {
			const listed = topicsOf(member);
			for (const inbox of inboxes) {
				const key = topicOfInbox({ member, inbox });
				if (key) expect(listed).toContainEqual(key);
			}
		}
	});
});

describe('hearsOfReports', () => {
	it('is participant care', () => {
		expect(hearsOfReports(carer)).toBe(true);
		expect(hearsOfReports(lead)).toBe(true);
		expect(hearsOfReports(chair)).toBe(false);
	});
});

describe('wantsNotification', () => {
	const key = { topic: 'PARTICIPANT_CARE' as const, teamFunctionId: null };
	const wants = (
		preferences: StoredPreference[],
		channel: 'EMAIL' | 'SLACK',
		mailByDefault = true
	) => wantsNotification({ preferences, key, channel, mailByDefault });

	it('is on by default on both channels', () => {
		expect(wants([], 'EMAIL')).toBe(true);
		expect(wants([], 'SLACK')).toBe(true);
	});

	it('starts with mail off for whoever switched the unread mails off before, Slack stays on', () => {
		expect(wants([], 'EMAIL', false)).toBe(false);
		expect(wants([], 'SLACK', false)).toBe(true);
	});

	it('follows the stored choice of that topic and channel only', () => {
		const off: StoredPreference = { ...key, channel: 'SLACK', enabled: false };
		expect(wants([off], 'SLACK')).toBe(false);
		expect(wants([off], 'EMAIL')).toBe(true);
		expect(
			wantsNotification({
				preferences: [off],
				key: { topic: 'CHAT_REPORT', teamFunctionId: null },
				channel: 'SLACK',
				mailByDefault: true
			})
		).toBe(true);
	});

	it('lets a stored choice win over the default', () => {
		expect(wants([{ ...key, channel: 'EMAIL', enabled: true }], 'EMAIL', false)).toBe(true);
	});

	it('tells the functions of two committees apart', () => {
		const offForGa: StoredPreference = {
			topic: 'COMMITTEE_INBOX',
			teamFunctionId: 'f-chair-ga',
			channel: 'EMAIL',
			enabled: false
		};
		const ask = (teamFunctionId: string) =>
			wantsNotification({
				preferences: [offForGa],
				key: { topic: 'COMMITTEE_INBOX', teamFunctionId },
				channel: 'EMAIL',
				mailByDefault: true
			});
		expect(ask('f-chair-ga')).toBe(false);
		expect(ask('f-consult-sc')).toBe(true);
	});
});

describe('inboxKey', () => {
	it('is one string per inbox', () => {
		const keys = [
			care,
			chairsOfGa,
			{ ...chairsOfGa, inbox: 'CONSULTANT' as const },
			{ ...chairsOfGa, committeeId: 'sc' },
			sharedTrust,
			{ ...sharedTrust, trustedUserId: 'u-trusted' }
		].map(inboxKey);
		expect(new Set(keys).size).toBe(keys.length);
	});
});

describe('paperTopicsOf', () => {
	const reviewingChair: NotifiedMember = { ...chair, role: 'REVIEWER' };

	it('tells a chair or consultant on the paper team of their own committee', () => {
		expect(paperTopicsOf({ member: reviewingChair, committeeId: 'ga' })).toEqual([
			{ topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f-chair-ga' }
		]);
		expect(paperTopicsOf({ member: reviewingChair, committeeId: 'sc' })).toEqual([
			{ topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f-consult-sc' }
		]);
	});

	it('tells every role that may read papers', () => {
		for (const role of [
			'REVIEWER',
			'PROJECT_MANAGEMENT',
			'PARTICIPANT_CARE',
			'TEAM_COORDINATOR',
			'CONTENT_LEAD'
		]) {
			expect(paperTopicsOf({ member: { ...chair, role }, committeeId: 'ga' })).toHaveLength(1);
		}
	});

	it('tells nobody whose role may not read papers', () => {
		expect(paperTopicsOf({ member: chair, committeeId: 'ga' })).toEqual([]);
	});

	it('tells nobody of another committee, and no trusted person', () => {
		expect(paperTopicsOf({ member: reviewingChair, committeeId: 'hrc' })).toEqual([]);
		expect(paperTopicsOf({ member: { ...trusted, role: 'REVIEWER' }, committeeId: 'ga' })).toEqual(
			[]
		);
		expect(paperTopicsOf({ member: { ...lead, functions: [] }, committeeId: 'ga' })).toEqual([]);
	});

	it('gives both functions of somebody chairing and consulting one committee', () => {
		const twice: NotifiedMember = {
			...reviewingChair,
			functions: [
				{ id: 'f-chair-ga', committeeId: 'ga', kind: 'CHAIR' },
				{ id: 'f-consult-ga', committeeId: 'ga', kind: 'CONSULTANT' }
			]
		};
		expect(paperTopicsOf({ member: twice, committeeId: 'ga' })).toHaveLength(2);
	});
});

describe('wantsPaperNotification', () => {
	const twice: NotifiedMember = {
		userId: 'u-twice',
		role: 'REVIEWER',
		functions: [
			{ id: 'f-chair-ga', committeeId: 'ga', kind: 'CHAIR' },
			{ id: 'f-consult-ga', committeeId: 'ga', kind: 'CONSULTANT' }
		]
	};
	const off = (teamFunctionId: string, channel: 'EMAIL' | 'SLACK'): StoredPreference => ({
		topic: 'COMMITTEE_PAPERS',
		teamFunctionId,
		channel,
		enabled: false
	});
	const on = (teamFunctionId: string, channel: 'EMAIL' | 'SLACK'): StoredPreference => ({
		...off(teamFunctionId, channel),
		enabled: true
	});

	it('is off by default by mail and Slack, and on in the summary', () => {
		const wants = (channel: 'EMAIL' | 'SLACK' | 'DIGEST') =>
			wantsPaperNotification({
				member: twice,
				committeeId: 'ga',
				preferences: [],
				channel,
				mailByDefault: true
			});
		expect(wants('EMAIL')).toBe(false);
		expect(wants('SLACK')).toBe(false);
		expect(wants('DIGEST')).toBe(true);
	});

	it('never tells right away, whatever is stored: papers come through followed agenda items', () => {
		const wants = (channel: 'EMAIL' | 'SLACK') =>
			wantsPaperNotification({
				member: twice,
				committeeId: 'ga',
				preferences: [on('f-chair-ga', 'EMAIL'), on('f-chair-ga', 'SLACK')],
				channel,
				mailByDefault: true
			});
		expect(wants('EMAIL')).toBe(false);
		expect(wants('SLACK')).toBe(false);
	});

	it('keeps the summary when either function wants it', () => {
		const digest = (teamFunctionId: string, enabled: boolean): StoredPreference => ({
			topic: 'COMMITTEE_PAPERS',
			teamFunctionId,
			channel: 'DIGEST',
			enabled
		});
		const wants = (preferences: StoredPreference[]) =>
			wantsPaperNotification({
				member: twice,
				committeeId: 'ga',
				preferences,
				channel: 'DIGEST',
				mailByDefault: true
			});
		expect(wants([digest('f-chair-ga', false), digest('f-consult-ga', true)])).toBe(true);
		expect(wants([digest('f-chair-ga', false), digest('f-consult-ga', false)])).toBe(false);
	});

	it('is false for a member the committee does not concern', () => {
		expect(
			wantsPaperNotification({
				member: { ...twice, role: 'MEMBER' },
				committeeId: 'ga',
				preferences: [],
				channel: 'SLACK',
				mailByDefault: true
			})
		).toBe(false);
	});
});

describe('the groups and inboxes of custom roles', () => {
	const pressInbox: NotifiedInbox = {
		inbox: 'ROLE_SUPPORT',
		committeeId: null,
		roleId: 'press',
		trustedUserId: null
	};

	it("names the function a role's inbox is answered by, and nobody else", () => {
		expect(topicOfInbox({ member: support, inbox: pressInbox })).toEqual({
			topic: 'ROLE_INBOX',
			teamFunctionId: 'f-press'
		});
		expect(topicOfInbox({ member: support, inbox: { ...pressInbox, roleId: 'jury' } })).toBeNull();
		expect(topicOfInbox({ member: chair, inbox: pressInbox })).toBeNull();
	});

	it('keeps the inboxes of two roles apart', () => {
		expect(inboxKey(pressInbox)).not.toBe(inboxKey({ ...pressInbox, roleId: 'jury' }));
	});

	it('puts the functions of a committee and a role into their groups', () => {
		const ga = { kind: 'COMMITTEE' as const, committeeId: 'ga', roleId: null };
		expect(groupTopicsOf({ member: chair, group: ga })).toEqual([
			{ topic: 'CHAT_GROUP', teamFunctionId: 'f-chair-ga' }
		]);
		expect(groupTopicsOf({ member: support, group: ga })).toEqual([]);
		const press = { kind: 'ROLE' as const, committeeId: null, roleId: 'press' };
		expect(groupTopicsOf({ member: support, group: press })).toEqual([
			{ topic: 'CHAT_GROUP', teamFunctionId: 'f-press' }
		]);
	});

	it('tells of a group while one of the functions there wants it', () => {
		const ga = { kind: 'COMMITTEE' as const, committeeId: 'ga', roleId: null };
		const both: NotifiedMember = {
			...chair,
			functions: [...chair.functions, { id: 'f-consult-ga', committeeId: 'ga', kind: 'CONSULTANT' }]
		};
		const off = (teamFunctionId: string): StoredPreference => ({
			topic: 'CHAT_GROUP',
			teamFunctionId,
			channel: 'EMAIL',
			enabled: false
		});
		const asks = (preferences: StoredPreference[]) =>
			wantsGroupNotification({
				member: both,
				group: ga,
				preferences,
				channel: 'EMAIL',
				mailByDefault: true
			});
		expect(asks([off('f-chair-ga')])).toBe(true);
		expect(asks([off('f-chair-ga'), off('f-consult-ga')])).toBe(false);
	});
});

describe('defaultPreference', () => {
	const inbox = { topic: 'PARTICIPANT_CARE', teamFunctionId: null } as const;
	const papers = { topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f' } as const;

	it('puts everything waiting in the summary', () => {
		expect(defaultPreference({ key: inbox, channel: 'DIGEST', mailByDefault: false })).toBe(true);
		expect(defaultPreference({ key: papers, channel: 'DIGEST', mailByDefault: true })).toBe(true);
	});

	it('tells submitted papers only in the summary', () => {
		expect(defaultPreference({ key: papers, channel: 'EMAIL', mailByDefault: true })).toBe(false);
		expect(defaultPreference({ key: papers, channel: 'SLACK', mailByDefault: true })).toBe(false);
	});

	it('sends the mails to the team by mail, whatever the old message switch said', () => {
		expect(defaultPreference({ key: TEAM_MAILS_KEY, channel: 'EMAIL', mailByDefault: false })).toBe(
			true
		);
		expect(defaultPreference({ key: TEAM_MAILS_KEY, channel: 'SLACK', mailByDefault: true })).toBe(
			false
		);
	});
});

describe('hasDigest', () => {
	it('leaves the mails to the team and the scanner problems out of the summary', () => {
		expect(hasDigest('TEAM_MAILS')).toBe(false);
		expect(hasDigest('SCAN_PROBLEM')).toBe(false);
		expect(hasDigest('COMMITTEE_PAPERS')).toBe(true);
		expect(hasDigest('CHAT_REPORT')).toBe(true);
	});

	it('never wants a topic without a summary there, even when a row says so', () => {
		expect(
			wantsNotification({
				preferences: [{ ...TEAM_MAILS_KEY, channel: 'DIGEST', enabled: true }],
				key: TEAM_MAILS_KEY,
				channel: 'DIGEST',
				mailByDefault: true
			})
		).toBe(false);
	});
});

describe('teamMailChannels', () => {
	const stored = (channel: 'EMAIL' | 'SLACK', enabled: boolean): StoredPreference => ({
		...TEAM_MAILS_KEY,
		channel,
		enabled
	});

	it('is mail by default', () => {
		expect(teamMailChannels([])).toEqual({ email: true, slack: false });
	});

	it('is Slack alone, or both, as chosen', () => {
		expect(teamMailChannels([stored('SLACK', true), stored('EMAIL', false)])).toEqual({
			email: false,
			slack: true
		});
		expect(teamMailChannels([stored('SLACK', true)])).toEqual({ email: true, slack: true });
	});

	it('falls back to mail when both were switched off', () => {
		expect(teamMailChannels([stored('SLACK', false), stored('EMAIL', false)])).toEqual({
			email: true,
			slack: false
		});
	});
});

describe('allSwitchedTo', () => {
	const line = { topic: 'PARTICIPANT_CARE', email: true, slack: true, digest: true } as const;
	const teamMails = { topic: 'TEAM_MAILS', email: true, slack: true, digest: null } as const;

	it('asks every channel and the summary', () => {
		expect(allSwitchedTo({ lines: [line, teamMails], enabled: true })).toBe(true);
		expect(allSwitchedTo({ lines: [{ ...line, digest: false }], enabled: true })).toBe(false);
	});

	it('counts the mails to the team as off while they come by mail alone', () => {
		const off = { ...line, email: false, slack: false, digest: false };
		expect(allSwitchedTo({ lines: [off, { ...teamMails, slack: false }], enabled: false })).toBe(
			true
		);
		expect(allSwitchedTo({ lines: [off, teamMails], enabled: false })).toBe(false);
	});
});
