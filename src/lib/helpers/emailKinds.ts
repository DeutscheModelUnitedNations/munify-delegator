import type { EmailkindEnum } from '#lib/api/rumbleClient/client';

/**
 * The automatic mails, shared by the API (`#api/handlers/email/dueEmails` decides who gets
 * which) and the e-mail page (which explains them), so the two describe the same rules.
 */

/**
 * Days between two rounds of a repeating reminder (application, payment, postal, open issues, survey;
 * the CHASE intro and the phone are said once; `#api/handlers/email/reminderRounds`): from the
 * start of its window it is owed again every this many days, until its cause is fixed or its date comes.
 * Only the current round is owed, so rounds missed (switched off, skipped) never pile up. The gap
 * between two reminders to one person (`REMINDER_GAP_DAYS`) can push a round a day later.
 */
export const REMINDER_REPEAT_DAYS = 3;
/** Days before the end of the application phase the reminders to finish an application start. */
export const APPLICATION_REMINDER_DAYS = 7;
/** Days before the conference the reminders of open paperwork and payment start. */
export const OPEN_ISSUES_REMINDER_DAYS = 21;
/**
 * Days before the conference the invitation to look around MUNify CHASE goes out; only while an
 * instance is linked (`docs/plans/chase-link.md`).
 */
export const CHASE_INTRO_REMINDER_DAYS = 10;
/** Days before the conference the reminder to get MUNify ready on the phone goes out. */
export const PHONE_READY_REMINDER_DAYS = 7;
/**
 * The days that pass between two reminders to the same person: one due sooner waits for the next
 * sweep after them, unless its window closes before (`#api/handlers/email/reminderSpacing`).
 */
export const REMINDER_GAP_DAYS = 2;
/** Days before a survey's deadline the reminders to answer it start. */
export const SURVEY_REMINDER_DAYS = 6;
/**
 * Days after the payer reported a transfer that has not arrived (`transferReportedAt`) the
 * reminders to pay start again: a transfer takes a few days, one this late may be lost.
 */
export const TRANSFER_LOST_AFTER_DAYS = 7;
/** Days before the postal deadline the reminders to send the documents start. */
export const POSTAL_REMINDER_DAYS = 14;
/** Days before the payment deadline the reminders to pay the fee start. */
export const PAYMENT_REMINDER_DAYS = 14;

/**
 * The mails sent where they happen, which always go out (and are logged like any mail sent by
 * hand): the invitation into the team, whose link carries a token only the inviting request knows,
 * the note that a lost badge was found, which participant care sends from the user card, the word to
 * a committee's chairs and consultants that a paper was submitted there, and to a scanner's owner
 * that pages it delivered came to nothing, both sent the moment it happens, and the confirmation
 * to a person who signed their last application document (each of them decides in
 * their notification settings whether they get it), the word to somebody that the team changed
 * their login (`#api/handlers/accountManagement`), and the kickoff that tells a team member how
 * they are notified, sent when they get a function and by hand from the team table
 * (`#api/handlers/notification/teamKickoff`). Only their text
 * is the conference's to change, so the e-mail page lists them without a switch, and `dueEmails`
 * never owes them.
 */
const ALWAYS_SENT_KINDS = [
	'TEAM_INVITATION',
	'BADGE_FOUND',
	'PAPER_SUBMITTED',
	'SCAN_PROBLEM',
	'DOCUMENTS_SIGNED',
	'ACCOUNT_CHANGED',
	'TEAM_KICKOFF'
] as const satisfies readonly EmailkindEnum[];
export type AlwaysSentKind = (typeof ALWAYS_SENT_KINDS)[number];

export const isAlwaysSent = (kind: string): kind is AlwaysSentKind =>
	ALWAYS_SENT_KINDS.some((always) => always === kind);

/** The kickoff: sent when a team member gets a function, and again by hand from the team table. */
export const isSentOnNewFunction = (kind: string) => kind === 'TEAM_KICKOFF';

/**
 * Those sent where they happen without anybody sending them: a paper or a scan was delivered, a
 * person signed their last document.
 */
export const isSentOnSubmission = (kind: string) =>
	kind === 'PAPER_SUBMITTED' || kind === 'SCAN_PROBLEM' || kind === 'DOCUMENTS_SIGNED';

/**
 * The automatic mails without a switch, which the sweeps always send: an announcement's mail,
 * which the team decides on per announcement ("notify by mail").
 */
const ALWAYS_AUTOMATIC_KINDS = ['ANNOUNCEMENT'] as const satisfies readonly EmailkindEnum[];

export const isAlwaysAutomatic = (kind: string) =>
	ALWAYS_AUTOMATIC_KINDS.some((always) => always === kind);

/** The kinds a conference cannot switch: sent where they happen, or always sent by the sweeps. */
export const hasNoSwitch = (kind: string) => isAlwaysSent(kind) || isAlwaysAutomatic(kind);

export { ALWAYS_AUTOMATIC_KINDS };

/** The mails releasing the assignment makes due: the result to each applicant and supervisor. */
const ASSIGNMENT_RESULT_KINDS = [
	'ASSIGNMENT_ACCEPTED',
	'ASSIGNMENT_REJECTED',
	'SUPERVISOR_ASSIGNMENT_SUMMARY'
] as const satisfies readonly EmailkindEnum[];

