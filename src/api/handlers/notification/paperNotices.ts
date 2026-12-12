import { and, eq, inArray, sql } from 'drizzle-orm';
import { emailLogPubsub } from '#api/pubsub';
import { db, schema, type Transaction } from '#api/db/db';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { webhookUsable, type PaperChannel } from '#lib/helpers/agendaItemSubscriptions';
import {
	channelsToTell,
	DESCRIBED_PAPER,
	loadedOnce,
	noticeOf,
	withoutDrafted,
	pendingVersionOf,
	papersDue,
	pendingSince,
	type PendingVersion,
	takeBackFrom,
	toldSoFarOf,
	type TellingStatus,
	webhookPayloadOf
} from './paperNoticeRules';
import { fireLogOf } from '#api/handlers/notificationWebhook/webhookRules';
import { MAIL_USER } from '#api/handlers/email/announcementEmails';
import {
	loadWording,
	renderFixedEmail,
	deliver,
	type ConferenceWording
} from '#api/handlers/email/emailDelivery';
import {
	paperSubmissionValues,
	renderPaperSubmittedEmail,
	submittedPaperUrl,
	type SubmittedPaper
} from '#api/handlers/email/paperSubmittedEmail';
import type { SnapshotUser } from '#api/handlers/email/dueEmails';
import { schedulesOfUsers, workspaceOfConference } from './notificationStore';
import {
	fireWebhook,
	recordWebhookAnswer,
	webhookById,
	webhooksByIds,
	type StoredWebhook
} from '#api/handlers/notificationWebhook/notificationWebhookService';
import { deliverSlackMessage, paperSlackText } from './slackNotifications';
import { slackEscape } from './slackApi';

/**
 * Tells the team of the papers handed in on the agenda items they follow (`agendaItemSubscription`),
 * by mail, on Slack and through a webhook of theirs, each as they chose; a committee's papers
 * otherwise are only in the summary. What was handed in since a member was last told on a channel
 * waits their delay, and after a notification the next waits their pause (`notificationSchedule`);
 * then one notification names everything waiting: one paper as before, several as a list. Only
 * versions the authors handed in (submitted or revised, not the team's edits) of papers still
 * waiting for a review count, from the last week at most. A webhook is called only in conferences
 * that allow AI assistants, and leaves out papers somebody already prepares a review draft for.
 *
 * Runs right after a submission (for members without a delay) and in the `send-emails` job. What
 * is due is written down as told under a lock per member, agenda item and channel, then sent
 * outside it, so two runs tell once. What a member was told is the log: the mails (`emailLog`,
 * `PAPER_SUBMITTED`, keyed by the newest version told; a failed or stuck one is tried again,
 * `toldSoFarOf`), the Slack messages (`slackNotification`, `papers:<agenda item>`, and
 * `papers:<committee>` / `paper:<paper>` from before, keyed the same; taken back when Slack did not
 * reach the member) and the webhook calls (`webhookFire`, the same way as the mails; taken back
 * when the target asked to wait).
 */

const SLACK_KEY_PREFIX = 'papers:';

const HANDED_IN = ['SUBMITTED', 'REVISED'] as const;

/** The members of the conference following agenda items, with everything deciding what they hear. */
async function loadMembers(conferenceId: string) {
	const members = await db.query.teamMember.findMany({
		where: { conferenceId },
		columns: { id: true, userId: true, role: true },
		with: { user: MAIL_USER }
	});
	const subscriptions = await db.query.agendaItemSubscription.findMany({
		where: { teamMemberId: { in: members.map((member) => member.id) } },
		columns: { teamMemberId: true, agendaItemId: true, email: true, slack: true, webhookId: true }
	});
	const [schedules, webhooks] = await Promise.all([
		schedulesOfUsers(members.map((member) => member.userId)),
		webhooksByIds(subscriptions.flatMap((one) => (one.webhookId ? [one.webhookId] : [])))
	]);
	const following = members.flatMap((member) => {
		const schedule = schedules.get(member.userId);
		const theirs = subscriptions.filter((one) => one.teamMemberId === member.id);
		return schedule && theirs.length > 0 ? [{ ...member, subscriptions: theirs, schedule }] : [];
	});
	return { members: following, webhooks };
}

type PaperMember = Awaited<ReturnType<typeof loadMembers>>['members'][number];

type Tx = Transaction;

/**
 * What a member was told of the agenda item's papers on a channel: the newest version told about
 * (`toldUpTo`), and when (`lastToldAt`).
 */
