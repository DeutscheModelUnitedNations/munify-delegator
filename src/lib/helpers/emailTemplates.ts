import type { EmailkindEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import type { Locale } from '#lib/paraglide/runtime';

/**
 * What an automatic mail says, as a template: subject, heading and body with `{placeholders}`.
 * Shared by the API, which fills it in for each recipient (`#api/handlers/email/emailContent`),
 * and the e-mail page, which edits it per conference (`conference_email_text`), so the editor
 * starts from the very text that would be sent. The greeting and the button are not part of it.
 */
// a type, not an interface: superforms takes it as a `Record<string, unknown>`
export type EmailText = {
	subject: string;
	heading: string;
	/** Paragraphs separated by a blank line; `{list}` alone in a paragraph places the kind's list. */
	body: string;
};

export type EmailPlaceholder =
	| 'name'
	| 'conference'
	| 'seat'
	| 'date'
	| 'student'
	| 'item'
	| 'list'
	| 'delegationHint'
	| 'paper'
	| 'reviewer'
	| 'status'
	| 'role'
	| 'inviter'
	| 'survey'
	| 'committee'
	| 'chaseLink'
	| 'manualLink'
	| 'entryCode'
	| 'joinLink'
	| 'member'
	| 'supervisor'
	| 'title'
	| 'scanner'
	| 'paperType'
	| 'delegation'
	| 'version'
	| 'function'
	| 'follows'
	| 'timing'
	| 'slack'
	| 'settingsLink'
	| 'reason';

interface KindTemplate {
	/** What this kind's text can use, besides `name` and `conference`, which every kind has. */
	placeholders: readonly EmailPlaceholder[];
	/** Goes to someone without an account yet, so there is no `name` to use. */
	anonymous?: true;
	text: (locale: Locale) => EmailText;
}

/** Each message called with its placeholders as arguments, so the result keeps them. */
const P = {
	conference: '{conference}',
	seat: '{seat}',
	date: '{date}',
	student: '{student}',
	item: '{item}',
	paper: '{paper}',
	reviewer: '{reviewer}',
	status: '{status}',
	role: '{role}',
	inviter: '{inviter}',
	survey: '{survey}',
	chaseLink: '{chaseLink}',
	manualLink: '{manualLink}',
	entryCode: '{entryCode}',
	joinLink: '{joinLink}',
	member: '{member}',
	supervisor: '{supervisor}',
	title: '{title}',
	committee: '{committee}',
	scanner: '{scanner}',
	paperType: '{paperType}',
	delegation: '{delegation}',
	version: '{version}',
	function: '{function}',
	follows: '{follows}',
	timing: '{timing}',
	slack: '{slack}',
	settingsLink: '{settingsLink}',
	reason: '{reason}'
} as const;

const paragraphs = (...blocks: string[]) => blocks.join('\n\n');

const TEMPLATES: Record<EmailkindEnum, KindTemplate> = {
	DELEGATION_CREATED: {
		placeholders: ['entryCode', 'joinLink'],
		text: (locale) => ({
			subject: m.emailAutoDelegationCreatedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoDelegationCreatedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoDelegationCreatedBody(
					{ conference: P.conference, entryCode: P.entryCode },
					{ locale }
				),
				m.emailAutoDelegationCreatedLink({ joinLink: P.joinLink }, { locale }),
				m.emailAutoDelegationCreatedApply({}, { locale })
			)
		})
	},
	DELEGATION_JOINED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoDelegationJoinedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoDelegationJoinedHeading({}, { locale }),
			body: m.emailAutoDelegationJoinedBody({ conference: P.conference }, { locale })
		})
	},
	DELEGATION_MEMBER_JOINED: {
		placeholders: ['member'],
		text: (locale) => ({
			subject: m.emailAutoMemberJoinedSubject({ member: P.member }, { locale }),
			heading: m.emailAutoMemberJoinedHeading({}, { locale }),
			body: m.emailAutoMemberJoinedBody({ member: P.member, conference: P.conference }, { locale })
		})
	},
	APPLICATION_SENT: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoApplicationSentSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoApplicationSentHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoApplicationSentBody({ conference: P.conference }, { locale }),
				m.emailAutoApplicationSentClosing({}, { locale })
			)
		})
	},
	WAITING_LIST_REGISTERED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoWaitingListRegisteredSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoWaitingListRegisteredHeading({}, { locale }),
			body: m.emailAutoWaitingListRegisteredBody({ conference: P.conference }, { locale })
		})
	},
	SUPERVISOR_CONNECTED: {
		placeholders: ['supervisor'],
		text: (locale) => ({
			subject: m.emailAutoSupervisorConnectedSubject(
				{ supervisor: P.supervisor, conference: P.conference },
				{ locale }
			),
			heading: m.emailAutoSupervisorConnectedHeading({}, { locale }),
			body: m.emailAutoSupervisorConnectedBody(
				{ supervisor: P.supervisor, conference: P.conference },
				{ locale }
			)
		})
	},
	SURVEY_PUBLISHED: {
		placeholders: ['survey', 'date'],
		text: (locale) => ({
			subject: m.emailAutoSurveyPublishedSubject({ survey: P.survey }, { locale }),
			heading: m.emailAutoSurveyPublishedHeading({}, { locale }),
			body: m.emailAutoSurveyPublishedBody(
				{ survey: P.survey, conference: P.conference, date: P.date },
				{ locale }
			)
		})
	},
	ASSIGNMENT_ACCEPTED: {
		placeholders: ['seat'],
		text: (locale) => ({
			subject: m.emailAutoAcceptedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoAcceptedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoAcceptedBody({ conference: P.conference, seat: P.seat }, { locale }),
				m.emailAutoNextSteps({}, { locale })
			)
		})
	},
	WAITING_LIST_SEATED: {
		placeholders: ['seat'],
		text: (locale) => ({
			subject: m.emailAutoWaitingListSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoWaitingListHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoWaitingListBody({ conference: P.conference, seat: P.seat }, { locale }),
				m.emailAutoNextSteps({}, { locale })
			)
		})
	},
	ASSIGNMENT_REJECTED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoRejectedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoRejectedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoRejectedBody({ conference: P.conference }, { locale }),
				m.emailAutoRejectedWaitingList({}, { locale })
			)
		})
	},
	SUPERVISOR_ASSIGNMENT_SUMMARY: {
		placeholders: ['list'],
		text: (locale) => ({
			subject: m.emailAutoSupervisorSummarySubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoSupervisorSummaryHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoSupervisorSummaryBody({ conference: P.conference }, { locale }),
				'{list}',
				m.emailAutoSupervisorSummaryClosing({}, { locale })
			)
		})
	},
	POSTAL_UNLOCKED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoPostalUnlockedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoPostalUnlockedHeading({}, { locale }),
			body: m.emailAutoPostalUnlockedBody({ conference: P.conference }, { locale })
		})
	},
	PAYMENT_UNLOCKED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoPaymentUnlockedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoPaymentUnlockedHeading({}, { locale }),
			body: m.emailAutoPaymentUnlockedBody({ conference: P.conference }, { locale })
		})
	},
	POSTAL_RECEIVED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoPostalReceivedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoPostalReceivedHeading({}, { locale }),
			body: m.emailAutoPostalReceivedBody({ conference: P.conference }, { locale })
		})
	},
	PAYMENT_RECEIVED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoPaymentReceivedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoPaymentReceivedHeading({}, { locale }),
			body: m.emailAutoPaymentReceivedBody({ conference: P.conference }, { locale })
		})
	},
	CERTIFICATE_AVAILABLE: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoCertificateSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoCertificateHeading({}, { locale }),
			body: m.emailAutoCertificateBody({ conference: P.conference }, { locale })
		})
	},
	PAPERWORK_PROBLEM: {
		placeholders: ['item'],
		text: (locale) => ({
			subject: m.emailAutoProblemSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoProblemHeading({}, { locale }),
			body: m.emailAutoProblemBody({ conference: P.conference, item: P.item }, { locale })
		})
	},
	APPLICATION_DEADLINE_REMINDER: {
		placeholders: ['date', 'delegationHint'],
		text: (locale) => ({
			subject: m.emailAutoApplicationReminderSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoApplicationReminderHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoApplicationReminderBody({ conference: P.conference, date: P.date }, { locale }),
				'{delegationHint}'
			)
		})
	},
	PAYMENT_DEADLINE_REMINDER: {
		placeholders: ['date'],
		text: (locale) => ({
			subject: m.emailAutoPaymentReminderSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoPaymentReminderHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoPaymentReminderBody({ conference: P.conference, date: P.date }, { locale }),
				m.emailAutoPaymentReminderClosing({}, { locale })
			)
		})
	},
	POSTAL_DEADLINE_REMINDER: {
		placeholders: ['date'],
		text: (locale) => ({
			subject: m.emailAutoPostalReminderSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoPostalReminderHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoPostalReminderBody({ conference: P.conference, date: P.date }, { locale }),
				m.emailAutoPostalReminderClosing({}, { locale })
			)
		})
	},
	OPEN_ISSUES_REMINDER: {
		placeholders: ['date', 'list'],
		text: (locale) => ({
			subject: m.emailAutoOpenIssuesSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoOpenIssuesHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoOpenIssuesBody({ conference: P.conference, date: P.date }, { locale }),
				'{list}',
				m.emailAutoOpenIssuesClosing({}, { locale })
			)
		})
	},
	CHASE_INTRO_REMINDER: {
		placeholders: ['date', 'committee', 'chaseLink', 'manualLink'],
		text: (locale) => ({
			subject: m.emailAutoChaseIntroSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoChaseIntroHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoChaseIntroBody({ conference: P.conference, date: P.date }, { locale }),
				m.emailAutoChaseIntroLook({ chaseLink: P.chaseLink }, { locale }),
				m.emailAutoChaseIntroManual({ manualLink: P.manualLink }, { locale })
			)
		})
	},
	PHONE_READY_REMINDER: {
		placeholders: ['date', 'list'],
		text: (locale) => ({
			subject: m.emailAutoPhoneSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoPhoneHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoPhoneBody({ conference: P.conference, date: P.date }, { locale }),
				'{list}'
			)
		})
	},
	SURVEY_REMINDER: {
		placeholders: ['survey', 'date'],
		text: (locale) => ({
			subject: m.emailAutoSurveyReminderSubject({ survey: P.survey }, { locale }),
			heading: m.emailAutoSurveyReminderHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoSurveyReminderBody(
					{ survey: P.survey, conference: P.conference, date: P.date },
					{ locale }
				),
				m.emailAutoSurveyReminderClosing({}, { locale })
			)
		})
	},
	SUPERVISOR_STUDENT_LINKED: {
		placeholders: ['student'],
		text: (locale) => ({
			subject: m.emailAutoStudentLinkedSubject(
				{ student: P.student, conference: P.conference },
				{ locale }
			),
			heading: m.emailAutoStudentLinkedHeading({}, { locale }),
			body: m.emailAutoStudentLinkedBody(
				{ student: P.student, conference: P.conference },
				{ locale }
			)
		})
	},
	PAPER_REVIEWED: {
		placeholders: ['paper', 'reviewer', 'status'],
		text: (locale) => ({
			subject: m.emailAutoPaperReviewedSubject({ paper: P.paper }, { locale }),
			heading: m.emailAutoPaperReviewedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoPaperReviewedBody(
					{ paper: P.paper, conference: P.conference, reviewer: P.reviewer },
					{ locale }
				),
				m.emailAutoPaperReviewedStatus({ status: P.status }, { locale })
			)
		})
	},
	PAPER_NOT_REVIEWED: {
		placeholders: ['paper', 'reviewer', 'reason'],
		text: (locale) => ({
			subject: m.emailAutoPaperNotReviewedSubject({ paper: P.paper }, { locale }),
			heading: m.emailAutoPaperNotReviewedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoPaperNotReviewedBody(
					{ paper: P.paper, conference: P.conference, reviewer: P.reviewer },
					{ locale }
				),
				P.reason,
				m.emailAutoPaperNotReviewedClosing({}, { locale })
			)
		})
	},
	SCAN_PROBLEM: {
		placeholders: ['scanner', 'list'],
		text: (locale) => ({
			subject: m.emailAutoScanProblemSubject({}, { locale }),
			heading: m.emailAutoScanProblemHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoScanProblemBody({ scanner: P.scanner }, { locale }),
				'{list}',
				m.emailAutoScanProblemClosing({}, { locale })
			)
		})
	},
	PAPER_SUBMITTED: {
		placeholders: ['committee', 'paper', 'paperType', 'delegation', 'version', 'status'],
		text: (locale) => ({
			subject: m.emailAutoPaperSubmittedSubject(
				{ committee: P.committee, paperType: P.paperType, delegation: P.delegation },
				{ locale }
			),
			heading: m.emailAutoPaperSubmittedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoPaperSubmittedBody(
					{ conference: P.conference, committee: P.committee },
					{ locale }
				),
				m.emailAutoPaperSubmittedDetails(
					{
						paperType: P.paperType,
						paper: P.paper,
						delegation: P.delegation,
						version: P.version,
						status: P.status
					},
					{ locale }
				),
				m.emailAutoPaperSubmittedClosing({}, { locale })
			)
		})
	},
	TEAM_INVITATION: {
		placeholders: ['role', 'inviter', 'date'],
		anonymous: true,
		text: (locale) => ({
			subject: m.emailTeamInvitationSubject({ conferenceTitle: P.conference }, { locale }),
			heading: m.emailTeamInvitationTitle({}, { locale }),
			body: paragraphs(
				m.emailTeamInvitationBody(
					{ inviterName: P.inviter, conferenceTitle: P.conference, roleName: P.role },
					{ locale }
				),
				m.emailTeamInvitationInstruction({}, { locale }),
				m.emailTeamInvitationExpiry({ expiresAt: P.date, inviterName: P.inviter }, { locale })
			)
		})
	},
	TEAM_WELCOME: {
		placeholders: ['role', 'inviter'],
		text: (locale) => ({
			subject: m.emailTeamWelcomeSubject({ conferenceTitle: P.conference }, { locale }),
			heading: m.emailTeamWelcomeTitle({}, { locale }),
			body: paragraphs(
				m.emailTeamWelcomeBody(
					{ inviterName: P.inviter, conferenceTitle: P.conference, roleName: P.role },
					{ locale }
				),
				m.emailTeamWelcomeInstruction({}, { locale })
			)
		})
	},
	TEAM_KICKOFF: {
		placeholders: ['function', 'list', 'follows', 'timing', 'slack', 'settingsLink'],
		text: (locale) => ({
			subject: m.emailAutoTeamKickoffSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoTeamKickoffHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoTeamKickoffBody({ conference: P.conference, function: P.function }, { locale }),
				'{list}',
				P.follows,
				P.timing,
				P.slack,
				m.emailAutoTeamKickoffSlackApp({}, { locale }),
				m.emailAutoTeamKickoffSettings({ settingsLink: P.settingsLink }, { locale })
			)
		})
	},
	UNREAD_MESSAGES: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoUnreadMessagesSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoUnreadMessagesHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoUnreadMessagesBody({ conference: P.conference }, { locale }),
				m.emailAutoUnreadMessagesClosing({}, { locale })
			)
		})
	},
	CHAT_REPORTED: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoChatReportedSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoChatReportedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoChatReportedBody({ conference: P.conference }, { locale }),
				m.emailAutoChatReportedClosing({}, { locale })
			)
		})
	},
	ANNOUNCEMENT: {
		placeholders: ['title'],
		text: (locale) => ({
			subject: m.emailAutoAnnouncementSubject(
				{ title: P.title, conference: P.conference },
				{ locale }
			),
			heading: P.title,
			body: m.emailAutoAnnouncementBody({ conference: P.conference }, { locale })
		})
	},
	ACCOUNT_CHANGED: {
		placeholders: ['list'],
		text: (locale) => ({
			subject: m.emailAutoAccountChangedSubject({}, { locale }),
			heading: m.emailAutoAccountChangedHeading({}, { locale }),
			body: paragraphs(
				m.emailAutoAccountChangedBody({ conference: P.conference }, { locale }),
				'{list}',
				m.emailAutoAccountChangedClosing({}, { locale })
			)
		})
	},
	BADGE_FOUND: {
		placeholders: [],
		text: (locale) => ({
			subject: m.emailAutoBadgeFoundSubject({ conference: P.conference }, { locale }),
			heading: m.emailAutoBadgeFoundHeading({}, { locale }),
			body: m.emailAutoBadgeFoundBody({ conference: P.conference }, { locale })
		})
	}
};

/** The text MUNify sends when the conference has not written its own. */
export function defaultEmailText({
	kind,
	locale
}: {
	kind: EmailkindEnum;
	locale: Locale;
}): EmailText {
	return TEMPLATES[kind].text(locale);
}

/** The placeholders a kind's text can use, in the order the editor lists them. */
export function placeholdersOf(kind: EmailkindEnum): EmailPlaceholder[] {
	const template = TEMPLATES[kind];
	return [...(template.anonymous ? [] : ['name' as const]), 'conference', ...template.placeholders];
}
