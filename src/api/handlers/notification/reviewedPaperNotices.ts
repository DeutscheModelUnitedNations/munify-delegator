import { and, eq, inArray, sql } from 'drizzle-orm';
import { db, schema, type Transaction } from '#api/db/db';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { translatePaperStatus } from '#lib/utils/enumTranslations';
import { webhookUsable, type PaperChannel } from '#lib/helpers/agendaItemSubscriptions';
import { reviewedPaperChannels, reviewedPaperChoiceOf } from '#lib/helpers/reviewedPapers';
import { MAIL_USER } from '#api/handlers/email/announcementEmails';
import { renderFixedEmail, sendingError, errorText } from '#api/handlers/email/emailDelivery';
import { mailTransport } from '#api/handlers/email/mailTransport';
import { paperSubmissionValues } from '#api/handlers/email/paperSubmittedEmail';
import {
	fireWebhook,
	recordWebhookAnswer,
	webhookById,
	webhooksByIds,
	type StoredWebhook
} from '#api/handlers/notificationWebhook/notificationWebhookService';
import { fireLogOf } from '#api/handlers/notificationWebhook/webhookRules';
import { schedulesOfUsers, workspaceOfConference } from './notificationStore';
import { deliverSlackMessage } from './slackNotifications';
import { slackEscape } from './slackApi';
import { notificationSettingsPage } from './digestEntries';
import { takeBackClaims } from './paperNotices';
import {
	DESCRIBED_PAPER,
	papersDue,
	pendingSince,
	toldSoFarOf,
	type TellingStatus
} from './paperNoticeRules';
import {
	changedPaperIds,
	changesSince,
	changeUrl,
	paperChangesOf,
	reviewedNoticeOf,
	reviewedWebhookPayloadOf,
	reviewerMembersOf,
	reviewersOf,
	waitingChanges,
	type PaperChange,
	type ReviewerRow
} from './reviewedPaperRules';

/**
 * Tells team members of changes on the papers they reviewed (`reviewedPaperSetting`): a new version
 * handed in or saved by the team, another reviewer's review. By mail, on Slack and through one of
 * their webhooks, as they chose; in the summary as well (`teamDigest.ts`). Like the paper notices
 * (`paperNotices.ts`): what changed since a member was last told on a channel waits their delay, the
 * next notification their pause, and one notification per conference names everything waiting.
 * A version a followed agenda item tells on the same channel is left to it (`toldByFollow`). A
 * webhook is called only where AI assistants are allowed, without papers somebody prepares a review
 * draft for, and is told no names.
 *
 * Runs in the `send-emails` job and right after a version is handed in or a review is sent (for
 * members without a delay). What is due is written down as told (`reviewedPaperNotice`, `SENDING`)
 * under a lock per member and channel, then sent outside it, so two runs tell once. Papers without
 * an agenda item (introduction papers) are left out, as in the paper notices.
 */

type Tx = Transaction;
type PaperStatus = PaperChange['status'];

/** The papers of the conference the reviewing team members reviewed, and when each first did. */
async function loadReviewers({
	conferenceId,
	paperId,
	teamMemberId
}: {
	conferenceId: string;
	paperId?: string;
	teamMemberId?: string;
}) {
	const rows = await db.execute<ReviewerRow>(
		sql`select tm.id as team_member_id, tm.user_id, tm.role, p.id as paper_id,
				extract(epoch from min(pr.created_at)) as first_review_at
			from team_member tm
				join paper_review pr on pr.reviewer_id = tm.user_id
				join paper_version pv on pv.id = pr.paper_version_id
				join paper p on p.id = pv.paper_id
				join delegation d on d.id = p.delegation_id
			where tm.conference_id = ${conferenceId} and d.conference_id = ${conferenceId}
				${paperId ? sql`and p.id = ${paperId}` : sql``}
				${teamMemberId ? sql`and tm.id = ${teamMemberId}` : sql``}
			group by tm.id, tm.user_id, tm.role, p.id`,
		'objects'
	);
	return reviewersOf(rows);
}