async function toldSoFar({
	tx,
	member,
	conferenceId,
	agendaItemId,
	channel,
	now
}: {
	tx: Tx;
	member: PaperMember;
	conferenceId: string;
	agendaItemId: string;
	channel: PaperChannel;
	now: Date;
}) {
	const rows =
		channel === 'WEBHOOK'
			? sql`select pv.paper_id, extract(epoch from pv.created_at) as version_at,
					extract(epoch from wf.created_at) as told_at, wf.status,
					extract(epoch from wf.updated_at) as updated_at,
					(select count(*)::int from webhook_fire f
						where f.team_member_id = wf.team_member_id and f.agenda_item_id = wf.agenda_item_id
							and f.subject_id = wf.subject_id and f.status = 'FAILED') as failed
				from webhook_fire wf join paper_version pv on pv.id = wf.subject_id
				where wf.team_member_id = ${member.id} and wf.agenda_item_id = ${agendaItemId}`
			: channel === 'EMAIL'
				? sql`select pv.paper_id, extract(epoch from pv.created_at) as version_at,
					extract(epoch from el.created_at) as told_at, el.status,
					extract(epoch from el.updated_at) as updated_at,
					(select count(*)::int from email_log f
						where f.conference_id = el.conference_id and f.kind = 'PAPER_SUBMITTED'
							and f.user_id = el.user_id and f.subject_key = el.subject_key
							and f.status = 'FAILED') as failed
				from email_log el join paper_version pv on pv.id = el.subject_key
				where el.conference_id = ${conferenceId} and el.kind = 'PAPER_SUBMITTED'
					and el.user_id = ${member.userId}`
				: sql`select pv.paper_id, extract(epoch from pv.created_at) as version_at,
					extract(epoch from sn.created_at) as told_at, 'SENT' as status,
					extract(epoch from sn.created_at) as updated_at, 0 as failed
				from slack_notification sn join paper_version pv on pv.id = sn.subject_id
				where sn.team_member_id = ${member.id} and sn.inbox_key like 'paper%'`;
	const told = await tx.execute<{
		version_at: string;
		told_at: string;
		status: TellingStatus;
		updated_at: string;
		failed: number;
	}>(
		sql`select t.* from (${rows}) t
				join paper p on p.id = t.paper_id
			where p.agenda_item_id = ${agendaItemId}`,
		'objects'
	);
	const at = (epoch: string) => new Date(Number(epoch) * 1000);
	return toldSoFarOf({
		tellings: told.map((row) => ({
			versionAt: at(row.version_at),
			toldAt: at(row.told_at),
			status: row.status,
			updatedAt: at(row.updated_at),
			failed: Number(row.failed)
		})),
		now
	});
}

/** The versions handed in since `after` on the agenda item whose paper still waits for a review. */
async function pendingVersions({
	tx,
	agendaItemId,
	after,
	conferenceTitle
}: {
	tx: Tx;
	agendaItemId: string;
	after: Date;
	conferenceTitle: string;
}): Promise<PendingVersion[]> {
	const versions = await tx.query.paperVersion.findMany({
		where: {
			status: { in: [...HANDED_IN] },
			editedByTeam: false,
			createdAt: { gt: after },
			paper: { status: { in: [...HANDED_IN] }, agendaItemId }
		},
		columns: { id: true, version: true, status: true, createdAt: true },
		with: {
			paper: { columns: { id: true, type: true }, with: DESCRIBED_PAPER }
		},
		orderBy: { createdAt: 'asc' }
	});
	return versions.flatMap((version) => pendingVersionOf({ version, conferenceTitle }));
}

/** Where the committee's papers open. */
const committeePapersUrl = ({ origin, conferenceId }: { origin: string; conferenceId: string }) =>
	`${origin}/dashboard/${conferenceId}/paperhub`;

/** One line naming a paper in a list. */
const paperLine = ({
	paper,
	escape
}: {
	paper: SubmittedPaper;
	escape?: (text: string) => string;
}) => m.paperNoticeListLine(paperSubmissionValues({ paper, escape }));

/** The mail about several papers at once. */
function renderPapersEmail({
	recipient,
	papers,
	origin,
	wording
}: {
	recipient: SnapshotUser;
	papers: readonly [SubmittedPaper, ...SubmittedPaper[]];
	origin: string;
	wording: ConferenceWording;
}) {
	const [first] = papers;
	return renderFixedEmail({
		recipient,
		conferenceTitle: first.conferenceTitle,
		wording,
		content: () => ({
			subject: m.paperNoticeManySubject({
				count: papers.length,
				committee: first.committeeAbbreviation
			}),
			heading: m.paperNoticeManyHeading({
				count: papers.length,
				committee: first.committeeAbbreviation
			}),
			paragraphs: [m.paperNoticeManyIntro({ conference: first.conferenceTitle })],
			items: papers.map((paper) => paperLine({ paper })),
			button: {
				label: m.emailAutoPaperSubmittedButton(),
				url: committeePapersUrl({ origin, conferenceId: first.conferenceId })
			}
		})
	});
}

