import { and, eq, inArray, or, type InferSelectModel } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { db } from '#api/db/db';
import * as schema from '#api/db/schema/index';
import { m } from '#lib/paraglide/messages';
import { webhookOriginOf } from '#lib/schemata/notificationWebhook';
import type { PseudonymRole } from './pseudonyms';
import type { ExportSubject } from './subject';

/**
 * Every table of the database, and what a person's data export (GDPR Art. 15) takes from it.
 *
 * Each table is either `exported` - which rows are the person's, and for every column whether it
 * is kept, left out (with the reason) or pseudonymised (another person's id) - or `excluded`, with
 * the reason it holds nothing about them. The types demand an entry for every table and a policy
 * for every column, and `registry.test.ts` checks the same at runtime: a new table or column does
 * not build until somebody decided here whether it is part of the export.
 *
 * Rules (`docs/architecture/data-export.md`):
 * - everything stored about the person: their account, their parts in conferences, what they
 *   wrote, what the system recorded about them, and what the team noted or wrote about them (care
 *   notes, assessments, paper reviews, reports);
 * - other people appear only as pseudonyms (Art. 15(4)): `{ pseudonym }` columns;
 * - in chats only their own messages, with the chat they were written in;
 * - what they did to other people's rows as a team member (reviews of others' papers, attendance
 *   they recorded, searches for people) is the other people's data and stays out; content they
 *   wrote for a conference (announcements, guide edits, snippets) is in.
 * - secrets and storage internals (password hashes, tokens, object keys) stay out.
 */

/** What becomes of a column in the export. */
export type ColumnPolicy = 'keep' | { omit: string } | { pseudonym: PseudonymRole };

export type TableEntry =
	| {
			kind: 'export';
			/** The section heading of the table in the readable report. */
			title: () => string;
			columns: Record<string, ColumnPolicy>;
			/** The person's rows of the table. */
			rows: (subject: ExportSubject) => Promise<Record<string, unknown>[]>;
	  }
	| { kind: 'exclude'; reason: string };

function exported<T extends PgTable>(
	_table: T,
	spec: {
		title: () => string;
		columns: { [K in keyof InferSelectModel<T>]-?: ColumnPolicy };
		rows: (subject: ExportSubject) => Promise<InferSelectModel<T>[]>;
	}
): TableEntry {
	return {
		kind: 'export',
		title: spec.title,
		columns: spec.columns,
		rows: async (subject) =>
			(await spec.rows(subject)).map((row) => Object.fromEntries(Object.entries(row)))
	};
}

function excluded(reason: string): TableEntry {
	return { kind: 'exclude', reason };
}

const ROW = { id: 'keep', createdAt: 'keep', updatedAt: 'keep' } as const;
const KEEP = 'keep' as const;
const PERSON = { pseudonym: 'person' } as const;
const TEAM = { pseudonym: 'team' } as const;
const REVIEWER = { pseudonym: 'reviewer' } as const;

const s = schema;

type Schema = typeof schema;
/** The names of the schema's tables (not its enums and views). */
export type TableName = {
	[K in keyof Schema]: Schema[K] extends PgTable ? K : never;
}[keyof Schema];

const CONFERENCE_CONTENT = 'conference content and configuration, nothing about a person';
const JOIN = 'links two pieces of conference content';

/** The person's document signatures, as a subquery. */
const signatureIdsOf = (subject: { participantIds: string[] }) =>
	db
		.select({ id: s.documentSignature.id })
		.from(s.documentSignature)
		.where(inArray(s.documentSignature.participantId, subject.participantIds));

/** The person's guardian sheets, as a subquery. */
const sheetIdsOf = (subject: { participantIds: string[] }) =>
	db
		.select({ id: s.guardianSheet.id })
		.from(s.guardianSheet)
		.where(inArray(s.guardianSheet.participantId, subject.participantIds));