/** Everything deciding what the reviewing members hear, and how. */
async function loadMembers({ conferenceId, paperId }: { conferenceId: string; paperId?: string }) {
	const reviewers = await loadReviewers({ conferenceId, paperId });
	if (reviewers.length === 0) return { members: [], webhooks: new Map<string, StoredWebhook>() };
	const userIds = reviewers.map((member) => member.userId);
	const [users, settings, schedules, follows] = await Promise.all([
		db.query.user.findMany({ where: { id: { in: userIds } }, ...MAIL_USER }),
		db.query.reviewedPaperSetting.findMany({ where: { userId: { in: userIds } } }),
		schedulesOfUsers(userIds),
		db.query.agendaItemSubscription.findMany({
			where: { teamMemberId: { in: reviewers.map((member) => member.id) } },
			columns: { teamMemberId: true, agendaItemId: true, email: true, slack: true, webhookId: true }
		})
	]);
	const webhooks = await webhooksByIds(
		settings.flatMap((setting) => (setting.webhookId ? [setting.webhookId] : []))
	);
	const members = reviewerMembersOf({ reviewers, users, settings, schedules, follows });
	return { members, webhooks };
}

type ReviewerMember = Awaited<ReturnType<typeof loadMembers>>['members'][number];

/** The papers, with their versions and reviews since `after`. */
function loadPapers({ paperIds, after }: { paperIds: readonly string[]; after: Date }) {
	return db.query.paper.findMany({
		where: { id: { in: [...paperIds] } },
		columns: { id: true, type: true, status: true },
		with: {
			...DESCRIBED_PAPER,
			versions: {
				columns: {
					id: true,
					version: true,
					status: true,
					createdAt: true,
					editedByTeam: true,
					editedByUserId: true
				},
				with: {
					editedBy: { columns: { givenName: true, familyName: true } },
					reviews: {
						where: { createdAt: { gt: after } },
						columns: { id: true, createdAt: true, statusAfter: true, reviewerId: true },
						with: { reviewer: { columns: { givenName: true, familyName: true } } }
					}
				}
			}
		}
	});
}

/**
 * The changes since `after` on the papers, with each paper's status now and whether somebody
 * prepares a review draft for it.
 */
async function loadChanges({
	paperIds,
	after,
	conferenceTitle
}: {
	paperIds: readonly string[];
	after: Date;
	conferenceTitle: string;
}) {
	if (paperIds.length === 0) {
		return { changes: [], statusOf: new Map<string, PaperStatus>(), drafted: new Set<string>() };
	}
	const [papers, drafts] = await Promise.all([
		loadPapers({ paperIds, after }),
		db.query.paperReviewDraft.findMany({
			where: { paperId: { in: [...paperIds] } },
			columns: { paperId: true }
		})
	]);
	const changes = paperChangesOf({ papers, after, conferenceTitle });
	return {
		changes,
		statusOf: new Map(papers.map((paper) => [paper.id, paper.status])),
		drafted: new Set(drafts.map((draft) => draft.paperId))
	};
}

type Changes = Awaited<ReturnType<typeof loadChanges>>;

interface Telling {
	member: ReviewerMember;
	channel: PaperChannel;
	webhook: StoredWebhook | undefined;
	conferenceId: string;
	conferenceTitle: string;
	origin: string;
	now: Date;
	known: Changes;
	workspace: Awaited<ReturnType<typeof workspaceOfConference>>;
}

/** The lock per member and channel that claims and takebacks run under. */
async function lockNotices({ tx, telling }: { tx: Tx; telling: Telling }) {
	await tx.execute(
		sql`select pg_advisory_xact_lock(hashtextextended(${`reviewed:${telling.member.id}:${telling.channel}`}, 0))`
	);
}

/** What the member was told of their reviewed papers on the channel (`toldSoFarOf`). */
async function toldSoFar({ tx, telling }: { tx: Tx; telling: Telling }) {
	const log = schema.reviewedPaperNotice;
	const rows = await tx
		.select({
			toldUpTo: log.toldUpTo,
			createdAt: log.createdAt,
			updatedAt: log.updatedAt,
			status: log.status
		})
		.from(log)
		.where(and(eq(log.teamMemberId, telling.member.id), eq(log.channel, telling.channel)));
	const failedOf = (toldUpTo: Date) =>
		rows.filter((row) => row.status === 'FAILED' && row.toldUpTo.getTime() === toldUpTo.getTime())
			.length;
	return toldSoFarOf({
		tellings: rows.map((row) => ({
			versionAt: row.toldUpTo,
			toldAt: row.createdAt,
			status: row.status satisfies TellingStatus,
			updatedAt: row.updatedAt,
			failed: failedOf(row.toldUpTo)
		})),
		now: telling.now
	});
}

