import type { AdministrativeStatus } from '#lib/helpers/administrativeStatus';
import type { DocumentStatus } from '#lib/documents/status';

/** The open points the check can find for a scanned person. */
export const SCAN_ISSUES = [
	'teamMember',
	'notInConference',
	'paymentOpen',
	'documentsOpen',
	'surveyOptionMissing',
	'alreadyScanned'
] as const;

export type ScanIssue = (typeof SCAN_ISSUES)[number];

export interface ScanCheckInput {
	/** Whether the person has any part in the conference as a participant. */
	inConference: boolean;
	/** Whether the person is on the conference's team, which is shown but never scanned in. */
	isTeamMember?: boolean;
	/** The person's payment; without a status row it counts as pending. */
	paymentStatus: AdministrativeStatus | undefined;
	/** All their documents in one status; undefined when the conference published none. */
	documentsStatus: DocumentStatus | undefined;
	/** The survey options the session expects that the person picked none of. */
	missingSurveyOptions?: readonly string[];
	/** Whether this session holds a scan of the person already. */
	alreadyScanned: boolean;
}

/** Documents still missing something: a signature, the guardians or the team's review. */
export const documentsOpen = (status: DocumentStatus | undefined) =>
	status !== undefined && status !== 'COMPLETE' && status !== 'NOT_REQUIRED';

/** What is open for the scanned person, most important first. */
export function scanIssues(input: ScanCheckInput): ScanIssue[] {
	// A team member has no participant status to check, and is not recorded at all
	if (input.isTeamMember && !input.inConference) return ['teamMember'];
	const open: [boolean, ScanIssue][] = [
		[!input.inConference, 'notInConference'],
		[input.paymentStatus !== 'DONE', 'paymentOpen'],
		[documentsOpen(input.documentsStatus), 'documentsOpen'],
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
