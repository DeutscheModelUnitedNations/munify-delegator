import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';
import { translateTeamRole } from '#lib/utils/enumTranslations';
import { notificationTopicLabel } from '#lib/helpers/teamNotificationLabels';
import { teamMailChannels, type StoredPreference } from '#lib/helpers/teamNotifications';
import type { NotificationScheduleSettings } from '#lib/helpers/notificationSchedule';
import type { EmailPlaceholderValues, FilledEmailText } from '#api/handlers/email/emailText';
import { inlineParts } from '#api/handlers/email/templates/inlineLinks';
import { settingLines, type NotificationSetting, type SettingsMember } from './settingLines';
import { slackEscape } from './slackApi';

/**
 * What the kickoff (`TEAM_KICKOFF`, `teamKickoff.ts`) tells a team member: the pure part. Their
 * function, every topic they are told about with how it reaches them right now, the agenda items
 * they follow, when notifications and the summary come, and whether Slack reaches them. All of it
 * read in the locale it is asked in, as the values of the mail's placeholders and its list.
 */

/** Whether, and where, the conference's Slack workspace reaches the member. */
export type KickoffSlack =
	| { state: 'NO_WORKSPACE' }
	| { state: 'CONNECTED' | 'NOT_FOUND' | 'UNAVAILABLE'; workspace: string };

export interface KickoffFacts {
	member: SettingsMember;
	preferences: readonly StoredPreference[];
	mailByDefault: boolean;
	schedule: NotificationScheduleSettings;
	/** How many agenda items they follow; null when their role may not follow any. */
	follows: number | null;
	/**
	 * How changes on the papers they reviewed reach them (`reviewedPaperSetting`, a webhook only
	 * counted when chosen); null when their role does not hear of them.
	 */
	reviewedPapers: { email: boolean; slack: boolean; digest: boolean; webhook: boolean } | null;
	slack: KickoffSlack;
	/** The function the kickoff is about (it was just given); without one, all of theirs. */
	functionId: string | null;
	origin: string;
}

/** Where a team member chooses how they are told. */
export const settingsUrl = (origin: string) => `${origin}/my-account/notifications`;

const listOf = (parts: readonly string[]) =>
	new Intl.ListFormat(getLocale(), { type: 'conjunction' }).format(parts);

type HeldFunction = SettingsMember['functions'][number];

/** A function as the kickoff names it: "Vorsitz des Gremiums Sicherheitsrat (SR)". */
function functionPhrase(held: HeldFunction) {
	const committee = held.committee ? `${held.committee.name} (${held.committee.abbreviation})` : '';
	switch (held.kind) {
		case 'CHAIR':
			return m.teamKickoffFunctionChair({ committee });
		case 'CONSULTANT':
			return m.teamKickoffFunctionConsultant({ committee });
		case 'ROLE_SUPPORT':
			return m.teamKickoffFunctionRoleSupport({ role: held.role?.name ?? '' });
		default:
			return m.teamKickoffFunctionTrustedPerson();
	}
}

/** What they are on the team as: the function just given, else all of theirs, else their role. */
function functionValue({ member, functionId }: Pick<KickoffFacts, 'member' | 'functionId'>) {
	const given = member.functions.find((held) => held.id === functionId);
	if (given) return functionPhrase(given);
	if (member.functions.length > 0) return listOf(member.functions.map(functionPhrase));
	return translateTeamRole(member.role);
}

/** The names of the channels switched on, in the settings page's order. */
const channelNames = ({
	email,
	slack,
	digest
}: {
	email?: boolean | null;
	slack?: boolean | null;
	digest?: boolean | null;
}) => [
	...(email ? [m.notificationsChannelEmail()] : []),
	...(slack ? [m.notificationsChannelSlack()] : []),
	...(digest ? [m.notificationsChannelDigest()] : [])
];

/** How a topic reaches them: "E-Mail, Slack und Zusammenfassung", "nur in der Zusammenfassung", "aus". */
function channelsOf(line: NotificationSetting, preferences: readonly StoredPreference[]) {
	if (line.topic === 'TEAM_MAILS') return listOf(channelNames(teamMailChannels(preferences)));
	if (line.email === null) return line.digest ? m.teamKickoffOnlyDigest() : m.teamKickoffOff();
	const channels = channelNames(line);
	return channels.length > 0 ? listOf(channels) : m.teamKickoffOff();
}

/** The topics that are an inbox, which the settings page lists under its inbox's name alone. */
const INBOX_TOPICS: ReadonlySet<string> = new Set([
	'PARTICIPANT_CARE',
	'COMMITTEE_INBOX',
	'ROLE_INBOX',
	'TRUSTED_SHARED'
]);

/** What a line is about: the settings page's name, an inbox named as one. */
const topicOf = (line: NotificationSetting) =>
	INBOX_TOPICS.has(line.topic)
		? m.teamKickoffInbox({ inbox: notificationTopicLabel(line) })
		: notificationTopicLabel(line);