/** What waits for the member on the channel and is due now; undefined if nothing. */
async function dueChanges({ tx, telling }: { tx: Tx; telling: Telling }) {
	const { member, channel, now, known } = telling;
	const { toldUpTo, lastToldAt, inFlight } = await toldSoFar({ tx, telling });
	// the notification before is still on its way: wait for how it ends
	if (inFlight) return undefined;
	const after = changesSince({ toldUpTo, noticesSince: member.noticesSince, now });
	const ordered = waitingChanges({ member, channel, known, after });
	const timing = ordered.map((change) => ({ submittedAt: change.at }));
	if (!papersDue({ pending: timing, lastToldAt, schedule: member.schedule, now })) return undefined;
	return reviewedNoticeOf(ordered);
}

type Due = NonNullable<Awaited<ReturnType<typeof dueChanges>>>;

/** Writes down what is due as told, under the lock; nothing is sent here. */
async function claimChanges(telling: Telling): Promise<{ due: Due; logId: string } | undefined> {
	return db.transaction(async (tx) => {
		await lockNotices({ tx, telling });
		const due = await dueChanges({ tx, telling });
		if (!due) return undefined;
		const [row] = await tx
			.insert(schema.reviewedPaperNotice)
			.values({
				teamMemberId: telling.member.id,
				channel: telling.channel,
				toldUpTo: due.toldUpTo,
				paperIds: due.paperIds,
				status: 'SENDING',
				webhookId: telling.channel === 'WEBHOOK' ? (telling.webhook?.id ?? null) : null
			})
			.returning({ id: schema.reviewedPaperNotice.id });
		return row ? { due, logId: row.id } : undefined;
	});
}

/** Settles a claimed notice: sent, or failed (tried again in a later run, `countsAsTold`). */
async function settle({
	logId,
	status,
	httpStatus = null,
	sessionUrl = null
}: {
	logId: string;
	status: 'SENT' | 'FAILED';
	httpStatus?: number | null;
	sessionUrl?: string | null;
}) {
	await db
		.update(schema.reviewedPaperNotice)
		.set({ status, httpStatus, sessionUrl, updatedAt: new Date() })
		.where(eq(schema.reviewedPaperNotice.id, logId));
}

/** One line naming a change, in the locale it is rendered in; `escape` for what the team wrote. */
function changeLine({
	change,
	escape = (text) => text
}: {
	change: PaperChange;
	escape?: (text: string) => string;
}) {
	const values = paperSubmissionValues({ paper: change.paper, escape });
	const who = escape(change.actorName ?? m.reviewedPaperSomebody());
	if (change.kind === 'REVIEW') {
		return m.reviewedPaperChangeReview({
			...values,
			reviewer: who,
			status: translatePaperStatus(change.status)
		});
	}
	return change.byTeam
		? m.reviewedPaperChangeTeamEdit({ ...values, editor: who })
		: m.reviewedPaperChangeVersion(values);
}

/** Where the conference's papers open. */
const paperhubUrl = ({ origin, conferenceId }: { origin: string; conferenceId: string }) =>
	`${origin}/dashboard/${conferenceId}/paperhub`;

/** The button of a notice: the paper when it names one, else the paper hub. */
function noticeLink({ telling, due }: { telling: Telling; due: Due }) {
	const [first] = due.changes;
	return due.paperIds.length === 1
		? changeUrl({ origin: telling.origin, change: first })
		: paperhubUrl({ origin: telling.origin, conferenceId: telling.conferenceId });
}

