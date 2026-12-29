import { instanceSignals, type TableAction } from './instanceSignals';
import type { r } from './rumble';

type Table = Parameters<typeof r.changed>[0];

/** What rumble offers to announce writes it did not see. */
type Engine = {
	changed: (table: Table) => void;
	updated: (table: Table, ids: readonly string[]) => void;
};

let engine: Engine | undefined;

const tellEngine = ({ table, ids }: { table: Table; ids?: readonly string[] }) => {
	if (ids) engine?.updated(table, ids);
	else engine?.changed(table);
};

/**
 * Sends the announcements of this process through rumble, and those of processes without it. The
 * jobs write through the same services as the API but run no rumble, whose engine would have to be
 * in their image and refuses to announce anything before it has a schema.
 */
export function announceThrough(rumble: Engine) {
	engine = rumble;
	instanceSignals.listen('writtenOutside', ({ table, ids }) =>
		// TYPE-SAFETY-EXCEPTION: a `Table` when it was sent, below
		tellEngine({ table: table as Table, ids })
	);
}

/**
 * Announces the writes to one table that did not go through rumble's `guarded`, after they were
 * committed: rumble reads the live queries again that the change concerns, and `liveQueryField`s
 * watching the table do too.
 */
function pubsub({ table }: { table: Table }) {
	const announce = ({ action, ids }: { action: TableAction; ids?: readonly string[] }) => {
		if (engine) tellEngine({ table, ids });
		else instanceSignals.publish('writtenOutside', { table, ids });
		instanceSignals.publish('tableChanged', { table, action });
	};
	return {
		/** Rows were added; without their ids every live query reading the table looks again. */
		created() {
			announce({ action: 'created' });
		},
		/** Rows were changed, by their primary keys; without them every live query looks again. */
		updated(ids?: string | readonly string[]) {
			announce({ action: 'updated', ids: typeof ids === 'string' ? [ids] : ids });
		},
		/** Rows were deleted. */
		removed() {
			announce({ action: 'removed' });
		}
	};
}

