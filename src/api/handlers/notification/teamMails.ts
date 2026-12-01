import { and, eq } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import { teamMailChannels } from '#lib/helpers/teamNotifications';
import type { DueEmail } from '#api/handlers/email/dueEmails';
import { preferencesOfMembers, workspaceOfConference } from './notificationStore';
import {
	announcementSlackText,
	deliverSlackMessage,
	teamWelcomeSlackText
} from './slackNotifications';

/**
 * The mails to the whole team (announcements reaching the team, the welcome) on Slack: each team
 * member chooses mail, Slack or both (`TEAM_MAILS`). The mail sweep asks here before it sends one
 * to a team member: whoever wants it on Slack is told there once, and the mail goes out too when
 * they want both, or when Slack could not reach them (no workspace, an address unknown there).
 */

/** The kinds of mail that are the team's mails when they go to a team member. */
const TEAM_MAIL_KINDS: ReadonlySet<DueEmail['kind']> = new Set(['ANNOUNCEMENT', 'TEAM_WELCOME']);

/** Under which key a team mail is written down as told on Slack. */
const LOG_KEY = 'team-mail';

/**
 * Tells a team member the mail `email` on Slack if they want it there; answers whether the mail
 * still has to go out. A participant, or anybody Slack cannot reach, gets the mail.
 */
export async function tellTeamMailOnSlack({
	conference,
	email,
	origin
}: {
	conference: { id: string; title: string };
	email: DueEmail;
	origin: string;
}): Promise<{ mail: boolean }> {
	if (!TEAM_MAIL_KINDS.has(email.kind)) return { mail: true };
	const member = await db.query.teamMember.findFirst({
		where: { conferenceId: conference.id, userId: email.recipient.id },
		columns: { id: true }
	});
	if (!member) return { mail: true };
	const preferences = await preferencesOfMembers({ teamMemberIds: [member.id] });
	const channels = teamMailChannels(preferences.get(member.id) ?? []);
	if (!channels.slack) return { mail: true };

	const subjectId = `${email.kind}:${email.subjectKey}`;
	const log = schema.slackNotification;
	const [told] = await db
		.select({ id: log.id })
		.from(log)
		.where(
			and(eq(log.teamMemberId, member.id), eq(log.inboxKey, LOG_KEY), eq(log.subjectId, subjectId))
		)
		.limit(1);
	if (told) return { mail: channels.email };

	const workspace = await workspaceOfConference(conference.id);
	if (!workspace) return { mail: true };
	const at = { conferenceTitle: conference.title, conferenceId: conference.id, origin };
	const delivered = await deliverSlackMessage({
		recipients: { workspace },
		member: { id: member.id, user: email.recipient },
		text: () =>
			email.kind === 'ANNOUNCEMENT'
				? announcementSlackText({ ...at, title: email.announcement?.title ?? '' })
				: teamWelcomeSlackText(at)
	});
	if (!delivered) return { mail: true };
	await db.insert(log).values({ teamMemberId: member.id, inboxKey: LOG_KEY, subjectId });
	return { mail: channels.email };
}