async function mailChanges({
	telling,
	claimed
}: {
	telling: Telling;
	claimed: { due: Due; logId: string };
}) {
	const { member, conferenceTitle, origin } = telling;
	const { due, logId } = claimed;
	try {
		const { subject, html, text } = await renderFixedEmail({
			recipient: member.user,
			conferenceTitle,
			content: () => ({
				subject: m.reviewedPaperNoticeSubject(),
				heading: m.reviewedPaperNoticeHeading(),
				paragraphs: [m.reviewedPaperNoticeIntro({ conference: conferenceTitle })],
				items: due.changes.map((change) => changeLine({ change })),
				closing: [m.reviewedPaperNoticeSettings({ url: notificationSettingsPage(origin) })],
				button: { label: m.reviewedPaperNoticeButton(), url: noticeLink({ telling, due }) }
			})
		});
		const error = sendingError(
			await mailTransport.sendEmail({ to: member.user.email, subject, html, text })
		);
		await settle({ logId, status: error ? 'FAILED' : 'SENT' });
		if (error)
			logger.warn('Telling changes on reviewed papers by mail failed', {
				teamMemberId: member.id,
				error
			});
	} catch (error) {
		await settle({ logId, status: 'FAILED' });
		logger.warn('Telling changes on reviewed papers by mail failed', {
			teamMemberId: member.id,
			error: errorText(error)
		});
	}
}

/** The Slack message about changes on reviewed papers. */
const reviewedSlackText = ({
	changes,
	conferenceTitle,
	link
}: {
	changes: readonly PaperChange[];
	conferenceTitle: string;
	link: string;
}) =>
	[
		m.slackReviewedPapersChanged({ conference: slackEscape(conferenceTitle) }),
		...changes.map((change) => `• ${changeLine({ change, escape: slackEscape })}`),
		`<${link}|${m.slackOpenPaperhub()}>`
	].join('\n');

const noticeLog = schema.reviewedPaperNotice;

/** The member's Slack notices, for taking back the ones after a failed one. */
const slackClaimsOf = ({ tx, teamMemberId }: { tx: Tx; teamMemberId: string }) =>
	tx
		.select({ id: noticeLog.id, createdAt: noticeLog.createdAt })
		.from(noticeLog)
		.where(and(eq(noticeLog.teamMemberId, teamMemberId), eq(noticeLog.channel, 'SLACK')));

/**
 * The Slack message about what is due; its row is taken back when it did not reach the member,
 * together with the rows claimed after it (`takeBackFrom`).
 */
async function slackChanges({
	telling,
	claimed
}: {
	telling: Telling;
	claimed: { due: Due; logId: string };
}) {
	const { member, workspace, conferenceTitle } = telling;
	const { due, logId } = claimed;
	const delivered =
		!!workspace &&
		(await deliverSlackMessage({
			recipients: { workspace },
			member,
			text: () =>
				reviewedSlackText({
					changes: due.changes,
					conferenceTitle,
					link: noticeLink({ telling, due })
				})
		}));
	if (delivered) {
		await settle({ logId, status: 'SENT' });
		return;
	}
	await takeBackClaims({
		failedId: logId,
		lock: (tx) => lockNotices({ tx, telling }),
		claimsOf: (tx) => slackClaimsOf({ tx, teamMemberId: member.id }),
		remove: (tx, ids) => tx.delete(noticeLog).where(inArray(noticeLog.id, ids))
	});
}

/**
 * Calls the member's webhook about what is due, and settles the row by the answer: sent, failed,
 * or taken back when the target asked to wait.
 */
async function webhookChanges({
	telling,
	claimed
}: {
	telling: Telling;
	claimed: { due: Due; logId: string };
}) {
	const { webhook, origin, conferenceId, conferenceTitle } = telling;
	const { due, logId } = claimed;
	if (!webhook) return;
	const answer = await fireWebhook({
		webhook,
		payload: reviewedWebhookPayloadOf({
			conferenceId,
			conferenceTitle,
			changes: due.changes,
			origin
		})
	});
	const { outcome, sessionUrl } = await recordWebhookAnswer({
		webhook,
		answer,
		now: new Date(),
		conferenceTitle,
		origin
	});
	if (outcome === 'WAIT') {
		await db.delete(schema.reviewedPaperNotice).where(eq(schema.reviewedPaperNotice.id, logId));
		return;
	}
	await settle({ logId, ...fireLogOf({ outcome, status: answer.status, sessionUrl }) });
	if (outcome !== 'SENT') {
		logger.warn('Calling a webhook about reviewed papers failed', {
			webhookId: webhook.id,
			status: answer.status
		});
	}
}