/** One line per topic: what it is and how it reaches them, as the settings page lists them. */
export function kickoffItems({
	member,
	preferences,
	mailByDefault
}: Pick<KickoffFacts, 'member' | 'preferences' | 'mailByDefault'>) {
	return settingLines({ member, preferences, mailByDefault }).map((line) =>
		m.teamKickoffTopicLine({
			topic: topicOf(line),
			channels: channelsOf(line, preferences)
		})
	);
}

/** "15 Min." or "2 Std.", as the settings page writes them. */
const duration = (minutes: number) =>
	minutes < 60
		? m.notificationsMinutes({ minutes })
		: m.notificationsHours({ hours: minutes / 60 });

/** When a notification comes, the pause after it, and when the summary comes. */
function timingValue(schedule: NotificationScheduleSettings) {
	const delay =
		schedule.delayMinutes === 0
			? m.teamKickoffTimingNow()
			: m.teamKickoffTimingDelay({ delay: duration(schedule.delayMinutes) });
	const pause =
		schedule.cooldownMinutes > 0
			? [m.teamKickoffTimingPause({ pause: duration(schedule.cooldownMinutes) })]
			: [];
	const digestChannels = channelNames({ email: schedule.digestEmail, slack: schedule.digestSlack });
	const digest =
		schedule.digestIntervalDays === null
			? m.teamKickoffTimingNoDigest()
			: m.teamKickoffTimingDigest({
					every:
						schedule.digestIntervalDays === 1
							? m.teamKickoffEveryDay()
							: m.teamKickoffEveryDays({ days: schedule.digestIntervalDays }),
					hour: schedule.digestHour,
					channels: listOf(digestChannels)
				});
	return [delay, ...pause, digest].join(' ');
}

/** The agenda items they follow; nothing for whoever may not follow any. */
function followsValue(follows: number | null) {
	if (follows === null) return '';
	return follows === 0 ? m.teamKickoffFollowsNone() : m.teamKickoffFollowsSome({ count: follows });
}

/** How changes on the papers they reviewed reach them; nothing for whoever does not hear of them. */
function reviewedPapersValue(reviewed: KickoffFacts['reviewedPapers']) {
	if (!reviewed) return '';
	const channels = [
		...channelNames(reviewed),
		...(reviewed.webhook ? [m.notificationsChannelWebhook()] : [])
	];
	return channels.length === 0
		? m.teamKickoffReviewedPapersOff()
		: m.teamKickoffReviewedPapers({ channels: listOf(channels) });
}

/** Whether Slack reaches them, and what to do when it does not. */
function slackValue(slack: KickoffSlack) {
	switch (slack.state) {
		case 'NO_WORKSPACE':
			return m.teamKickoffSlackNoWorkspace();
		case 'CONNECTED':
			return m.teamKickoffSlackConnected({ workspace: slack.workspace });
		case 'NOT_FOUND':
			return m.teamKickoffSlackNotFound({ workspace: slack.workspace });
		case 'UNAVAILABLE':
			return m.teamKickoffSlackUnavailable({ workspace: slack.workspace });
	}
}

/** The values of the kickoff's placeholders, in the locale it is asked in. */
export function kickoffValues(facts: KickoffFacts): EmailPlaceholderValues {
	return {
		function: functionValue(facts),
		// the conference's own text has no placeholder of its own for it: it goes with the follows
		follows: [followsValue(facts.follows), reviewedPapersValue(facts.reviewedPapers)]
			.filter(Boolean)
			.join(' '),
		timing: timingValue(facts.schedule),
		slack: slackValue(facts.slack),
		settingsLink: settingsUrl(facts.origin)
	};
}

/** A paragraph as Slack shows it: its text escaped, its `[label](url)` links as Slack links. */
const slackParagraph = (paragraph: string) =>
	inlineParts(paragraph)
		.map((part) =>
			part.href ? `<${part.href}|${slackEscape(part.text)}>` : slackEscape(part.text)
		)
		.join('');

/**
 * The kickoff on Slack: everything the mail says, in the same words (the conference's own where it
 * wrote them), with the settings as a link where the mail has its button.
 */
export function kickoffSlackText({
	filled,
	greeting,
	button
}: {
	filled: FilledEmailText;
	greeting: string;
	button: { label: string; url: string };
}) {
	return [
		`*${slackEscape(filled.heading)}*`,
		'',
		slackEscape(greeting),
		...filled.paragraphs.flatMap((paragraph) => ['', slackParagraph(paragraph)]),
		...(filled.items.length > 0
			? ['', ...filled.items.map((item) => `• ${slackParagraph(item)}`)]
			: []),
		...filled.closing.flatMap((paragraph) => ['', slackParagraph(paragraph)]),
		'',
		`:gear: <${button.url}|${slackEscape(button.label)}>`
	].join('\n');
}