/** The Slack message about several papers at once. */
const papersSlackText = ({
	papers,
	origin
}: {
	papers: readonly [SubmittedPaper, ...SubmittedPaper[]];
	origin: string;
}) => {
	const [first] = papers;
	return [
		m.slackPapersSubmitted({
			count: papers.length,
			committee: slackEscape(first.committeeAbbreviation),
			conference: slackEscape(first.conferenceTitle)
		}),
		...papers.map((paper) => `• ${paperLine({ paper, escape: slackEscape })}`),
		`<${committeePapersUrl({ origin, conferenceId: first.conferenceId })}|${m.slackOpenPaper()}>`
	].join('\n');
};

interface Telling {
	member: PaperMember;
	conferenceId: string;
	agendaItemId: string;
	channel: PaperChannel;
	/** `WEBHOOK`: the member's webhook the agenda item calls. */
	webhook: StoredWebhook | undefined;
	origin: string;
	now: Date;
	conferenceTitle: string;
	wording: () => Promise<ConferenceWording>;
	workspace: Awaited<ReturnType<typeof workspaceOfConference>>;
}

/** What is to be told, as a list of papers (newest version each) and the newest version of all. */
interface DuePapers {
	papers: readonly [SubmittedPaper, ...SubmittedPaper[]];
	newestVersionId: string;
}

/** The papers of `paperIds` somebody prepares a review draft for. */
async function draftedPapers({ tx, paperIds }: { tx: Tx; paperIds: readonly string[] }) {
	if (paperIds.length === 0) return new Set<string>();
	const drafts = await tx.query.paperReviewDraft.findMany({
		where: { paperId: { in: [...paperIds] } },
		columns: { paperId: true }
	});
	return new Set(drafts.map((draft) => draft.paperId));
}

/** What waits for the member on the agenda item on the channel and is due now; undefined if nothing. */
async function duePapers({
	tx,
	telling
}: {
	tx: Tx;
	telling: Telling;
}): Promise<DuePapers | undefined> {
	const { member, conferenceId, agendaItemId, channel, now } = telling;
	const { toldUpTo, lastToldAt, inFlight } = await toldSoFar({
		tx,
		member,
		conferenceId,
		agendaItemId,
		channel,
		now
	});
	// the notification before is still on its way: wait for how it ends
	if (inFlight) return undefined;
	const handedIn = await pendingVersions({
		tx,
		agendaItemId,
		after: pendingSince({ toldUpTo, now }),
		conferenceTitle: telling.conferenceTitle
	});
	// a webhook starts work on papers: none somebody already prepares a review for
	const pending =
		channel === 'WEBHOOK'
			? withoutDrafted({
					pending: handedIn,
					draftedPaperIds: await draftedPapers({
						tx,
						paperIds: handedIn.map((version) => version.paperId)
					})
				})
			: handedIn;
	if (!papersDue({ pending, lastToldAt, schedule: member.schedule, now })) return undefined;
	return noticeOf(pending);
}

/** The lock per member, agenda item and channel that claims and takebacks of papers run under. */
async function lockPapers({ tx, telling }: { tx: Tx; telling: Telling }) {
	const { member, agendaItemId, channel } = telling;
	await tx.execute(
		sql`select pg_advisory_xact_lock(hashtextextended(${`papers:${member.id}:${agendaItemId}:${channel}`}, 0))`
	);
}

/** What a run wrote down as told before sending it: the mail's log row, or the Slack row. */
interface Claimed {
	due: DuePapers;
	logId: string;
}

type ClaimRow = (args: { tx: Tx; telling: Telling; due: DuePapers }) => Promise<{ id: string }[]>;

