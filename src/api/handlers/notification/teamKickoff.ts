import { z } from 'zod';
import { db, schema } from '#api/db/db';
import { eq } from 'drizzle-orm';
import { apiError } from '#api/services/errors';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { nanoid } from '#lib/helpers/nanoid';
import { mayFollowAgendaItems } from '#lib/helpers/agendaItemSubscriptions';
import {
	hearsOfReviewedPapers,
	reviewedPaperChoiceOf,
	type ReviewedPaperChoice
} from '#lib/helpers/reviewedPapers';
import {
	fillNoticeText,
	loadWording,
	renderNoticeEmail,
	sendByHand,
	type ConferenceWording
} from '#api/handlers/email/emailDelivery';
import { recipientName } from '#api/handlers/email/emailContent';
import type { SnapshotUser } from '#api/handlers/email/dueEmails';
import {
	preferencesOfMembers,
	scheduleOfUser,
	workspaceOfConference,
	storedReviewedPaperChoice
} from './notificationStore';
import { slackUserOf } from './slackUsers';
import { deliverSlackMessage } from './slackNotifications';
import {
	kickoffItems,
	kickoffSlackText,
	kickoffValues,
	settingsUrl,
	type KickoffFacts,
	type KickoffSlack
} from './kickoffText';

/**
 * The kickoff (`TEAM_KICKOFF`): a team member is told what DELEGATOR notifies them about, how it
 * reaches them right now, when, whether Slack finds them and where they change it. It goes out
 * when they get a function (`giveTeamFunction`, once per function) and when the team sends it from
 * the team table, always by mail and, where the conference's workspace knows them, on Slack in the
 * same words, whatever their notification settings: it is about those settings. Logged like a mail
 * sent by hand.
 */

const KIND = 'TEAM_KICKOFF';

const MEMBER = {
	columns: { id: true, role: true, conferenceId: true, userId: true },
	with: {
		user: {
			columns: {
				id: true,
				email: true,
				givenName: true,
				familyName: true,
				locale: true,
				birthday: true,
				messageNotificationEmails: true
			}
		},
		conference: { columns: { title: true } },
		functions: {
			columns: { id: true, committeeId: true, roleId: true, kind: true },
			with: {
				committee: { columns: { abbreviation: true, name: true } },
				role: { columns: { name: true } }
			}
		}
	}
} as const;

/** How the kickoff went: whether the mail and the Slack message went out. */
export interface KickoffResult {
	mail: boolean;
	slack: boolean;
}

/** Whether, and as whom, the conference's workspace reaches the user. */
async function slackOf({
	conferenceId,
	user
}: {
	conferenceId: string;
	user: { id: string; email: string };
}) {
	const workspace = await workspaceOfConference(conferenceId);
	if (!workspace) return { slack: { state: 'NO_WORKSPACE' } satisfies KickoffSlack, workspace };
	const { connection } = await slackUserOf({ workspace, user });
	const slack: KickoffSlack = { state: connection, workspace: workspace.name };
	return { slack, workspace };
}

/** Renders the kickoff mail for `facts` in the recipient's language and the conference's words. */
export function renderKickoffEmail({
	recipient,
	conferenceTitle,
	wording,
	facts
}: {
	recipient: SnapshotUser;
	conferenceTitle: string;
	wording: ConferenceWording;
	facts: KickoffFacts;
}) {
	return renderNoticeEmail({
		kind: KIND,
		recipient,
		conferenceTitle,
		wording,
		values: () => kickoffValues(facts),
		items: () => kickoffItems(facts),
		button: () => ({ label: m.emailAutoTeamKickoffButton(), url: settingsUrl(facts.origin) })
	});
}

/** The kickoff as a Slack message: what the mail says, in the recipient's language. */
function kickoffSlackMessage({
	recipient,
	conferenceTitle,
	wording,
	facts
}: {
	recipient: SnapshotUser;
	conferenceTitle: string;
	wording: ConferenceWording;
	facts: KickoffFacts;
}) {
	const filled = fillNoticeText({
		kind: KIND,
		recipient,
		conferenceTitle,
		wording,
		values: () => kickoffValues(facts)
	});
	return kickoffSlackText({
		filled: { ...filled, items: kickoffItems(facts) },
		greeting: m.emailGreeting({ name: recipientName(recipient) }),
		button: { label: m.emailAutoTeamKickoffButton(), url: settingsUrl(facts.origin) }
	});
}

/**
 * Sends a team member their kickoff, by mail and on Slack where the workspace knows them.
 * `functionId` names the function just given (the kickoff is about it, once); without one it is
 * sent by hand (`sentById`) and names all their functions. `undefined` for a member that is gone.
 */