export const agreementDetailPubsub = pubsub({ table: 'agreementDetail' });
export const agendaItemSubscriptionPubsub = pubsub({ table: 'agendaItemSubscription' });
export const announcementPubsub = pubsub({ table: 'announcement' });
export const announcementAudiencePubsub = pubsub({ table: 'announcementAudience' });
export const announcementAttachmentPubsub = pubsub({ table: 'announcementAttachment' });
export const assignmentReviewPubsub = pubsub({ table: 'assignmentReview' });
export const assignmentSingleRolePubsub = pubsub({ table: 'assignmentSingleRole' });
export const assignmentUnitPubsub = pubsub({ table: 'assignmentUnit' });
export const assignmentUnitMemberPubsub = pubsub({ table: 'assignmentUnitMember' });
export const assignmentWeightsPubsub = pubsub({ table: 'assignmentWeights' });
export const attendanceEntryPubsub = pubsub({ table: 'attendanceEntry' });
export const attendanceSessionPubsub = pubsub({ table: 'attendanceSession' });
export const bankTransferPubsub = pubsub({ table: 'bankTransfer' });
export const calendarDayPubsub = pubsub({ table: 'calendarDay' });
export const calendarEntryPubsub = pubsub({ table: 'calendarEntry' });
export const calendarTrackPubsub = pubsub({ table: 'calendarTrack' });
export const chatPubsub = pubsub({ table: 'chat' });
export const chatMessagePubsub = pubsub({ table: 'chatMessage' });
export const chatReportPubsub = pubsub({ table: 'chatReport' });
export const committeePubsub = pubsub({ table: 'committee' });
export const committeeAgendaItemPubsub = pubsub({ table: 'committeeAgendaItem' });
export const conferencePubsub = pubsub({ table: 'conference' });
export const conferenceSlackWorkspacePubsub = pubsub({ table: 'conferenceSlackWorkspace' });
export const conferenceEmailSettingPubsub = pubsub({ table: 'conferenceEmailSetting' });
export const conferenceEmailTextPubsub = pubsub({ table: 'conferenceEmailText' });
export const conferenceEmailFooterPubsub = pubsub({ table: 'conferenceEmailFooter' });
export const letterTemplatePubsub = pubsub({ table: 'letterTemplate' });
export const conferenceSeriesPubsub = pubsub({ table: 'conferenceSeries' });
export const conferenceRolePubsub = pubsub({ table: 'conferenceRole' });
export const conferenceParticipantPubsub = pubsub({ table: 'conferenceParticipant' });
export const conferenceSupervisorPubsub = pubsub({ table: 'conferenceSupervisor' });
export const delegationPubsub = pubsub({ table: 'delegation' });
export const delegationMemberPubsub = pubsub({ table: 'delegationMember' });
export const emailLogPubsub = pubsub({ table: 'emailLog' });
export const accountActionPubsub = pubsub({ table: 'accountAction' });
export const guideOutlinePubsub = pubsub({ table: 'guideOutline' });
export const guideOutlineVersionPubsub = pubsub({ table: 'guideOutlineVersion' });
export const guidePagePubsub = pubsub({ table: 'guidePage' });
export const guidePageVersionPubsub = pubsub({ table: 'guidePageVersion' });
export const instanceLinkPubsub = pubsub({ table: 'instanceLink' });
export const mcpAuditEntryPubsub = pubsub({ table: 'mcpAuditEntry' });
export const nametagOpeningPubsub = pubsub({ table: 'nametagOpening' });
export const notificationPreferencePubsub = pubsub({ table: 'notificationPreference' });
export const notificationSchedulePubsub = pubsub({ table: 'notificationSchedule' });
export const notificationWebhookPubsub = pubsub({ table: 'notificationWebhook' });
export const paperPubsub = pubsub({ table: 'paper' });
export const paperReviewPubsub = pubsub({ table: 'paperReview' });
export const paperReviewDraftPubsub = pubsub({ table: 'paperReviewDraft' });
export const paperVersionPubsub = pubsub({ table: 'paperVersion' });
export const paymentTransactionPubsub = pubsub({ table: 'paymentTransaction' });
export const placePubsub = pubsub({ table: 'place' });
export const possibleDuplicatePubsub = pubsub({ table: 'possibleDuplicate' });
export const postalScanPubsub = pubsub({ table: 'postalScan' });
export const resolutionPubsub = pubsub({ table: 'resolution' });
export const reviewedPaperSettingPubsub = pubsub({ table: 'reviewedPaperSetting' });
export const reviewerSnippetPubsub = pubsub({ table: 'reviewerSnippet' });
export const roleApplicationPubsub = pubsub({ table: 'roleApplication' });
export const scannerAccessPubsub = pubsub({ table: 'scannerAccess' });
export const personalDataExportPubsub = pubsub({ table: 'personalDataExport' });
export const schoolPubsub = pubsub({ table: 'school' });
export const schoolSuggestionPubsub = pubsub({ table: 'schoolSuggestion' });
export const schoolSuggestionVariantPubsub = pubsub({ table: 'schoolSuggestionVariant' });
export const searchHistoryPubsub = pubsub({ table: 'searchHistory' });
export const singleParticipantPubsub = pubsub({ table: 'singleParticipant' });
export const slackWorkspacePubsub = pubsub({ table: 'slackWorkspace' });
export const storedFilePubsub = pubsub({ table: 'storedFile' });
export const surveyAnswerPubsub = pubsub({ table: 'surveyAnswer' });
export const surveyOptionPubsub = pubsub({ table: 'surveyOption' });
export const surveyQuestionPubsub = pubsub({ table: 'surveyQuestion' });
export const tableViewPubsub = pubsub({ table: 'tableView' });
export const tableViewDefaultPubsub = pubsub({ table: 'tableViewDefault' });
export const teamFunctionPubsub = pubsub({ table: 'teamFunction' });
export const teamMemberPubsub = pubsub({ table: 'teamMember' });
export const teamMemberInvitationPubsub = pubsub({ table: 'teamMemberInvitation' });
export const unassignedScanPubsub = pubsub({ table: 'unassignedScan' });
export const userPubsub = pubsub({ table: 'user' });
export const userReferenceInPaymentTransactionPubsub = pubsub({
	table: 'userReferenceInPaymentTransaction'
});
export const waitingListEntryPubsub = pubsub({ table: 'waitingListEntry' });
