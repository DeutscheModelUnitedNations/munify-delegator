/**
 * What a team member is told about, and how: the rules the notification settings page, the mails
 * (`#api/handlers/email/unreadMessages`), the Slack messages (`#api/handlers/notification/`) and
 * the summary (`teamDigest.ts`) share, so the page lists exactly what is sent.
 */
import { PAPER_ROLES, PARTICIPANT_CARE_ROLES } from '#lib/helpers/teamRoles';
import type { ChatInbox } from '#lib/helpers/chat';

/** How a notification reaches somebody right when it is due. */
export type NotificationChannel = 'EMAIL' | 'SLACK';

/** What a stored choice is about: a channel, or whether the topic is in the summary (`DIGEST`). */
export type PreferenceChannel = NotificationChannel | 'DIGEST';

export type NotificationTopic =
	| 'PARTICIPANT_CARE'
	| 'COMMITTEE_INBOX'
	| 'TRUSTED_SHARED'
	| 'TRUSTED_PERSONAL'
	| 'CHAT_REPORT'
	| 'COMMITTEE_PAPERS'
	| 'SCAN_PROBLEM'
	| 'ROLE_INBOX'
	| 'CHAT_GROUP'
	| 'TEAM_MAILS';

/**
 * One line of the settings: a topic, and for a committee's inbox, papers or group, or a custom
 * role's inbox or group, the member's function there.
 */
export interface TopicKey {
	topic: NotificationTopic;
	teamFunctionId: string | null;
}

/** The mails to the whole team (announcements to the team, the welcome): everybody has it. */
export const TEAM_MAILS_KEY: TopicKey = { topic: 'TEAM_MAILS', teamFunctionId: null };

/**
 * Whether a topic can be in the summary: what waits in the app (messages, papers, reports), not the
 * mails to the team, nor a scanner's problems, which are told once and kept nowhere.
 */
export const hasDigest = (topic: NotificationTopic) =>
	topic !== 'TEAM_MAILS' && topic !== 'SCAN_PROBLEM';

/**
 * Whether a topic is told right away, by mail and on Slack. A committee's papers are only in the
 * summary: papers reach somebody right away through the agenda items they follow
 * (`agendaItemSubscription`, `#lib/helpers/agendaItemSubscriptions`).
 */
export const hasInstantChannels = (topic: NotificationTopic) => topic !== 'COMMITTEE_PAPERS';

/** A team member as far as the notifications ask: their role and functions. */
export interface NotifiedMember {
	userId: string;
	role: string;
	functions: readonly {
		id: string;
		committeeId: string | null;
		/** The custom role of a `ROLE_SUPPORT`. */
		roleId?: string | null;
		kind: string;
	}[];
}

const careRoles: readonly string[] = PARTICIPANT_CARE_ROLES;
const paperRoles: readonly string[] = PAPER_ROLES;

/** A chair's or consultant's function, which answers its committee's inbox. */
const isCommitteeFunction = (held: NotifiedMember['functions'][number]) =>
	(held.kind === 'CHAIR' || held.kind === 'CONSULTANT') && held.committeeId !== null;

/** A function looking after a custom role, which answers its inbox and is in its group. */
const isRoleFunction = (held: NotifiedMember['functions'][number]) =>
	held.kind === 'ROLE_SUPPORT' && !!held.roleId;

/** The topics a member can be told about, in the order the page lists them. */
export function topicsOf(member: NotifiedMember): TopicKey[] {
	const topics: TopicKey[] = [];
	const care = careRoles.includes(member.role);
	if (care) topics.push({ topic: 'PARTICIPANT_CARE', teamFunctionId: null });
	const committeeFunctions = member.functions.filter(isCommitteeFunction);
	for (const held of committeeFunctions) {
		topics.push({ topic: 'COMMITTEE_INBOX', teamFunctionId: held.id });
	}
	for (const held of committeeFunctions) {
		topics.push({ topic: 'CHAT_GROUP', teamFunctionId: held.id });
	}
	for (const held of member.functions.filter(isRoleFunction)) {
		topics.push({ topic: 'ROLE_INBOX', teamFunctionId: held.id });
		topics.push({ topic: 'CHAT_GROUP', teamFunctionId: held.id });
	}
	if (paperRoles.includes(member.role)) {
		for (const held of committeeFunctions) {
			topics.push({ topic: 'COMMITTEE_PAPERS', teamFunctionId: held.id });
		}
	}
	if (member.functions.some((held) => held.kind === 'TRUSTED_PERSON')) {
		topics.push({ topic: 'TRUSTED_SHARED', teamFunctionId: null });
		topics.push({ topic: 'TRUSTED_PERSONAL', teamFunctionId: null });
	}
	if (care) {
		topics.push({ topic: 'CHAT_REPORT', teamFunctionId: null });
		topics.push({ topic: 'SCAN_PROBLEM', teamFunctionId: null });
	}
	topics.push(TEAM_MAILS_KEY);
	return topics;
}