/** How changes on reviewed papers reach the member, for the kickoff; null when they hear of none. */
function reviewedPapersOf({
	role,
	stored
}: {
	role: string;
	stored: ReviewedPaperChoice | undefined;
}): KickoffFacts['reviewedPapers'] {
	if (!hearsOfReviewedPapers(role)) return null;
	const choice = reviewedPaperChoiceOf(stored);
	return {
		email: choice.email,
		slack: choice.slack,
		digest: choice.digest,
		webhook: !!choice.webhookId
	};
}

export async function sendTeamKickoff({
	teamMemberId,
	functionId = null,
	sentById = null,
	origin
}: {
	teamMemberId: string;
	functionId?: string | null;
	sentById?: string | null;
	origin: string;
}): Promise<KickoffResult | undefined> {
	const member = await db.query.teamMember.findFirst({ where: { id: teamMemberId }, ...MEMBER });
	if (!member) return undefined;
	const { user, conference, conferenceId } = member;
	const [preferences, schedule, follows, reviewedSetting, { slack, workspace }, wording] =
		await Promise.all([
			preferencesOfMembers({ teamMemberIds: [member.id] }),
			scheduleOfUser(user.id),
			mayFollowAgendaItems(member.role)
				? db.$count(
						schema.agendaItemSubscription,
						eq(schema.agendaItemSubscription.teamMemberId, member.id)
					)
				: Promise.resolve(null),
			storedReviewedPaperChoice(user.id),
			slackOf({ conferenceId, user }),
			loadWording(conferenceId)
		]);
	const facts: KickoffFacts = {
		member,
		preferences: preferences.get(member.id) ?? [],
		mailByDefault: user.messageNotificationEmails,
		schedule,
		follows,
		reviewedPapers: reviewedPapersOf({ role: member.role, stored: reviewedSetting }),
		slack,
		functionId,
		origin
	};

	const error = await sendByHand({
		conferenceId,
		kind: KIND,
		userId: user.id,
		subjectKey: functionId ?? nanoid(),
		to: user.email,
		sentById,
		render: () =>
			renderKickoffEmail({ recipient: user, conferenceTitle: conference.title, wording, facts })
	});
	if (error !== undefined)
		logger.warn('Sending a team kickoff by mail failed', { teamMemberId, error });

	const onSlack =
		workspace && slack.state === 'CONNECTED'
			? await deliverSlackMessage({
					recipients: { workspace },
					member: { id: member.id, user },
					text: () =>
						kickoffSlackMessage({
							recipient: user,
							conferenceTitle: conference.title,
							wording,
							facts
						})
				})
			: false;
	return { mail: error === undefined, slack: onSlack };
}

/**
 * Sends the kickoff for a function just given, without holding up whoever gave it: what goes wrong
 * is logged.
 */
export function kickOffFunction({
	teamMemberId,
	functionId,
	origin
}: {
	teamMemberId: string;
	functionId: string;
	origin: string;
}) {
	void sendTeamKickoff({ teamMemberId, functionId, origin }).catch((error: unknown) =>
		logger.error('Sending a team kickoff failed', { error, teamMemberId, functionId })
	);
}

/** At most this many kickoffs per call: each is a mail and a Slack message sent while the caller waits. */
const MAX_KICKOFFS = 200;

/** The team members a kickoff goes to by hand: some, none twice. */
export const kickoffMembersSchema = z
	.array(z.string().min(1))
	.min(1, { error: () => m.teamKickoffNobody() })
	.max(MAX_KICKOFFS, { error: () => m.teamKickoffTooMany({ max: MAX_KICKOFFS }) })
	.transform((ids) => [...new Set(ids)]);

/** How sending kickoffs by hand went, counted over the members. */
export interface KickoffCounts {
	mailed: number;
	onSlack: number;
	failed: number;
}

/**
 * Sends the kickoff by hand to team members of `conferenceId`, one after the other; NOT_FOUND
 * when one of them is not on its team.
 */
export async function sendTeamKickoffs({
	conferenceId,
	teamMemberIds,
	sentById,
	origin
}: {
	conferenceId: string;
	teamMemberIds: readonly string[];
	sentById: string | null;
	origin: string;
}): Promise<KickoffCounts> {
	const members = await db.query.teamMember.findMany({
		where: { conferenceId, id: { in: [...teamMemberIds] } },
		columns: { id: true }
	});
	if (members.length !== teamMemberIds.length) {
		throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	}
	const counts: KickoffCounts = { mailed: 0, onSlack: 0, failed: 0 };
	for (const member of members) {
		const result = await sendTeamKickoff({ teamMemberId: member.id, sentById, origin });
		if (result?.mail) counts.mailed += 1;
		else counts.failed += 1;
		if (result?.slack) counts.onSlack += 1;
	}
	return counts;
}