/** Per channel, the row a claim writes: the webhook's fire, the mail's log row, the Slack row. */
const CLAIM_ROWS: Record<PaperChannel, ClaimRow> = {
	WEBHOOK: async ({ tx, telling: { member, agendaItemId, webhook }, due }) =>
		webhook
			? tx
					.insert(schema.webhookFire)
					.values({
						teamMemberId: member.id,
						webhookId: webhook.id,
						agendaItemId,
						subjectId: due.newestVersionId,
						paperIds: due.papers.map((paper) => paper.paperId),
						status: 'SENDING'
					})
					.returning({ id: schema.webhookFire.id })
			: [],
	EMAIL: async ({ tx, telling: { member, conferenceId }, due }) =>
		tx
			.insert(schema.emailLog)
			.values({
				conferenceId,
				kind: 'PAPER_SUBMITTED',
				userId: member.userId,
				subjectKey: due.newestVersionId,
				trigger: 'MANUAL',
				sentById: null,
				status: 'SENDING',
				attempts: 1,
				email: member.user.email
			})
			.returning({ id: schema.emailLog.id }),
	SLACK: async ({ tx, telling: { member, agendaItemId }, due }) =>
		tx
			.insert(schema.slackNotification)
			.values({
				teamMemberId: member.id,
				inboxKey: `${SLACK_KEY_PREFIX}${agendaItemId}`,
				subjectId: due.newestVersionId
			})
			.returning({ id: schema.slackNotification.id })
};

/**
 * Writes down what is due as told, under the lock: the mail's log row (`SENDING`) or the Slack
 * row. A run after this one sees it and tells nothing twice. Nothing is sent here, so the
 * transaction needs no second connection and holds the lock only briefly.
 */
async function claimPapers(telling: Telling): Promise<Claimed | undefined> {
	return db.transaction(async (tx) => {
		await lockPapers({ tx, telling });
		const due = await duePapers({ tx, telling });
		if (!due) return undefined;
		const [row] = await CLAIM_ROWS[telling.channel]({ tx, telling, due });
		return row ? { due, logId: row.id } : undefined;
	});
}

/** The mail about what is due, one paper as before, several as a list; its log row settled. */
async function mailPapers({ telling, claimed }: { telling: Telling; claimed: Claimed }) {
	const { member, origin } = telling;
	const { due, logId } = claimed;
	emailLogPubsub.created();
	const [first] = due.papers;
	// everything that can fail after the claim happens in `render`, which `deliver` settles as
	// FAILED: the row never stays SENDING, so a later run tries again
	const error = await deliver({
		logIds: [logId],
		to: member.user.email,
		render: async () => {
			const wording = await telling.wording();
			return due.papers.length === 1
				? renderPaperSubmittedEmail({ recipient: member.user, paper: first, origin, wording })
				: renderPapersEmail({ recipient: member.user, papers: due.papers, origin, wording });
		}
	});
	emailLogPubsub.updated(logId);
	if (error) {
		logger.warn('Telling submitted papers by mail failed', { teamMemberId: member.id, error });
	}
}

/**
 * Takes back the Slack claim `failedId` that did not reach the member, and the claims after it
 * (`takeBackFrom`), under the claims' own lock: no new claim slips in between reading and taking back.
 */
export async function takeBackClaims({
	failedId,
	lock,
	claimsOf,
	remove
}: {
	failedId: string;
	lock: (tx: Tx) => Promise<void>;
	claimsOf: (tx: Tx) => Promise<{ id: string; createdAt: Date }[]>;
	remove: (tx: Tx, ids: string[]) => Promise<unknown>;
}) {
	await db.transaction(async (tx) => {
		await lock(tx);
		await remove(tx, takeBackFrom({ failedId, claims: await claimsOf(tx) }));
	});
}

/**
 * The Slack message about what is due; its row is taken back when it did not reach the member,
 * together with the rows claimed after it (`takeBackFrom`).
 */
async function slackPapers({ telling, claimed }: { telling: Telling; claimed: Claimed }) {
	const { member, origin, workspace } = telling;
	const { due, logId } = claimed;
	const [first] = due.papers;
	const delivered =
		!!workspace &&
		(await deliverSlackMessage({
			recipients: { workspace },
			member,
			text: () =>
				due.papers.length === 1
					? paperSlackText({ paper: first, url: submittedPaperUrl({ origin, paper: first }) })
					: papersSlackText({ papers: due.papers, origin })
		}));
	if (!delivered) {
		const log = schema.slackNotification;
		await takeBackClaims({
			failedId: logId,
			lock: (tx) => lockPapers({ tx, telling }),
			claimsOf: (tx) =>
				tx
					.select({ id: log.id, createdAt: log.createdAt })
					.from(log)
					.where(
						and(
							eq(log.teamMemberId, member.id),
							eq(log.inboxKey, `${SLACK_KEY_PREFIX}${telling.agendaItemId}`)
						)
					),
			remove: (tx, ids) => tx.delete(log).where(inArray(log.id, ids))
		});
	}
}