/** The inbox a message waits in, as the notifications tell it apart. */
export interface NotifiedInbox {
	inbox: ChatInbox;
	committeeId: string | null;
	/** The custom role of a `ROLE_SUPPORT` inbox. */
	roleId?: string | null;
	/** A chat with one trusted person: only theirs to read */
	trustedUserId: string | null;
}

/**
 * The topic under which `member` hears of a message waiting in `inbox`, or null when they do not
 * answer it: participant care by role, a committee's inbox by the function they hold there, the
 * trusted persons their shared chat and each the chats written to them alone.
 */
export function topicOfInbox({
	member,
	inbox
}: {
	member: NotifiedMember;
	inbox: NotifiedInbox;
}): TopicKey | null {
	if (inbox.inbox === 'PARTICIPANT_CARE') {
		return careRoles.includes(member.role)
			? { topic: 'PARTICIPANT_CARE', teamFunctionId: null }
			: null;
	}
	if (inbox.inbox === 'TRUSTED_PERSON') {
		if (!member.functions.some((held) => held.kind === 'TRUSTED_PERSON')) return null;
		if (inbox.trustedUserId === null) return { topic: 'TRUSTED_SHARED', teamFunctionId: null };
		return inbox.trustedUserId === member.userId
			? { topic: 'TRUSTED_PERSONAL', teamFunctionId: null }
			: null;
	}
	if (inbox.inbox === 'ROLE_SUPPORT') {
		const held = member.functions.find(
			(fn) => isRoleFunction(fn) && fn.roleId === (inbox.roleId ?? null)
		);
		return held ? { topic: 'ROLE_INBOX', teamFunctionId: held.id } : null;
	}
	const held = member.functions.find(
		(fn) => fn.kind === inbox.inbox && fn.committeeId === inbox.committeeId
	);
	return held ? { topic: 'COMMITTEE_INBOX', teamFunctionId: held.id } : null;
}

/** The group of a committee or custom role, as the notifications tell it apart. */
export interface NotifiedGroup {
	kind: 'COMMITTEE' | 'ROLE';
	committeeId: string | null;
	roleId: string | null;
}

/**
 * The topics under which `member` hears of what participants write in a group: one per function
 * that puts them there (chair or consultant of its committee, support of its role). Empty for
 * anybody not in it. Somebody holding two functions there is told once, when either wants it.
 */
export function groupTopicsOf({
	member,
	group
}: {
	member: NotifiedMember;
	group: NotifiedGroup;
}): TopicKey[] {
	return member.functions
		.filter((held) =>
			group.kind === 'COMMITTEE'
				? isCommitteeFunction(held) && held.committeeId === group.committeeId
				: isRoleFunction(held) && held.roleId === group.roleId
		)
		.map((held) => ({ topic: 'CHAT_GROUP', teamFunctionId: held.id }));
}

/** Whether `member` wants to hear on `channel` of a message in the group: one of `groupTopicsOf` wants it. */
export function wantsGroupNotification({
	member,
	group,
	preferences,
	channel,
	mailByDefault
}: {
	member: NotifiedMember;
	group: NotifiedGroup;
	preferences: readonly StoredPreference[];
	channel: PreferenceChannel;
	mailByDefault: boolean;
}): boolean {
	return groupTopicsOf({ member, group }).some((key) =>
		wantsNotification({ preferences, key, channel, mailByDefault })
	);
}

/**
 * The topics under which `member` hears of a paper submitted in `committeeId`: one per chair or
 * consultant function they hold there, and only while their team role may read the papers (the
 * paper team, `PAPER_ROLES`). Empty for everybody else. Somebody holding both functions there is
 * told once, when either of the two wants it.
 */
export function paperTopicsOf({
	member,
	committeeId
}: {
	member: NotifiedMember;
	committeeId: string;
}): TopicKey[] {
	if (!paperRoles.includes(member.role)) return [];
	return member.functions
		.filter((held) => isCommitteeFunction(held) && held.committeeId === committeeId)
		.map((held) => ({ topic: 'COMMITTEE_PAPERS', teamFunctionId: held.id }));
}

