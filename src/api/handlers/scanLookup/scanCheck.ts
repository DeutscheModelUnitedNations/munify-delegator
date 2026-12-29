import type * as schema from '#api/db/schema/index';
import type { AdministrativeStatus } from '#lib/helpers/administrativeStatus';

/** The open points the check can find for a scanned person. */
export const SCAN_ISSUES = [
	'teamMember',
	'notInConference',
	'paymentOpen',
	'termsOpen',
	'guardianConsentOpen',
	'mediaConsentOpen',
	'surveyOptionMissing',
	'alreadyScanned'
] as const;

export type ScanIssue = (typeof SCAN_ISSUES)[number];

export interface ScanCheckInput {
	/** Whether the person has any part in the conference as a participant. */
	inConference: boolean;
	/** Whether the person is on the conference's team, which is shown but never scanned in. */
	isTeamMember?: boolean;
	/** The person's status row; without one everything counts as pending. */
	status: {
		paymentStatus: AdministrativeStatus;
		termsAndConditions: AdministrativeStatus;
		guardianConsent: AdministrativeStatus;
		mediaConsent: AdministrativeStatus;
		/** What the consent allows; the nametag shows it. */
		mediaConsentStatus: (typeof schema.conferenceParticipant.$inferSelect)['mediaConsentStatus'];
	} | null;
	birthday: Date | null | undefined;
	/** The survey options the session expects that the person picked none of. */
	missingSurveyOptions?: readonly string[];
	/** Whether this session holds a scan of the person already. */
	alreadyScanned: boolean;
	now?: Date;
}

/** Whether the person is under 18 on `now`; an unknown birthday counts as of age. */
export function isMinor({ birthday, now }: { birthday: Date | null | undefined; now: Date }) {
	if (!birthday) return false;
	const eighteenth = new Date(birthday);
	eighteenth.setFullYear(eighteenth.getFullYear() + 18);
	return eighteenth > now;
}

/** Without a status row everything counts as pending. */
const NO_STATUS = {
	paymentStatus: 'PENDING',
	termsAndConditions: 'PENDING',
	guardianConsent: 'PENDING',
	mediaConsent: 'PENDING',
	mediaConsentStatus: 'NOT_SET'
} as const;

/** What is open for the scanned person, most important first. */
export function scanIssues(input: ScanCheckInput): ScanIssue[] {
	// A team member has no participant status to check, and is not recorded at all
	if (input.isTeamMember && !input.inConference) return ['teamMember'];
	const status = input.status ?? NO_STATUS;
	// Only people under 18 need a guardian's consent
	const needsConsent = isMinor({ birthday: input.birthday, now: input.now ?? new Date() });
	const open: [boolean, ScanIssue][] = [
		[!input.inConference, 'notInConference'],
		[status.paymentStatus !== 'DONE', 'paymentOpen'],
		[status.termsAndConditions !== 'DONE', 'termsOpen'],
		[needsConsent && status.guardianConsent !== 'DONE', 'guardianConsentOpen'],
		[
			// As the downloads hold nametags back (`registrationComplete`): signed, and what it allows is set
			status.mediaConsent !== 'DONE' || status.mediaConsentStatus === 'NOT_SET',
			'mediaConsentOpen'
		],
		[input.inConference && !!input.missingSurveyOptions?.length, 'surveyOptionMissing'],
		[input.alreadyScanned, 'alreadyScanned']
	];
	return open.filter(([isOpen]) => isOpen).map(([, issue]) => issue);
}

/** Whether a person with these open points can be recorded anyway; the server refuses these. */
export function mayRecordAnyway(issues: readonly ScanIssue[]) {
	return !issues.some(
		(issue) => issue === 'alreadyScanned' || issue === 'notInConference' || issue === 'teamMember'
	);
}