/**
 * Calls the member's webhook about what is due, and settles its log row by the answer: sent,
 * failed (tried again in a later run, `countsAsTold`), or taken back when the target asked to
 * wait, so the papers stay due once the wait is over.
 */
async function webhookPapers({ telling, claimed }: { telling: Telling; claimed: Claimed }) {
	const { webhook, origin } = telling;
	const { due, logId } = claimed;
	if (!webhook) return;
	const answer = await fireWebhook({
		webhook,
		payload: webhookPayloadOf({
			telling,
			papers: due.papers,
			urlOf: (paper) => submittedPaperUrl({ origin, paper })
		})
	});
	const { outcome, sessionUrl } = await recordWebhookAnswer({
		webhook,
		answer,
		// a wait the target asks for starts when it answered, not when the run began
		now: new Date(),
		conferenceTitle: telling.conferenceTitle,
		origin
	});
	const log = schema.webhookFire;
	if (outcome === 'WAIT') {
		// nothing is claimed after it while it is on its way (`inFlight`): taking it back is enough
		await db.delete(log).where(eq(log.id, logId));
		return;
	}
	await db
		.update(log)
		.set({ ...fireLogOf({ outcome, status: answer.status, sessionUrl }), updatedAt: new Date() })
		.where(eq(log.id, logId));
	if (outcome !== 'SENT') {
		logger.warn('Calling a webhook about papers failed', {
			webhookId: webhook.id,
			status: answer.status
		});
	}
}

/** Tells one member on one channel what waits on the agenda item, if it is due. */
async function tellPapers(telling: Telling) {
	if (telling.channel === 'WEBHOOK') return tellWebhook(telling);
	const claimed = await claimPapers(telling);
	if (!claimed) return;
	if (telling.channel === 'EMAIL') await mailPapers({ telling, claimed });
	else await slackPapers({ telling, claimed });
}

/** Whether the conference lets AI assistants work in it right now. */
async function aiAllowedNow(conferenceId: string) {
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: { mcpEnabled: true }
	});
	return conference?.mcpEnabled === true;
}

/**
 * The webhook as it is now, while it may still be called: a call earlier in this run (for another
 * agenda item using it) may have made it wait or switched it off, and AI assistants may have been
 * switched off in the conference since the run began.
 */
async function webhookNow({ webhook, conferenceId, now }: Telling) {
	const [current, aiAllowed] = await Promise.all([
		webhook ? webhookById(webhook.id) : undefined,
		aiAllowedNow(conferenceId)
	]);
	return webhookUsable({ webhook: current, aiAllowed, now }) ? current : undefined;
}

/** Calls the member's webhook about what is due on the agenda item, if it may still be called. */
async function tellWebhook(telling: Telling) {
	const webhook = await webhookNow(telling);
	if (!webhook) return;
	const current = { ...telling, webhook };
	const claimed = await claimPapers(current);
	if (claimed) await webhookPapers({ telling: current, claimed });
}

/**
 * Tells the members of the conference (of one agenda item, with `agendaItemId`) what was handed in
 * on the agenda items they follow and is due (`papersDue`). Each member and channel on its own:
 * one failing does not keep the others from being told.
 */
export async function tellPendingPapers({
	conferenceId,
	agendaItemId,
	origin,
	now = new Date()
}: {
	conferenceId: string;
	agendaItemId?: string;
	origin: string;
	now?: Date;
}) {
	const [{ members, webhooks }, workspace, conference] = await Promise.all([
		loadMembers(conferenceId),
		workspaceOfConference(conferenceId),
		db.query.conference.findFirst({
			where: { id: conferenceId },
			columns: { title: true, mcpEnabled: true }
		})
	]);
	if (!conference) return;
	const loadOnce = loadedOnce(() => loadWording(conferenceId));
	const tellings = members.flatMap((member) =>
		channelsToTell({
			member,
			slackAvailable: !!workspace,
			webhooks,
			aiAllowed: conference.mcpEnabled,
			now,
			agendaItemId
		}).map(({ webhookId, ...one }) => ({
			member,
			...one,
			webhook: webhookId ? webhooks.get(webhookId) : undefined
		}))
	);
	for (const { member, agendaItemId: item, channel, webhook } of tellings) {
		try {
			await tellPapers({
				member,
				conferenceId,
				agendaItemId: item,
				channel,
				webhook,
				origin,
				now,
				conferenceTitle: conference.title,
				wording: loadOnce,
				workspace
			});
		} catch (error) {
			logger.error('Telling submitted papers failed', { error, teamMemberId: member.id, channel });
		}
	}
}