/** Whether `member` hears of new reports: participant care does. */
export const hearsOfReports = (member: Pick<NotifiedMember, 'role'>) =>
	careRoles.includes(member.role);

/**
 * Whether `member` wants to hear on `channel` of a paper submitted in `committeeId`: one of
 * `paperTopicsOf` wants it. A member holding two functions there is told once either way.
 */
export function wantsPaperNotification({
	member,
	committeeId,
	preferences,
	channel,
	mailByDefault
}: {
	member: NotifiedMember;
	committeeId: string;
	preferences: readonly StoredPreference[];
	channel: PreferenceChannel;
	mailByDefault: boolean;
}): boolean {
	return paperTopicsOf({ member, committeeId }).some((key) =>
		wantsNotification({ preferences, key, channel, mailByDefault })
	);
}

/** One stored choice (`notificationPreference`). */
export interface StoredPreference extends TopicKey {
	channel: PreferenceChannel;
	enabled: boolean;
}

/**
 * What holds for `key` on `channel` without a stored choice. Everything waiting is in the summary;
 * a committee's submitted papers are told only there, every other topic by mail and Slack too,
 * mail starting off for someone who switched the unread-messages mails off before there were
 * settings per topic (`mailByDefault`, `user.messageNotificationEmails`). The mails to the team
 * come by mail.
 */
export function defaultPreference({
	key,
	channel,
	mailByDefault
}: {
	key: TopicKey;
	channel: PreferenceChannel;
	mailByDefault: boolean;
}): boolean {
	if (key.topic === 'TEAM_MAILS') return channel === 'EMAIL';
	if (channel === 'DIGEST') return true;
	if (key.topic === 'COMMITTEE_PAPERS') return false;
	return channel === 'EMAIL' ? mailByDefault : true;
}

/** Whether a member wants to hear of `key` on `channel`: their stored choice, else the default. */
export function wantsNotification({
	preferences,
	key,
	channel,
	mailByDefault
}: {
	preferences: readonly StoredPreference[];
	key: TopicKey;
	channel: PreferenceChannel;
	mailByDefault: boolean;
}): boolean {
	if (channel === 'DIGEST' && !hasDigest(key.topic)) return false;
	if (channel !== 'DIGEST' && !hasInstantChannels(key.topic)) return false;
	const stored = preferences.find(
		(preference) =>
			preference.channel === channel &&
			preference.topic === key.topic &&
			preference.teamFunctionId === key.teamFunctionId
	);
	if (stored) return stored.enabled;
	return defaultPreference({ key, channel, mailByDefault });
}

/**
 * How the mails to the team reach a member: by mail, on Slack, or both; never neither (a stored
 * pair of offs, which the settings refuse, reads as mail).
 */
export function teamMailChannels(preferences: readonly StoredPreference[]) {
	const wants = (channel: NotificationChannel) =>
		wantsNotification({ preferences, key: TEAM_MAILS_KEY, channel, mailByDefault: true });
	const slack = wants('SLACK');
	return { email: wants('EMAIL') || !slack, slack };
}

/** An inbox as one string: the Slack messages tell of each inbox once until it is read. */
export const inboxKey = ({ inbox, committeeId, roleId, trustedUserId }: NotifiedInbox) =>
	`${inbox}:${committeeId ?? roleId ?? ''}:${trustedUserId ?? ''}`;

/** A group as one string, for the same purpose. */
export const groupKey = (chatId: string) => `group:${chatId}`;

/** A line of the settings as the buttons switching everything read it. */
export interface SwitchedLine {
	topic: NotificationTopic;
	/** Null where the topic is only in the summary. */
	email: boolean | null;
	slack: boolean | null;
	/** Null where the topic is not in the summary. */
	digest?: boolean | null;
}

/**
 * Whether every switch of `lines` already is where switching everything to `enabled` puts it
 * (`allPreferences` in the API): mail, Slack and the summary alike, except that the mails to the
 * team keep coming by mail.
 */
export function allSwitchedTo({
	lines,
	enabled
}: {
	lines: readonly SwitchedLine[];
	enabled: boolean;
}) {
	return lines.every((line) =>
		line.topic === 'TEAM_MAILS'
			? line.email && line.slack === enabled
			: (line.email === null || line.email === enabled) &&
				(line.slack === null || line.slack === enabled) &&
				(line.digest === null || line.digest === undefined || line.digest === enabled)
	);
}
