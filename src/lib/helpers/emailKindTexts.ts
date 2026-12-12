import { m } from '#lib/paraglide/messages';
import type { EmailkindEnum, EmailstatusEnum } from '#lib/api/rumbleClient/client';
import {
	APPLICATION_REMINDER_DAYS,
	OPEN_ISSUES_REMINDER_DAYS,
	PHONE_READY_REMINDER_DAYS,
	CHASE_INTRO_REMINDER_DAYS,
	SURVEY_REMINDER_DAYS,
	PAYMENT_REMINDER_DAYS,
	POSTAL_REMINDER_DAYS,
	REMINDER_REPEAT_DAYS,
	TRANSFER_LOST_AFTER_DAYS,
	type EmailGroupId
} from '#lib/helpers/emailKinds';
import { UNREAD_MESSAGE_MAIL_MINUTES } from '#lib/helpers/chat';
import { ANNOUNCEMENT_MAIL_HOURS } from '#lib/helpers/announcements';

/** What the e-mail page says about each automatic mail: when it goes, to whom, with what. */
export interface EmailKindTexts {
	title: string;
	trigger: string;
	recipients: string;
	content: string;
}

const TEXTS: Record<EmailkindEnum, () => EmailKindTexts> = {
	DELEGATION_CREATED: () => ({
		title: m.emailKindDelegationCreatedTitle(),
		trigger: m.emailKindDelegationCreatedTrigger(),
		recipients: m.emailKindDelegationCreatedRecipients(),
		content: m.emailKindDelegationCreatedContent()
	}),
	DELEGATION_JOINED: () => ({
		title: m.emailKindDelegationJoinedTitle(),
		trigger: m.emailKindDelegationJoinedTrigger(),
		recipients: m.emailKindDelegationJoinedRecipients(),
		content: m.emailKindDelegationJoinedContent()
	}),
	DELEGATION_MEMBER_JOINED: () => ({
		title: m.emailKindMemberJoinedTitle(),
		trigger: m.emailKindMemberJoinedTrigger(),
		recipients: m.emailKindMemberJoinedRecipients(),
		content: m.emailKindMemberJoinedContent()
	}),
	APPLICATION_SENT: () => ({
		title: m.emailKindApplicationSentTitle(),
		trigger: m.emailKindApplicationSentTrigger(),
		recipients: m.emailKindApplicationSentRecipients(),
		content: m.emailKindApplicationSentContent()
	}),
	WAITING_LIST_REGISTERED: () => ({
		title: m.emailKindWaitingListRegisteredTitle(),
		trigger: m.emailKindWaitingListRegisteredTrigger(),
		recipients: m.emailKindWaitingListRegisteredRecipients(),
		content: m.emailKindWaitingListRegisteredContent()
	}),
	SUPERVISOR_CONNECTED: () => ({
		title: m.emailKindSupervisorConnectedTitle(),
		trigger: m.emailKindSupervisorConnectedTrigger(),
		recipients: m.emailKindSupervisorConnectedRecipients(),
		content: m.emailKindSupervisorConnectedContent()
	}),
	SURVEY_PUBLISHED: () => ({
		title: m.emailKindSurveyPublishedTitle(),
		trigger: m.emailKindSurveyPublishedTrigger(),
		recipients: m.emailKindSurveyPublishedRecipients(),
		content: m.emailKindSurveyPublishedContent()
	}),
	ASSIGNMENT_ACCEPTED: () => ({
		title: m.emailKindAcceptedTitle(),
		trigger: m.emailKindAcceptedTrigger(),
		recipients: m.emailKindAcceptedRecipients(),
		content: m.emailKindAcceptedContent()
	}),
	ASSIGNMENT_REJECTED: () => ({
		title: m.emailKindRejectedTitle(),
		trigger: m.emailKindRejectedTrigger(),
		recipients: m.emailKindRejectedRecipients(),
		content: m.emailKindRejectedContent()
	}),
	SUPERVISOR_ASSIGNMENT_SUMMARY: () => ({
		title: m.emailKindSupervisorSummaryTitle(),
		trigger: m.emailKindSupervisorSummaryTrigger(),
		recipients: m.emailKindSupervisorSummaryRecipients(),
		content: m.emailKindSupervisorSummaryContent()
	}),
	WAITING_LIST_SEATED: () => ({
		title: m.emailKindWaitingListTitle(),
		trigger: m.emailKindWaitingListTrigger(),
		recipients: m.emailKindWaitingListRecipients(),
		content: m.emailKindWaitingListContent()
	}),
	POSTAL_UNLOCKED: () => ({
		title: m.emailKindPostalUnlockedTitle(),
		trigger: m.emailKindPostalUnlockedTrigger(),
		recipients: m.emailKindPostalUnlockedRecipients(),
		content: m.emailKindPostalUnlockedContent()
	}),
	PAYMENT_UNLOCKED: () => ({
		title: m.emailKindPaymentUnlockedTitle(),
		trigger: m.emailKindPaymentUnlockedTrigger(),
		recipients: m.emailKindPaymentUnlockedRecipients(),
		content: m.emailKindPaymentUnlockedContent()
	}),
	POSTAL_RECEIVED: () => ({
		title: m.emailKindPostalReceivedTitle(),
		trigger: m.emailKindPostalReceivedTrigger(),
		recipients: m.emailKindPostalReceivedRecipients(),
		content: m.emailKindPostalReceivedContent()
	}),
	PAYMENT_RECEIVED: () => ({
		title: m.emailKindPaymentReceivedTitle(),
		trigger: m.emailKindPaymentReceivedTrigger(),
		recipients: m.emailKindPaymentReceivedRecipients(),
		content: m.emailKindPaymentReceivedContent()
	}),
	PAPERWORK_PROBLEM: () => ({
		title: m.emailKindProblemTitle(),
		trigger: m.emailKindProblemTrigger(),
		recipients: m.emailKindProblemRecipients(),
		content: m.emailKindProblemContent()
	}),
	APPLICATION_DEADLINE_REMINDER: () => ({
		title: m.emailKindApplicationReminderTitle(),
		trigger: m.emailKindApplicationReminderTrigger({
			days: APPLICATION_REMINDER_DAYS,
			repeat: REMINDER_REPEAT_DAYS
		}),
		recipients: m.emailKindApplicationReminderRecipients(),
		content: m.emailKindApplicationReminderContent()
	}),
	PAYMENT_DEADLINE_REMINDER: () => ({
		title: m.emailKindPaymentReminderTitle(),
		trigger: m.emailKindPaymentReminderTrigger({
			days: PAYMENT_REMINDER_DAYS,
			repeat: REMINDER_REPEAT_DAYS,
			lost: TRANSFER_LOST_AFTER_DAYS
		}),
		recipients: m.emailKindPaymentReminderRecipients(),
		content: m.emailKindPaymentReminderContent()
	}),
	POSTAL_DEADLINE_REMINDER: () => ({
		title: m.emailKindPostalReminderTitle(),
		trigger: m.emailKindPostalReminderTrigger({
			days: POSTAL_REMINDER_DAYS,
			repeat: REMINDER_REPEAT_DAYS
		}),
		recipients: m.emailKindPostalReminderRecipients(),
		content: m.emailKindPostalReminderContent()
	}),
	OPEN_ISSUES_REMINDER: () => ({
		title: m.emailKindOpenIssuesTitle(),
		trigger: m.emailKindOpenIssuesTrigger({
			days: OPEN_ISSUES_REMINDER_DAYS,
			repeat: REMINDER_REPEAT_DAYS
		}),
		recipients: m.emailKindOpenIssuesRecipients(),
		content: m.emailKindOpenIssuesContent()
	}),
	CHASE_INTRO_REMINDER: () => ({
		title: m.emailKindChaseIntroTitle(),
		trigger: m.emailKindChaseIntroTrigger({ days: CHASE_INTRO_REMINDER_DAYS }),
		recipients: m.emailKindChaseIntroRecipients(),
		content: m.emailKindChaseIntroContent()
	}),
	PHONE_READY_REMINDER: () => ({
		title: m.emailKindPhoneTitle(),
		trigger: m.emailKindPhoneTrigger({ days: PHONE_READY_REMINDER_DAYS }),
		recipients: m.emailKindPhoneRecipients(),
		content: m.emailKindPhoneContent()
	}),
	SURVEY_REMINDER: () => ({
		title: m.emailKindSurveyReminderTitle(),
		trigger: m.emailKindSurveyReminderTrigger({
			days: SURVEY_REMINDER_DAYS,
			repeat: REMINDER_REPEAT_DAYS
		}),
		recipients: m.emailKindSurveyReminderRecipients(),
		content: m.emailKindSurveyReminderContent()
	}),
	CERTIFICATE_AVAILABLE: () => ({
		title: m.emailKindCertificateTitle(),
		trigger: m.emailKindCertificateTrigger(),
		recipients: m.emailKindCertificateRecipients(),
		content: m.emailKindCertificateContent()
	}),
	SUPERVISOR_STUDENT_LINKED: () => ({
		title: m.emailKindStudentLinkedTitle(),
		trigger: m.emailKindStudentLinkedTrigger(),
		recipients: m.emailKindStudentLinkedRecipients(),
		content: m.emailKindStudentLinkedContent()
	}),
	PAPER_REVIEWED: () => ({
		title: m.emailKindPaperReviewedTitle(),
		trigger: m.emailKindPaperReviewedTrigger(),
		recipients: m.emailKindPaperReviewedRecipients(),
		content: m.emailKindPaperReviewedContent()
	}),
	PAPER_NOT_REVIEWED: () => ({
		title: m.emailKindPaperNotReviewedTitle(),
		trigger: m.emailKindPaperNotReviewedTrigger(),
		recipients: m.emailKindPaperReviewedRecipients(),
		content: m.emailKindPaperNotReviewedContent()
	}),
	TEAM_INVITATION: () => ({
		title: m.emailKindTeamInvitationTitle(),
		trigger: m.emailKindTeamInvitationTrigger(),
		recipients: m.emailKindTeamInvitationRecipients(),
		content: m.emailKindTeamInvitationContent()
	}),
	TEAM_WELCOME: () => ({
		title: m.emailKindTeamWelcomeTitle(),
		trigger: m.emailKindTeamWelcomeTrigger(),
		recipients: m.emailKindTeamWelcomeRecipients(),
		content: m.emailKindTeamWelcomeContent()
	}),
	TEAM_KICKOFF: () => ({
		title: m.emailKindTeamKickoffTitle(),
		trigger: m.emailKindTeamKickoffTrigger(),
		recipients: m.emailKindTeamKickoffRecipients(),
		content: m.emailKindTeamKickoffContent()
	}),
	UNREAD_MESSAGES: () => ({
		title: m.emailKindUnreadMessagesTitle(),
		trigger: m.emailKindUnreadMessagesTrigger({ minutes: UNREAD_MESSAGE_MAIL_MINUTES }),
		recipients: m.emailKindUnreadMessagesRecipients(),
		content: m.emailKindUnreadMessagesContent()
	}),
	CHAT_REPORTED: () => ({
		title: m.emailKindChatReportedTitle(),
		trigger: m.emailKindChatReportedTrigger(),
		recipients: m.emailKindChatReportedRecipients(),
		content: m.emailKindChatReportedContent()
	}),
	ANNOUNCEMENT: () => ({
		title: m.emailKindAnnouncementTitle(),
		trigger: m.emailKindAnnouncementTrigger({ hours: ANNOUNCEMENT_MAIL_HOURS }),
		recipients: m.emailKindAnnouncementRecipients(),
		content: m.emailKindAnnouncementContent()
	}),
	PAPER_SUBMITTED: () => ({
		title: m.emailKindPaperSubmittedTitle(),
		trigger: m.emailKindPaperSubmittedTrigger(),
		recipients: m.emailKindPaperSubmittedRecipients(),
		content: m.emailKindPaperSubmittedContent()
	}),
	SCAN_PROBLEM: () => ({
		title: m.emailKindScanProblemTitle(),
		trigger: m.emailKindScanProblemTrigger(),
		recipients: m.emailKindScanProblemRecipients(),
		content: m.emailKindScanProblemContent()
	}),
	ACCOUNT_CHANGED: () => ({
		title: m.emailKindAccountChangedTitle(),
		trigger: m.emailKindAccountChangedTrigger(),
		recipients: m.emailKindAccountChangedRecipients(),
		content: m.emailKindAccountChangedContent()
	}),
	BADGE_FOUND: () => ({
		title: m.emailKindBadgeFoundTitle(),
		trigger: m.emailKindBadgeFoundTrigger(),
		recipients: m.emailKindBadgeFoundRecipients(),
		content: m.emailKindBadgeFoundContent()
	})
};

export const emailKindTexts = (kind: EmailkindEnum): EmailKindTexts => TEXTS[kind]();

export const emailGroupTitle: Record<EmailGroupId, () => string> = {
	registration: () => m.emailGroupRegistration(),
	surveys: () => m.emailGroupSurveys(),
	assignment: () => m.emailGroupAssignment(),
	waitingList: () => m.emailGroupWaitingList(),
	unlocked: () => m.emailGroupUnlocked(),
	received: () => m.emailGroupReceived(),
	reminders: () => m.emailGroupReminders(),
	papers: () => m.emailGroupPapers(),
	onSite: () => m.emailGroupOnSite(),
	messages: () => m.emailGroupMessages(),
	announcements: () => m.emailGroupAnnouncements(),
	certificate: () => m.emailGroupCertificate(),
	supervisors: () => m.emailGroupSupervisors(),
	team: () => m.emailGroupTeam(),
	account: () => m.emailGroupAccount()
};

export const emailStatusLabel: Record<EmailstatusEnum, () => string> = {
	SENT: () => m.emailStatusSent(),
	FAILED: () => m.emailStatusFailed(),
	SKIPPED: () => m.emailStatusSkipped(),
	SENDING: () => m.emailStatusSending()
};