/** The webhook as it is now, while it may still be called. */
async function webhookNow(telling: Telling) {
	const [current, conference] = await Promise.all([
		telling.webhook ? webhookById(telling.webhook.id) : undefined,
		db.query.conference.findFirst({
			where: { id: telling.conferenceId },
			columns: { mcpEnabled: true }
		})
	]);
	return webhookUsable({
		webhook: current,
		aiAllowed: conference?.mcpEnabled === true,
		now: telling.now
	})
		? current
		: undefined;
}

/** Calls the member's webhook about what is due, while it may still be called. */
async function tellByWebhook(telling: Telling) {
	const webhook = await webhookNow(telling);
	if (!webhook) return;
	const current = { ...telling, webhook };
	const claimed = await claimChanges(current);
	if (claimed) await webhookChanges({ telling: current, claimed });
}

/** Tells one member on one channel what changed, if it is due. */
async function tellChanges(telling: Telling) {
	if (telling.channel === 'WEBHOOK') return tellByWebhook(telling);
	const claimed = await claimChanges(telling);
	if (!claimed) return;
	const send = telling.channel === 'EMAIL' ? mailChanges : slackChanges;
	await send({ telling, claimed });
}

/** Tells the member on each channel they hear on; one failing does not keep the others. */
async function tellMember(
	telling: Omit<Telling, 'channel' | 'webhook'> & {
		webhooks: Map<string, StoredWebhook>;
		aiAllowed: boolean;
	}
) {
	const { member, webhooks, aiAllowed, ...rest } = telling;
	const webhook = member.choice.webhookId ? webhooks.get(member.choice.webhookId) : undefined;
	const channels = reviewedPaperChannels({
		choice: member.choice,
		role: member.role,
		slackAvailable: !!rest.workspace,
		webhook,
		aiAllowed,
		now: rest.now
	});
	for (const channel of channels) {
		try {
			await tellChanges({ ...rest, member, channel, webhook });
		} catch (error) {
			logger.error('Telling changes on reviewed papers failed', {
				error,
				teamMemberId: member.id,
				channel
			});
		}
	}
}

/**
 * Tells the conference's team members (of one paper's reviewers, with `paperId`) what changed on
 * the papers they reviewed and is due. Each member and channel on its own: one failing does not
 * keep the others from being told.
 */
export async function tellReviewedPaperChanges({
	conferenceId,
	paperId,
	origin,
	now = new Date()
}: {
	conferenceId: string;
	paperId?: string;
	origin: string;
	now?: Date;
}) {
	const [{ members, webhooks }, workspace, conference] = await Promise.all([
		loadMembers({ conferenceId, paperId }),
		workspaceOfConference(conferenceId),
		db.query.conference.findFirst({
			where: { id: conferenceId },
			columns: { title: true, mcpEnabled: true }
		})
	]);
	if (!conference || members.length === 0) return;
	const known = await loadChanges({
		paperIds: [...new Set(members.flatMap((member) => [...member.firstReviewAt.keys()]))],
		after: pendingSince({ toldUpTo: null, now }),
		conferenceTitle: conference.title
	});
	for (const member of members) {
		await tellMember({
			member,
			webhooks,
			aiAllowed: conference.mcpEnabled,
			conferenceId,
			conferenceTitle: conference.title,
			origin,
			now,
			known,
			workspace
		});
	}
}

/**
 * For the summary: the papers the member reviewed that changed after `since` (the last summary; a
 * week back at most, never before their `noticesSince`) up to `until`; none when they left reviewed
 * papers out of the summary or their role does not hear of them.
 */
export async function changedReviewedPapersOf({
	member,
	since,
	until
}: {
	member: { id: string; userId: string; conferenceId: string };
	since: Date | null;
	until: Date;
}): Promise<string[]> {
	const [reviewer] = await loadReviewers({
		conferenceId: member.conferenceId,
		teamMemberId: member.id
	});
	if (!reviewer) return [];
	const setting = await db.query.reviewedPaperSetting.findFirst({
		where: { userId: member.userId },
		columns: { email: true, slack: true, digest: true, webhookId: true, noticesSince: true }
	});
	if (!reviewedPaperChoiceOf(setting).digest) return [];
	const after = changesSince({
		toldUpTo: since,
		noticesSince: setting?.noticesSince ?? null,
		now: until
	});
	const known = await loadChanges({
		paperIds: [...reviewer.firstReviewAt.keys()],
		after,
		conferenceTitle: ''
	});
	return changedPaperIds({ changes: known.changes, reviewer, after, until });
}