/** The mails releasing or applying the assignment can make due: the results and seats from the waiting list. */
export const ASSIGNMENT_KINDS = [
	...ASSIGNMENT_RESULT_KINDS,
	'WAITING_LIST_SEATED'
] as const satisfies readonly EmailkindEnum[];

/** The mails changing one of these conference settings can make due. */
const SETTING_EMAIL_KINDS = {
	unlockDocuments: ['POSTAL_UNLOCKED'],
	unlockPayments: ['PAYMENT_UNLOCKED'],
	state: ['CERTIFICATE_AVAILABLE'],
	certificateBasePDF: ['CERTIFICATE_AVAILABLE']
} as const satisfies Record<string, readonly EmailkindEnum[]>;

/** The mails a save of the conference settings may have made due, given the fields it changed. */
export function settingsEmailKinds(changedFields: readonly string[]): EmailkindEnum[] {
	const kinds = Object.entries(SETTING_EMAIL_KINDS).flatMap(([field, of]) =>
		changedFields.includes(field) ? of : []
	);
	return [...new Set(kinds)];
}

/**
 * The reminders, each due in its last days before a date. The team can also send one to a person
 * by hand any time before that date; a reminder sent by hand still leaves the automatic one due.
 */
export const REMINDER_KINDS = [
	'APPLICATION_DEADLINE_REMINDER',
	'PAYMENT_DEADLINE_REMINDER',
	'POSTAL_DEADLINE_REMINDER',
	'OPEN_ISSUES_REMINDER',
	'CHASE_INTRO_REMINDER',
	'PHONE_READY_REMINDER',
	'SURVEY_REMINDER'
] as const satisfies readonly EmailkindEnum[];

/**
 * The kinds a person can owe several of at once, one per student, member, supervisor, paperwork
 * or survey. The sweep sends those due together as one mail naming them all
 * (`#api/handlers/email/emailBundles`), so linking five students is one mail, not five.
 */
const BUNDLED_KINDS = [
	'DELEGATION_MEMBER_JOINED',
	'SUPERVISOR_STUDENT_LINKED',
	'SUPERVISOR_CONNECTED',
	'PAPERWORK_PROBLEM',
	'SURVEY_PUBLISHED',
	'SURVEY_REMINDER'
] as const satisfies readonly EmailkindEnum[];

export const isBundled = (kind: string) => BUNDLED_KINDS.some((bundled) => bundled === kind);

/** The kinds that exist only while a CHASE instance is linked. */
const CHASE_KINDS = ['CHASE_INTRO_REMINDER'] as const satisfies readonly EmailkindEnum[];

/** Whether the kind applies: a CHASE kind only while an instance is linked. */
export const kindApplies = ({ kind, chaseLinked }: { kind: string; chaseLinked: boolean }) =>
	chaseLinked || !CHASE_KINDS.some((chaseKind) => chaseKind === kind);

/** How the e-mail page groups the mails, in this order. */
export const EMAIL_GROUPS = [
	{
		id: 'registration',
		kinds: [
			'DELEGATION_CREATED',
			'DELEGATION_JOINED',
			'DELEGATION_MEMBER_JOINED',
			'APPLICATION_SENT'
		]
	},
	{ id: 'assignment', kinds: ASSIGNMENT_RESULT_KINDS },
	{ id: 'waitingList', kinds: ['WAITING_LIST_REGISTERED', 'WAITING_LIST_SEATED'] },
	{ id: 'unlocked', kinds: ['POSTAL_UNLOCKED', 'PAYMENT_UNLOCKED'] },
	{
		id: 'received',
		kinds: [
			'DOCUMENTS_SIGNED',
			'POSTAL_RECEIVED',
			'PAYMENT_RECEIVED',
			'PAPERWORK_PROBLEM',
			'SCAN_PROBLEM'
		]
	},
	{ id: 'surveys', kinds: ['SURVEY_PUBLISHED'] },
	{ id: 'reminders', kinds: REMINDER_KINDS },
	{ id: 'papers', kinds: ['PAPER_REVIEWED', 'PAPER_SUBMITTED'] },
	{ id: 'messages', kinds: ['UNREAD_MESSAGES', 'CHAT_REPORTED'] },
	{ id: 'announcements', kinds: ['ANNOUNCEMENT'] },
	{ id: 'onSite', kinds: ['BADGE_FOUND'] },
	{ id: 'certificate', kinds: ['CERTIFICATE_AVAILABLE'] },
	{ id: 'supervisors', kinds: ['SUPERVISOR_STUDENT_LINKED', 'SUPERVISOR_CONNECTED'] },
	{ id: 'team', kinds: ['TEAM_WELCOME', 'TEAM_INVITATION', 'TEAM_KICKOFF'] },
	{ id: 'account', kinds: ['ACCOUNT_CHANGED'] }
] as const satisfies readonly { id: string; kinds: readonly EmailkindEnum[] }[];

export type EmailGroupId = (typeof EMAIL_GROUPS)[number]['id'];