export const EXPORT_REGISTRY: { [K in TableName]: TableEntry } = {
	// --- Account ---------------------------------------------------------------------------------
	user: exported(s.user, {
		title: m.dataExportTableUser,
		columns: {
			...ROW,
			email: KEEP,
			familyName: KEEP,
			givenName: KEEP,
			locale: KEEP,
			preferredUsername: KEEP,
			birthday: KEEP,
			phone: KEEP,
			street: KEEP,
			apartment: KEEP,
			zip: KEEP,
			city: KEEP,
			region: KEEP,
			country: KEEP,
			pronouns: KEEP,
			foodPreference: KEEP,
			wantsToReceiveGeneralInformation: KEEP,
			wantsJoinTeamInformation: KEEP,
			messageNotificationEmails: KEEP,
			groupMessageNotificationEmails: KEEP,
			postalGuideCompletedAt: KEEP,
			paymentGuideCompletedAt: KEEP,
			gender: KEEP,
			emergencyContacts: KEEP,
			// the care team's notes about them
			globalNotes: KEEP
		},
		rows: (subject) => db.select().from(s.user).where(eq(s.user.id, subject.userId))
	}),
	possibleDuplicate: exported(s.possibleDuplicate, {
		title: m.dataExportTablePossibleDuplicate,
		columns: {
			...ROW,
			userId: PERSON,
			candidateId: PERSON,
			score: KEEP,
			reasons: KEEP,
			status: KEEP,
			inferred: KEEP,
			decidedById: TEAM,
			decidedAt: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.possibleDuplicate)
				.where(
					or(
						eq(s.possibleDuplicate.userId, subject.userId),
						eq(s.possibleDuplicate.candidateId, subject.userId)
					)
				)
	}),
	messagingTermsAcceptance: exported(s.messagingTermsAcceptance, {
		title: m.dataExportTableMessagingTermsAcceptance,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			userId: KEEP,
			version: KEEP,
			revision: KEEP,
			locale: KEEP,
			contentHash: KEEP,
			confirmationIds: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.messagingTermsAcceptance)
				.where(eq(s.messagingTermsAcceptance.userId, subject.userId))
	}),
	calendarFeed: exported(s.calendarFeed, {
		title: m.dataExportTableCalendarFeed,
		columns: {
			id: { omit: 'the secret of their calendar subscription link' },
			createdAt: KEEP,
			userId: KEEP,
			conferenceId: KEEP
		},
		rows: (subject) =>
			db.select().from(s.calendarFeed).where(eq(s.calendarFeed.userId, subject.userId))
	}),
	storedFile: exported(s.storedFile, {
		title: m.dataExportTableStoredFile,
		columns: {
			...ROW,
			key: { omit: 'where the object lies in the bucket, a storage internal' },
			purpose: KEEP,
			mimeType: KEEP,
			size: KEEP,
			fileName: KEEP,
			uploadedById: TEAM
		},
		rows: (subject) =>
			db.select().from(s.storedFile).where(inArray(s.storedFile.id, subject.fileIds))
	}),
	personalDataExport: exported(s.personalDataExport, {
		title: m.dataExportTablePersonalDataExport,
		columns: {
			...ROW,
			subjectUserId: KEEP,
			requestedById: TEAM,
			locale: KEEP,
			status: KEEP,
			error: { omit: 'a technical message for the team' },
			startedAt: KEEP,
			finishedAt: KEEP,
			expiresAt: KEEP,
			downloadedAt: KEEP,
			fileId: { omit: 'the archive itself' }
		},
		rows: (subject) =>
			db
				.select()
				.from(s.personalDataExport)
				.where(eq(s.personalDataExport.subjectUserId, subject.userId))
	}),
	emailLog: exported(s.emailLog, {
		title: m.dataExportTableEmailLog,
		columns: {
			...ROW,
			conferenceId: KEEP,
			kind: KEEP,
			userId: KEEP,
			subjectKey: KEEP,
			trigger: KEEP,
			sentById: TEAM,
			status: KEEP,
			email: KEEP,
			attempts: KEEP,
			error: KEEP,
			sentAt: KEEP
		},
		rows: (subject) => db.select().from(s.emailLog).where(eq(s.emailLog.userId, subject.userId))
	}),
	accountAction: exported(s.accountAction, {
		title: m.dataExportTableAccountAction,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			conferenceId: KEEP,
			userId: KEEP,
			actorId: TEAM,
			kind: KEEP,
			detail: KEEP,
			complete: KEEP,
			reason: KEEP
		},
		rows: (subject) =>
			db.select().from(s.accountAction).where(eq(s.accountAction.userId, subject.userId))
	}),
	mcpAuditEntry: exported(s.mcpAuditEntry, {
		title: m.dataExportTableMcpAuditEntry,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			conferenceId: KEEP,
			userId: KEEP,
			clientId: KEEP,
			tool: KEEP,
			arguments: { omit: 'the tool’s arguments can name other people (ids, a refused name)' },
			outcome: KEEP,
			message: { omit: 'a refusal can quote the arguments, which can name other people' },
			durationMs: KEEP
		},
		rows: (subject) =>
			db.select().from(s.mcpAuditEntry).where(eq(s.mcpAuditEntry.userId, subject.userId))
	}),
	searchHistory: exported(s.searchHistory, {
		title: m.dataExportTableSearchHistory,
		columns: {
			...ROW,
			userId: KEEP,
			conferenceId: KEEP,
			originId: KEEP,
			resultId: { omit: 'whom they found: another person' },
			label: { omit: 'the name of whom they found: another person' }
		},
		rows: (subject) =>
			db.select().from(s.searchHistory).where(eq(s.searchHistory.userId, subject.userId))
	}),
	tableView: exported(s.tableView, {
		title: m.dataExportTableTableView,
		columns: {
			...ROW,
			tableKey: KEEP,
			name: KEEP,
			state: KEEP,
			shared: KEEP,
			conferenceId: KEEP,
			ownerUserId: KEEP,
			isDefault: KEEP,
			createdById: TEAM
		},
		rows: (subject) =>
			db
				.select()
				.from(s.tableView)
				.where(
					or(
						eq(s.tableView.ownerUserId, subject.userId),
						eq(s.tableView.createdById, subject.userId)
					)
				)
	}),
	tableViewDefault: exported(s.tableViewDefault, {
		title: m.dataExportTableTableViewDefault,
		columns: { ...ROW, userId: KEEP, tableKey: KEEP, conferenceId: KEEP, viewId: KEEP },
		rows: (subject) =>
			db.select().from(s.tableViewDefault).where(eq(s.tableViewDefault.userId, subject.userId))
	}),
	reviewerSnippet: exported(s.reviewerSnippet, {
		title: m.dataExportTableReviewerSnippet,
		columns: { ...ROW, name: KEEP, content: KEEP, userId: KEEP },
		rows: (subject) =>
			db.select().from(s.reviewerSnippet).where(eq(s.reviewerSnippet.userId, subject.userId))
	}),
	scannerAccess: exported(s.scannerAccess, {
		title: m.dataExportTableScannerAccess,
		columns: {
			...ROW,
			userId: KEEP,
			name: KEEP,
			username: KEEP,
			passwordHash: { omit: 'a secret' },
			expiresAt: KEEP,
			lastUsedAt: KEEP
		},
		rows: (subject) =>
			db.select().from(s.scannerAccess).where(eq(s.scannerAccess.userId, subject.userId))
	}),
	scanDelivery: exported(s.scanDelivery, {
		title: m.dataExportTableScanDelivery,
		columns: {
			...ROW,
			userId: KEEP,
			accessName: KEEP,
			fileName: KEEP,
			key: { omit: 'where the object lies in the bucket, a storage internal' },
			size: KEEP
		},
		rows: (subject) =>
			db.select().from(s.scanDelivery).where(eq(s.scanDelivery.userId, subject.userId))
	}),
	scanTask: excluded(
		'the processing steps of files their scanner delivered; the pages are other people’s documents'
	),

	// --- Team ------------------------------------------------------------------------------------
	teamMember: exported(s.teamMember, {
		title: m.dataExportTableTeamMember,
		columns: { ...ROW, conferenceId: KEEP, userId: KEEP, role: KEEP },
		rows: (subject) => db.select().from(s.teamMember).where(eq(s.teamMember.userId, subject.userId))
	}),
	teamMemberInvitation: exported(s.teamMemberInvitation, {
		title: m.dataExportTableTeamMemberInvitation,
		columns: {
			...ROW,
			email: KEEP,
			role: KEEP,
			token: { omit: 'a secret' },
			expiresAt: KEEP,
			usedAt: KEEP,
			revokedAt: KEEP,
			conferenceId: KEEP,
			invitedById: TEAM,
			acceptedById: KEEP
		},
		// invitations of them, not those they sent to others
		rows: (subject) =>
			db
				.select()
				.from(s.teamMemberInvitation)
				.where(
					or(
						eq(s.teamMemberInvitation.acceptedById, subject.userId),
						eq(s.teamMemberInvitation.email, subject.email)
					)
				)
	}),
	teamFunction: exported(s.teamFunction, {
		title: m.dataExportTableTeamFunction,
		columns: { ...ROW, teamMemberId: KEEP, committeeId: KEEP, roleId: KEEP, kind: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.teamFunction)
				.where(inArray(s.teamFunction.teamMemberId, subject.teamMemberIds))
	}),
	notificationPreference: exported(s.notificationPreference, {
		title: m.dataExportTableNotificationPreference,
		columns: {
			...ROW,
			teamMemberId: KEEP,
			topic: KEEP,
			teamFunctionId: KEEP,
			channel: KEEP,
			enabled: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.notificationPreference)
				.where(inArray(s.notificationPreference.teamMemberId, subject.teamMemberIds))
	}),
	notificationSchedule: exported(s.notificationSchedule, {
		title: m.dataExportTableNotificationSchedule,
		columns: {
			userId: KEEP,
			createdAt: KEEP,
			updatedAt: KEEP,
			delayMinutes: KEEP,
			cooldownMinutes: KEEP,
			digestIntervalDays: KEEP,
			digestHour: KEEP,
			digestEmail: KEEP,
			digestSlack: KEEP,
			lastDigestAt: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.notificationSchedule)
				.where(eq(s.notificationSchedule.userId, subject.userId))
	}),
	slackNotification: exported(s.slackNotification, {
		title: m.dataExportTableSlackNotification,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			teamMemberId: KEEP,
			inboxKey: KEEP,
			subjectId: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.slackNotification)
				.where(inArray(s.slackNotification.teamMemberId, subject.teamMemberIds))
	}),
	notificationWebhook: exported(s.notificationWebhook, {
		title: m.dataExportTableNotificationWebhook,
		columns: {
			...ROW,
			userId: KEEP,
			name: KEEP,
			kind: KEEP,
			// only the origin: a path or query may carry a secret of the target
			url: KEEP,
			tokenCiphertext: { omit: 'the secret calling the webhook, encrypted' },
			disabledAt: KEEP,
			disabledReason: { omit: "the target's answer, which may repeat the secret" },
			retryAfter: KEEP,
			lastFiredAt: KEEP,
			lastStatus: KEEP
		},
		rows: async (subject) =>
			(
				await db
					.select()
					.from(s.notificationWebhook)
					.where(eq(s.notificationWebhook.userId, subject.userId))
			).map((row) => ({ ...row, url: webhookOriginOf(row.url) }))
	}),
	agendaItemSubscription: exported(s.agendaItemSubscription, {
		title: m.dataExportTableAgendaItemSubscription,
		columns: {
			...ROW,
			teamMemberId: KEEP,
			agendaItemId: KEEP,
			email: KEEP,
			slack: KEEP,
			digest: KEEP,
			webhookId: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.agendaItemSubscription)
				.where(inArray(s.agendaItemSubscription.teamMemberId, subject.teamMemberIds))
	}),
	webhookFire: exported(s.webhookFire, {
		title: m.dataExportTableWebhookFire,
		columns: {
			...ROW,
			teamMemberId: KEEP,
			webhookId: KEEP,
			agendaItemId: KEEP,
			subjectId: KEEP,
			paperIds: KEEP,
			status: KEEP,
			httpStatus: KEEP,
			sessionUrl: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.webhookFire)
				.where(inArray(s.webhookFire.teamMemberId, subject.teamMemberIds))
	}),
	slackUserLookup: exported(s.slackUserLookup, {
		title: m.dataExportTableSlackUserLookup,
		columns: {
			...ROW,
			slackWorkspaceId: KEEP,
			userId: KEEP,
			lookedUpEmail: KEEP,
			slackUserId: KEEP,
			checkedAt: KEEP
		},
		rows: (subject) =>
			db.select().from(s.slackUserLookup).where(eq(s.slackUserLookup.userId, subject.userId))
	}),
	announcement: exported(s.announcement, {
		title: m.dataExportTableAnnouncement,
		columns: {
			...ROW,
			conferenceId: KEEP,
			title: KEEP,
			body: KEEP,
			importance: KEEP,
			pinned: KEEP,
			signature: KEEP,
			status: KEEP,
			publishAt: KEEP,
			visibleUntil: KEEP,
			editedAt: KEEP,
			notifyByMail: KEEP,
			mailIncludesText: KEEP,
			mailSince: KEEP,
			mailRevision: KEEP,
			releaseAnnounced: KEEP,
			authorId: TEAM,
			publishedById: TEAM
		},
		// the ones they wrote or published
		rows: (subject) =>
			db
				.select()
				.from(s.announcement)
				.where(
					or(
						eq(s.announcement.authorId, subject.userId),
						eq(s.announcement.publishedById, subject.userId)
					)
				)
	}),
	announcementRead: exported(s.announcementRead, {
		title: m.dataExportTableAnnouncementRead,
		columns: { id: KEEP, createdAt: KEEP, announcementId: KEEP, userId: KEEP },
		rows: (subject) =>
			db.select().from(s.announcementRead).where(eq(s.announcementRead.userId, subject.userId))
	}),
	guidePage: exported(s.guidePage, {
		title: m.dataExportTableGuidePage,
		columns: {
			...ROW,
			kind: KEEP,
			seriesId: KEEP,
			year: KEEP,
			conferenceId: KEEP,
			committeeId: KEEP,
			agendaItemId: KEEP,
			title: KEEP,
			content: { omit: 'conference content; that they edited it is what is about them' },
			draftUpdatedAt: KEEP,
			draftUpdatedById: KEEP,
			publishedVersionId: KEEP,
			publishedSeriesId: KEEP,
			publishedYear: KEEP,
			publishedConferenceId: KEEP
		},
		rows: (subject) =>
			db.select().from(s.guidePage).where(eq(s.guidePage.draftUpdatedById, subject.userId))
	}),
	guidePageVersion: exported(s.guidePageVersion, {
		title: m.dataExportTableGuidePageVersion,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			pageId: KEEP,
			number: KEEP,
			title: KEEP,
			content: { omit: 'conference content; that they published it is what is about them' },
			seriesId: KEEP,
			year: KEEP,
			conferenceId: KEEP,
			publishedById: KEEP,
			pdfFileId: { omit: 'conference content' }
		},
		rows: (subject) =>
			db
				.select()
				.from(s.guidePageVersion)
				.where(eq(s.guidePageVersion.publishedById, subject.userId))
	}),
	guideOutline: exported(s.guideOutline, {
		title: m.dataExportTableGuideOutline,
		columns: {
			...ROW,
			conferenceId: KEEP,
			draft: { omit: 'conference content; that they edited it is what is about them' },
			draftUpdatedAt: KEEP,
			// either may be someone else: the row is theirs when they did one of the two
			draftUpdatedById: TEAM,
			published: { omit: 'conference content; that they published it is what is about them' },
			publishedAt: KEEP,
			publishedById: TEAM
		},
		rows: (subject) =>
			db
				.select()
				.from(s.guideOutline)
				.where(
					or(
						eq(s.guideOutline.draftUpdatedById, subject.userId),
						eq(s.guideOutline.publishedById, subject.userId)
					)
				)
	}),
	guideOutlineVersion: exported(s.guideOutlineVersion, {
		title: m.dataExportTableGuideOutlineVersion,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			outlineId: KEEP,
			number: KEEP,
			outline: { omit: 'conference content; that they published it is what is about them' },
			publishedById: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.guideOutlineVersion)
				.where(eq(s.guideOutlineVersion.publishedById, subject.userId))
	}),
	attendanceSession: exported(s.attendanceSession, {
		title: m.dataExportTableAttendanceSession,
		columns: {
			...ROW,
			conferenceId: KEEP,
			occasion: KEEP,
			startedAt: KEEP,
			endedAt: KEEP,
			createdById: KEEP,
			mode: KEEP,
			showOnCertificate: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.attendanceSession)
				.where(eq(s.attendanceSession.createdById, subject.userId))
	}),

	// --- Taking part -----------------------------------------------------------------------------
	conferenceParticipant: exported(s.conferenceParticipant, {
		title: m.dataExportTableConferenceParticipant,
		columns: {
			...ROW,
			userId: KEEP,
			conferenceId: KEEP,
			paymentStatus: KEEP,
			didAttend: KEEP,
			assignedDocumentNumber: KEEP,
			accessCardId: KEEP,
			nsaCardNumber: KEEP,
			messagingSuspended: KEEP,
			postalInfoRead: KEEP,
			postalConfirmedDetails: KEEP,
			postalConfirmedOfAge: KEEP,
			postalSentAt: KEEP,
			postalSentById: PERSON,
			postalArrivedAt: KEEP,
			paymentInfoRead: KEEP,
			schoolId: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.conferenceParticipant)
				.where(eq(s.conferenceParticipant.userId, subject.userId))
	}),
	conferenceSupervisor: exported(s.conferenceSupervisor, {
		title: m.dataExportTableConferenceSupervisor,
		columns: {
			...ROW,
			conferenceParticipantId: KEEP,
			plansOwnAttendenceAtConference: KEEP,
			connectionCode: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.conferenceSupervisor)
				.where(inArray(s.conferenceSupervisor.id, subject.supervisorIds))
	}),
	supervision: exported(s.supervision, {
		title: m.dataExportTableSupervision,
		// `a` the supervisor, `b` the supervised person: whichever is not them is a pseudonym
		columns: { id: KEEP, a: PERSON, b: PERSON },
		rows: (subject) =>
			db
				.select()
				.from(s.supervision)
				.where(
					or(
						inArray(s.supervision.a, subject.supervisorIds),
						inArray(s.supervision.b, subject.participantIds)
					)
				)
	}),
	delegation: exported(s.delegation, {
		title: m.dataExportTableDelegation,
		columns: {
			...ROW,
			conferenceId: KEEP,
			entryCode: KEEP,
			applied: KEEP,
			// the application they wrote together with the other members
			motivation: KEEP,
			experience: KEEP,
			assignedRoleId: KEEP,
			memberCount: KEEP
		},
		rows: (subject) =>
			db.select().from(s.delegation).where(inArray(s.delegation.id, subject.delegationIds))
	}),
	delegationMember: exported(s.delegationMember, {
		title: m.dataExportTableDelegationMember,
		columns: {
			...ROW,
			delegationId: KEEP,
			conferenceParticipantId: KEEP,
			isHeadDelegate: KEEP,
			assignedCommitteeId: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.delegationMember)
				.where(inArray(s.delegationMember.id, subject.delegationMemberIds))
	}),
	singleParticipant: exported(s.singleParticipant, {
		title: m.dataExportTableSingleParticipant,
		columns: {
			...ROW,
			conferenceParticipantId: KEEP,
			applied: KEEP,
			motivation: KEEP,
			experience: KEEP,
			assignedRoleId: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.singleParticipant)
				.where(inArray(s.singleParticipant.id, subject.singleParticipantIds))
	}),
	singleParticipantRoleWish: exported(s.singleParticipantRoleWish, {
		title: m.dataExportTableSingleParticipantRoleWish,
		columns: { id: KEEP, a: KEEP, b: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.singleParticipantRoleWish)
				.where(inArray(s.singleParticipantRoleWish.b, subject.singleParticipantIds))
	}),
	roleApplication: exported(s.roleApplication, {
		title: m.dataExportTableRoleApplication,
		columns: { ...ROW, roleId: KEEP, rank: KEEP, delegationId: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.roleApplication)
				.where(inArray(s.roleApplication.delegationId, subject.delegationIds))
	}),
	waitingListEntry: exported(s.waitingListEntry, {
		title: m.dataExportTableWaitingListEntry,
		columns: {
			...ROW,
			conferenceId: KEEP,
			userId: KEEP,
			schoolId: KEEP,
			experience: KEEP,
			motivation: KEEP,
			requests: KEEP,
			assignedAt: KEEP,
			hidden: KEEP
		},
		rows: (subject) =>
			db.select().from(s.waitingListEntry).where(eq(s.waitingListEntry.userId, subject.userId))
	}),
	assignmentReview: exported(s.assignmentReview, {
		title: m.dataExportTableAssignmentReview,
		// the team's assessment of their application
		columns: {
			...ROW,
			conferenceId: KEEP,
			delegationId: KEEP,
			singleParticipantId: KEEP,
			evaluation: KEEP,
			flagged: KEEP,
			disqualified: KEEP,
			required: KEEP,
			prioritizedRoleId: KEEP,
			note: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.assignmentReview)
				.where(
					or(
						inArray(s.assignmentReview.delegationId, subject.delegationIds),
						inArray(s.assignmentReview.singleParticipantId, subject.singleParticipantIds)
					)
				)
	}),
	assignmentSingleRole: exported(s.assignmentSingleRole, {
		title: m.dataExportTableAssignmentSingleRole,
		columns: { ...ROW, singleParticipantId: KEEP, roleId: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.assignmentSingleRole)
				.where(inArray(s.assignmentSingleRole.singleParticipantId, subject.singleParticipantIds))
	}),
	assignmentUnit: exported(s.assignmentUnit, {
		title: m.dataExportTableAssignmentUnit,
		columns: {
			...ROW,
			conferenceId: KEEP,
			sourceDelegationId: KEEP,
			sourceSingleParticipantId: KEEP,
			roleId: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.assignmentUnit)
				.where(
					or(
						inArray(s.assignmentUnit.sourceDelegationId, subject.delegationIds),
						inArray(s.assignmentUnit.sourceSingleParticipantId, subject.singleParticipantIds)
					)
				)
	}),
	assignmentUnitMember: exported(s.assignmentUnitMember, {
		title: m.dataExportTableAssignmentUnitMember,
		columns: { ...ROW, unitId: KEEP, delegationMemberId: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.assignmentUnitMember)
				.where(inArray(s.assignmentUnitMember.delegationMemberId, subject.delegationMemberIds))
	}),
	surveyAnswer: exported(s.surveyAnswer, {
		title: m.dataExportTableSurveyAnswer,
		columns: { ...ROW, questionId: KEEP, conferenceParticipantId: KEEP, optionId: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.surveyAnswer)
				.where(inArray(s.surveyAnswer.conferenceParticipantId, subject.participantIds))
	}),
	attendanceEntry: exported(s.attendanceEntry, {
		title: m.dataExportTableAttendanceEntry,
		columns: {
			...ROW,
			timestamp: KEEP,
			conferenceParticipantId: KEEP,
			recordedById: TEAM,
			sessionId: KEEP,
			checkPassed: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.attendanceEntry)
				.where(inArray(s.attendanceEntry.conferenceParticipantId, subject.participantIds))
	}),

	// --- Payments and postal documents -----------------------------------------------------------
	paymentTransaction: exported(s.paymentTransaction, {
		title: m.dataExportTablePaymentTransaction,
		columns: {
			id: KEEP,
			amount: KEEP,
			createdAt: KEEP,
			updatedAt: KEEP,
			recievedAt: KEEP,
			transferReportedAt: KEEP,
			discardedAt: KEEP,
			payerParticipantId: PERSON
		},
		rows: (subject) =>
			db
				.select()
				.from(s.paymentTransaction)
				.where(inArray(s.paymentTransaction.id, subject.paymentTransactionIds))
	}),
	userReferenceInPaymentTransaction: exported(s.userReferenceInPaymentTransaction, {
		title: m.dataExportTableUserReferenceInPaymentTransaction,
		columns: { ...ROW, paymentTransactionId: KEEP, conferenceParticipantId: PERSON },
		rows: (subject) =>
			db
				.select()
				.from(s.userReferenceInPaymentTransaction)
				.where(
					inArray(
						s.userReferenceInPaymentTransaction.paymentTransactionId,
						subject.paymentTransactionIds
					)
				)
	}),
	bankTransfer: exported(s.bankTransfer, {
		title: m.dataExportTableBankTransfer,
		columns: {
			...ROW,
			externalId: KEEP,
			paymentTransactionId: KEEP,
			amount: KEEP,
			bookedAt: KEEP,
			// who sent the money for them, as the bank names them
			counterparty: KEEP,
			purpose: KEEP,
			result: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.bankTransfer)
				.where(inArray(s.bankTransfer.paymentTransactionId, subject.paymentTransactionIds))
	}),
	postalScan: exported(s.postalScan, {
		title: m.dataExportTablePostalScan,
		columns: {
			...ROW,
			conferenceParticipantId: KEEP,
			// the file itself is in the archive's `files/`
			fileId: KEEP,
			source: KEEP,
			pageKey: KEEP,
			fields: KEEP,
			readings: KEEP,
			uploadedById: TEAM
		},
		rows: (subject) =>
			db
				.select()
				.from(s.postalScan)
				.where(inArray(s.postalScan.conferenceParticipantId, subject.participantIds))
	}),
	agreementDetail: exported(s.agreementDetail, {
		title: m.dataExportTableAgreementDetail,
		columns: { ...ROW, conferenceParticipantId: KEEP, field: KEEP, state: KEEP, source: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.agreementDetail)
				.where(inArray(s.agreementDetail.conferenceParticipantId, subject.participantIds))
	}),
	// the paper flow's statuses, kept until the documents' conversion took them over
	legacyPostalStatus: exported(s.legacyPostalStatus, {
		title: m.dataExportTableLegacyPostalStatus,
		columns: {
			conferenceParticipantId: KEEP,
			termsAndConditions: KEEP,
			guardianConsent: KEEP,
			mediaConsent: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.legacyPostalStatus)
				.where(inArray(s.legacyPostalStatus.conferenceParticipantId, subject.participantIds))
	}),

	// --- Application documents ---------------------------------------------------------------------
	documentTemplate: exported(s.documentTemplate, {
		title: m.dataExportTableDocumentTemplate,
		columns: {
			...ROW,
			title: KEEP,
			kind: KEEP,
			sortOrder: KEEP,
			guardiansSign: KEEP,
			content: { omit: 'template content; that they edited it is what is about them' },
			updatedById: KEEP
		},
		rows: (subject) =>
			db.select().from(s.documentTemplate).where(eq(s.documentTemplate.updatedById, subject.userId))
	}),
	conferenceDocument: exported(s.conferenceDocument, {
		title: m.dataExportTableConferenceDocument,
		columns: {
			...ROW,
			conferenceId: KEEP,
			templateId: KEEP,
			title: KEEP,
			kind: KEEP,
			audience: KEEP,
			conditionFacts: KEEP,
			needsGuardianSignature: KEEP,
			guardiansSign: KEEP,
			guardianText: { omit: 'conference content; that they edited it is what is about them' },
			sortOrder: KEEP,
			step: KEEP,
			draftContent: { omit: 'conference content; that they edited it is what is about them' },
			draftUpdatedAt: KEEP,
			draftUpdatedById: KEEP,
			currentVersionId: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.conferenceDocument)
				.where(eq(s.conferenceDocument.draftUpdatedById, subject.userId))
	}),
	conferenceDocumentVersion: exported(s.conferenceDocumentVersion, {
		title: m.dataExportTableConferenceDocumentVersion,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			documentId: KEEP,
			number: KEEP,
			title: KEEP,
			content: { omit: 'conference content; that they published it is what is about them' },
			hash: KEEP,
			requiresResign: KEEP,
			needsGuardianSignature: KEEP,
			referencedVersionIds: KEEP,
			publishedById: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.conferenceDocumentVersion)
				.where(eq(s.conferenceDocumentVersion.publishedById, subject.userId))
	}),
	documentProgress: exported(s.documentProgress, {
		title: m.dataExportTableDocumentProgress,
		columns: {
			...ROW,
			participantId: KEEP,
			documentId: KEEP,
			versionId: KEEP,
			answers: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.documentProgress)
				.where(inArray(s.documentProgress.participantId, subject.participantIds))
	}),
	documentSignature: exported(s.documentSignature, {
		title: m.dataExportTableDocumentSignature,
		columns: {
			...ROW,
			participantId: KEEP,
			documentId: KEEP,
			versionId: KEEP,
			via: KEEP,
			answers: KEEP,
			signerName: KEEP,
			// the drawn signature and the PDF are in the archive's `files/`
			signatureFileId: KEEP,
			signedAt: KEEP,
			ip: KEEP,
			userAgent: KEEP,
			detailsSnapshot: KEEP,
			pdfFileId: KEEP,
			recordedById: TEAM,
			invalidatedAt: KEEP,
			invalidatedReason: KEEP,
			invalidatedById: TEAM
		},
		rows: (subject) =>
			db
				.select()
				.from(s.documentSignature)
				.where(inArray(s.documentSignature.participantId, subject.participantIds))
	}),
	documentSignatureScan: exported(s.documentSignatureScan, {
		title: m.dataExportTableDocumentSignatureScan,
		columns: { id: KEEP, createdAt: KEEP, signatureId: KEEP, scanId: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.documentSignatureScan)
				.where(inArray(s.documentSignatureScan.signatureId, signatureIdsOf(subject)))
	}),
	documentSignatureChange: exported(s.documentSignatureChange, {
		title: m.dataExportTableDocumentSignatureChange,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			signatureId: KEEP,
			fieldId: KEEP,
			before: KEEP,
			after: KEEP,
			reason: KEEP,
			changedById: TEAM
		},
		rows: (subject) =>
			db
				.select()
				.from(s.documentSignatureChange)
				.where(inArray(s.documentSignatureChange.signatureId, signatureIdsOf(subject)))
	}),
	guardianSheet: exported(s.guardianSheet, {
		title: m.dataExportTableGuardianSheet,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			participantId: KEEP,
			guardianNames: KEEP,
			supersededAt: KEEP,
			downloadedAt: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.guardianSheet)
				.where(inArray(s.guardianSheet.participantId, subject.participantIds))
	}),
	guardianSheetSignature: exported(s.guardianSheetSignature, {
		title: m.dataExportTableGuardianSheetSignature,
		columns: { id: KEEP, createdAt: KEEP, sheetId: KEEP, signatureId: KEEP },
		rows: (subject) =>
			db
				.select()
				.from(s.guardianSheetSignature)
				.where(inArray(s.guardianSheetSignature.sheetId, sheetIdsOf(subject)))
	}),
	guardianSheetReading: exported(s.guardianSheetReading, {
		title: m.dataExportTableGuardianSheetReading,
		columns: {
			...ROW,
			sheetId: KEEP,
			documentId: KEEP,
			guardianIndex: KEEP,
			signed: KEEP,
			placeDate: KEEP,
			source: KEEP,
			scanId: KEEP,
			readById: TEAM
		},
		rows: (subject) =>
			db
				.select()
				.from(s.guardianSheetReading)
				.where(inArray(s.guardianSheetReading.sheetId, sheetIdsOf(subject)))
	}),
	participantDocumentReview: exported(s.participantDocumentReview, {
		title: m.dataExportTableParticipantDocumentReview,
		columns: {
			...ROW,
			participantId: KEEP,
			documentId: KEEP,
			review: KEEP,
			reviewedById: TEAM
		},
		rows: (subject) =>
			db
				.select()
				.from(s.participantDocumentReview)
				.where(inArray(s.participantDocumentReview.participantId, subject.participantIds))
	}),

	// --- Papers ----------------------------------------------------------------------------------
	paper: exported(s.paper, {
		title: m.dataExportTablePaper,
		columns: {
			...ROW,
			authorParticipantId: KEEP,
			delegationId: KEEP,
			status: KEEP,
			agendaItemId: KEEP,
			type: KEEP,
			firstSubmittedAt: KEEP
		},
		rows: (subject) => db.select().from(s.paper).where(inArray(s.paper.id, subject.paperIds))
	}),
	paperVersion: exported(s.paperVersion, {
		title: m.dataExportTablePaperVersion,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			version: KEEP,
			content: KEEP,
			paperId: KEEP,
			status: KEEP,
			editedByTeam: KEEP,
			editedByUserId: PERSON
		},
		rows: (subject) =>
			db.select().from(s.paperVersion).where(inArray(s.paperVersion.id, subject.paperVersionIds))
	}),
	paperReview: exported(s.paperReview, {
		title: m.dataExportTablePaperReview,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			comments: KEEP,
			reviewerId: REVIEWER,
			paperVersionId: KEEP,
			statusAfter: KEEP,
			statusBefore: KEEP,
			anonymousAs: KEEP,
			// the name the review was shown to them under
			anonymousName: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.paperReview)
				.where(inArray(s.paperReview.paperVersionId, subject.paperVersionIds))
	}),
	paperReviewDraft: exported(s.paperReviewDraft, {
		title: m.dataExportTablePaperReviewDraft,
		columns: {
			...ROW,
			paperId: KEEP,
			reviewerId: REVIEWER,
			paperVersionId: KEEP,
			comments: KEEP,
			statusAfter: KEEP,
			origin: KEEP,
			lastEditedVia: KEEP
		},
		rows: (subject) =>
			db
				.select()
				.from(s.paperReviewDraft)
				.where(inArray(s.paperReviewDraft.paperId, subject.paperIds))
	}),

	// --- Messages --------------------------------------------------------------------------------
	chat: exported(s.chat, {
		title: m.dataExportTableChat,
		columns: {
			...ROW,
			conferenceId: KEEP,
			kind: KEEP,
			participantId: PERSON,
			otherParticipantId: PERSON,
			delegationId: KEEP,
			inbox: KEEP,
			committeeId: KEEP,
			roleId: KEEP,
			trustedUserId: TEAM,
			lastMessageAt: KEEP,
			lastParticipantMessageAt: KEEP,
			teamReadAt: KEEP,
			teamArchivedAt: KEEP,
			underReview: KEEP
		},
		rows: (subject) => db.select().from(s.chat).where(inArray(s.chat.id, subject.chatIds))
	}),
	chatMessage: exported(s.chatMessage, {
		title: m.dataExportTableChatMessage,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			chatId: KEEP,
			authorParticipantId: KEEP,
			teamAuthorUserId: KEEP,
			fromTeam: KEEP,
			body: KEEP,
			paperId: KEEP,
			hiddenAt: KEEP,
			hiddenById: TEAM,
			hiddenReason: KEEP,
			hiddenReportId: KEEP
		},
		// only their own messages
		rows: (subject) =>
			db
				.select()
				.from(s.chatMessage)
				.where(
					or(
						inArray(s.chatMessage.authorParticipantId, subject.participantIds),
						and(
							eq(s.chatMessage.fromTeam, true),
							eq(s.chatMessage.teamAuthorUserId, subject.userId)
						)
					)
				)
	}),
	chatRead: exported(s.chatRead, {
		title: m.dataExportTableChatRead,
		columns: { ...ROW, chatId: KEEP, userId: KEEP, readAt: KEEP },
		rows: (subject) => db.select().from(s.chatRead).where(eq(s.chatRead.userId, subject.userId))
	}),
	chatMute: exported(s.chatMute, {
		title: m.dataExportTableChatMute,
		columns: { id: KEEP, createdAt: KEEP, chatId: KEEP, userId: KEEP },
		rows: (subject) => db.select().from(s.chatMute).where(eq(s.chatMute.userId, subject.userId))
	}),
	chatBlock: exported(s.chatBlock, {
		title: m.dataExportTableChatBlock,
		columns: {
			id: KEEP,
			createdAt: KEEP,
			blockerParticipantId: PERSON,
			blockedParticipantId: PERSON
		},
		rows: (subject) =>
			db
				.select()
				.from(s.chatBlock)
				.where(
					or(
						inArray(s.chatBlock.blockerParticipantId, subject.participantIds),
						inArray(s.chatBlock.blockedParticipantId, subject.participantIds)
					)
				)
	}),
	chatReport: exported(s.chatReport, {
		title: m.dataExportTableChatReport,
		columns: {
			...ROW,
			conferenceId: KEEP,
			chatId: KEEP,
			reporterUserId: PERSON,
			reason: KEEP,
			status: KEEP,
			resolvedById: TEAM,
			resolvedAt: KEEP,
			resolutionNote: KEEP
		},
		// reports they made, and reports of chats they are a party of; not those of chats they only
		// answered in for the team
		rows: (subject) =>
			db
				.select()
				.from(s.chatReport)
				.where(
					or(
						eq(s.chatReport.reporterUserId, subject.userId),
						inArray(s.chatReport.chatId, subject.partyChatIds)
					)
				)
	}),

	// --- Nothing about a person ------------------------------------------------------------------
	conference: excluded(CONFERENCE_CONTENT),
	conferenceSeries: excluded(CONFERENCE_CONTENT),
	conferenceRole: excluded(CONFERENCE_CONTENT),
	nation: excluded('reference data: the world’s nations'),
	committee: excluded(CONFERENCE_CONTENT),
	committeeAgendaItem: excluded(CONFERENCE_CONTENT),
	committeeToRole: excluded(JOIN),
	school: excluded(
		'schools; a participant’s school is named by `conferenceParticipant.schoolId` and `waitingListEntry.schoolId`'
	),
	schoolSuggestion: excluded('the team’s suggestions to merge schools'),
	schoolSuggestionVariant: excluded('the team’s suggestions to merge schools'),
	place: excluded(CONFERENCE_CONTENT),
	calendarDay: excluded(CONFERENCE_CONTENT),
	calendarTrack: excluded(CONFERENCE_CONTENT),
	calendarEntry: excluded(CONFERENCE_CONTENT),
	calendarDayToCalendarTrack: excluded(JOIN),
	calendarTrackToCommittee: excluded(JOIN),
	calendarTrackToConferenceRole: excluded(JOIN),
	calendarEntryToCalendarTrack: excluded(JOIN),
	calendarEntryToSurveyOption: excluded(JOIN),
	surveyQuestion: excluded(CONFERENCE_CONTENT),
	surveyOption: excluded(CONFERENCE_CONTENT),
	attendanceSessionToSurveyOption: excluded(JOIN),
	assignmentWeights: excluded(CONFERENCE_CONTENT),
	announcementAudience: excluded(CONFERENCE_CONTENT),
	announcementAttachment: excluded(CONFERENCE_CONTENT),
	guidePageFile: excluded(CONFERENCE_CONTENT),
	resolution: excluded(CONFERENCE_CONTENT),
	conferenceEmailSetting: excluded(CONFERENCE_CONTENT),
	conferenceEmailText: excluded(CONFERENCE_CONTENT),
	conferenceEmailFooter: excluded(CONFERENCE_CONTENT),
	mailingList: excluded('which Listmonk lists belong to a conference'),
	instanceLink: excluded('the link to MUNify CHASE'),
	slackWorkspace: excluded('Slack workspaces the team connected'),
	conferenceSlackWorkspace: excluded(JOIN)
};
