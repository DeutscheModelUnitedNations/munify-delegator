/**
 * What of the GraphQL schema an AI assistant connected through the MCP server may see.
 *
 * Every leaf field of every object type is listed here, and anything that is not - a field added
 * later, a type nobody classified - is redacted (`classifyField`). `classification.test.ts` fails
 * while a field is missing, so a new column cannot reach an assistant by accident: whoever adds it
 * decides here.
 *
 * - `visible`: not about a person, or one of the few attributes the team may hand an assistant:
 *   ids, statuses, counts, roles and seats, the minor flag, the school, country and city.
 * - `aggregate`: a count by an attribute that is redacted per person (gender, diet, postal area).
 *   Shown, but any count between 1 and `MIN_GROUP_SIZE - 1` reads `<5`, so it cannot single out a
 *   person.
 * - `redacted`: everything else about a person - names, contact details, address lines, birthday,
 *   gender, pronouns, diet, emergency contacts - every free text written by or about people
 *   (notes, motivation, review comments), and codes, tokens and other secrets.
 *
 * Fields that hold objects are not listed: the walker descends into them and classifies their
 * leaves.
 */

export type FieldClass = 'visible' | 'aggregate' | 'redacted';

/** What an assistant reads instead of a redacted value. `null` stays `null`. */
export const REDACTED = '[redacted]';

/** Below this many people a count by a redacted attribute reads `<5`. */
export const MIN_GROUP_SIZE = 5;

/** What an assistant reads instead of a count below `MIN_GROUP_SIZE`. */
export const SMALL_GROUP = `<${MIN_GROUP_SIZE}`;

interface TypeClassification {
	visible?: readonly string[];
	aggregate?: readonly string[];
	redacted?: readonly string[];
}

/** Columns every rumble table type has. */
const ROW = ['id', 'createdAt', 'updatedAt', 'search_distance'] as const;

const FIELDS: Record<string, TypeClassification> = {
	// --- People ---------------------------------------------------------------------------------
	User: {
		// The country and city a person lives in, never the address lines.
		visible: [...ROW, 'city', 'region', 'country', 'conferenceParticipationsCount'],
		redacted: [
			'email',
			'givenName',
			'familyName',
			'preferredUsername',
			'birthday',
			'phone',
			'street',
			'apartment',
			'zip',
			'pronouns',
			'gender',
			'foodPreference',
			'emergencyContacts',
			'globalNotes',
			'locale',
			'wantsJoinTeamInformation',
			'wantsToReceiveGeneralInformation',
			'messageNotificationEmails',
			'groupMessageNotificationEmails',
			'postalGuideCompletedAt',
			'paymentGuideCompletedAt'
		]
	},
	// The caller's own age against a conference's range; the age and its verdict are a person's.
	AgeNotice: {
		visible: ['participantMinAge', 'participantMaxAge', 'supervisorMinAge'],
		redacted: ['age', 'issue']
	},
	// What holds a person's application back: their age verdict and which of their profile fields
	// fail are about them, like the age notice.
	ApplicationBlocker: {
		visible: ['userId'],
		redacted: ['ageIssue', 'invalidFields']
	},
	Address: {
		visible: ['locality', 'region', 'countryCode'],
		redacted: ['streetAddress', 'postalCode']
	},
	Conferenceparticipant: {
		visible: [
			...ROW,
			'conferenceId',
			'userId',
			'schoolId',
			'assignedDocumentNumber',
			'checkIssues',
			'didAttend',
			'guardianConsent',
			'mediaConsent',
			'mediaConsentStatus',
			'ofAgeAtConference',
			'paymentStatus',
			'termsAndConditions',
			'nsaCardNumber',
			'postalSentAt',
			'postalSentById',
			'postalArrivedAt'
		],
		// The number printed on the person's badge, a sanction against the person, and how far they are
		// in their postal registration.
		redacted: [
			'accessCardId',
			'messagingSuspended',
			'postalInfoRead',
			'postalConfirmedDetails',
			'postalConfirmedOfAge',
			'paymentInfoRead'
		]
	},
	// What somebody ticked and signed, like the statuses it makes.
	Agreementdetail: { visible: [...ROW, 'conferenceParticipantId', 'field', 'state', 'source'] },
	Postalscan: {
		visible: [...ROW, 'conferenceParticipantId', 'fileId', 'source', 'fields', 'uploadedById'],
		redacted: ['pageKey', 'readings']
	},
	Conferencesupervisor: {
		visible: [...ROW, 'conferenceParticipantId', 'plansOwnAttendenceAtConference'],
		redacted: ['connectionCode']
	},
	Delegation: {
		visible: [...ROW, 'conferenceId', 'assignedRoleId', 'applied', 'memberCount'],
		redacted: ['entryCode', 'experience', 'motivation']
	},
	Delegationmember: {
		visible: [
			...ROW,
			'conferenceParticipantId',
			'delegationId',
			'assignedCommitteeId',
			'isHeadDelegate'
		]
	},
	Singleparticipant: {
		visible: [...ROW, 'conferenceParticipantId', 'assignedRoleId', 'applied'],
		redacted: ['experience', 'motivation']
	},
	Waitinglistentry: {
		visible: [...ROW, 'conferenceId', 'userId', 'schoolId', 'assignedAt', 'hidden'],
		redacted: ['experience', 'motivation', 'requests']
	},
	Teammember: { visible: [...ROW, 'conferenceId', 'userId', 'role'] },
	Teamfunction: { visible: [...ROW, 'teamMemberId', 'committeeId', 'roleId', 'kind'] },
	// --- Announcements --------------------------------------------------------------------------
	// What the team tells an audience is about the conference, not about a person. How many it
	// reaches and how many read it are counts by attributes an assistant does not see.
	Announcement: {
		visible: [
			...ROW,
			'conferenceId',
			'title',
			'body',
			'signature',
			'importance',
			'pinned',
			'status',
			'state',
			'publishAt',
			'visibleUntil',
			'editedAt',
			'notifyByMail',
			'mailIncludesText',
			'mailSince',
			'mailRevision',
			'releaseAnnounced',
			'authorId',
			'publishedById'
		],
		aggregate: ['recipientCount', 'readCount']
	},
	Announcementaudience: {
		visible: [
			'id',
			'createdAt',
			'search_distance',
			'announcementId',
			'kind',
			'committeeId',
			'roleId',
			'surveyOptionId',
			'teamRole'
		]
	},
	Announcementattachment: {
		visible: ['id', 'createdAt', 'search_distance', 'announcementId', 'fileId', 'position']
	},
	AnnouncementAudienceCounts: {
		aggregate: ['total', 'delegates', 'singleParticipants', 'supervisors', 'waitingList', 'team']
	},
	// an assistant takes no part in a conference, so its feed is empty; classified all the same
	AnnouncementFeedItem: {
		visible: [
			'id',
			'title',
			'body',
			'signature',
			'importance',
			'pinned',
			'publishAt',
			'editedAt',
			'read'
		]
	},
	AnnouncementFeedAttachment: { visible: ['id', 'fileName', 'mimeType', 'size', 'url'] },
	// --- Chats ----------------------------------------------------------------------------------
	// What people write each other is theirs: an assistant sees that chats exist, never a word.
	Chat: {
		visible: [
			...ROW,
			'conferenceId',
			'kind',
			'inbox',
			'committeeId',
			'roleId',
			'delegationId',
			'participantId',
			'otherParticipantId',
			'lastMessageAt',
			'lastParticipantMessageAt',
			'teamReadAt',
			'teamStatus',
			'teamStatusAt',
			'teamStatusById',
			'teamAcknowledgement',
			'teamArchivedAt',
			'archived',
			'underReview',
			'unreadCount',
			'muted',
			'side',
			'blockedByMe',
			'writeRefusal',
			'trustedUserId'
		],
		redacted: ['lastMessagePreview', 'trustedPersonName', 'teamStatusByName']
	},
	ChatCounts: { visible: ['unread', 'unreadInTeam', 'reported', 'latestUnreadChatIds'] },
	ChatContact: {
		visible: [
			'participantId',
			'roleId',
			'roleKind',
			'nationAlpha3Code',
			'nationAlpha2Code',
			'roleName',
			'roleAbbreviation',
			'roleIcon',
			'committeeId',
			'committeeAbbreviation',
			'committeeName',
			'ordinal',
			'userId'
		],
		// A sanction against a person.
		redacted: ['suspended']
	},
	ChatPerson: { visible: ['participantId', 'userId', 'earlierReports'], redacted: ['name'] },
	ChatInboxOption: {
		visible: [
			'inbox',
			'committeeId',
			'committeeAbbreviation',
			'committeeName',
			'roleId',
			'roleName',
			'roleIcon',
			'trustedPersonId',
			'chatId'
		],
		redacted: ['personName']
	},
	ChatGroupOption: {
		visible: [
			'kind',
			'committeeId',
			'committeeAbbreviation',
			'committeeName',
			'roleId',
			'roleName',
			'roleIcon',
			'asTeam',
			'chatId'
		]
	},
	// The message service's terms: the app's text, about nobody.
	MessagingTerms: {
		visible: ['id', 'version', 'revision', 'locale', 'contentHash', 'intro']
	},
	MessagingTermsSection: {
		visible: ['id', 'key', 'icon', 'title', 'summary', 'paragraphs', 'callout']
	},
	MessagingTermsConfirmation: { visible: ['id', 'key', 'text'] },
	// Somebody's own notification choices; an assistant is refused them (`assertOwnNotifications`).
	// Nothing here is about a person: a conference, an inbox, two switches.
	ConferenceNotificationSettings: {
		visible: ['id', 'conferenceId', 'conferenceTitle', 'slackWorkspaceName', 'canFollowAgendaItems']
	},
	// Agenda items somebody follows, and their webhooks: their own, refused to an assistant too
	// (`assertCanFollowIn`, `assertOwnWebhooks`). A webhook's name, address and the target's answer
	// are the person's own words and may hold secrets (a query string), so they stay redacted.
	FollowableAgendaItem: {
		visible: [
			'id',
			'title',
			'committeeId',
			'committeeAbbreviation',
			'committeeName',
			'ownCommittee',
			'following',
			'email',
			'slack',
			'digest',
			'webhookId'
		]
	},
	// How changes on papers somebody reviewed reach them: their own, refused to an assistant too
	// (`assertOwnNotifications`).
	ReviewedPaperSetting: {
		visible: ['userId', 'email', 'slack', 'digest', 'webhookId', 'applies']
	},
	NotificationWebhook: {
		visible: ['id', 'kind', 'disabledAt', 'retryAfter', 'lastFiredAt', 'lastStatus'],
		redacted: ['name', 'url', 'disabledReason']
	},
	WebhookTestResult: {
		visible: ['status', 'outcome'],
		redacted: ['sessionUrl', 'message']
	},
	NotificationSetting: {
		visible: [
			'id',
			'topic',
			'teamFunctionId',
			'functionKind',
			'committeeAbbreviation',
			'committeeName',
			'roleName',
			'email',
			'slack',
			'digest'
		]
	},
	// When somebody is told and their summary: their own settings, refused to an assistant too.
	NotificationSchedule: {
		visible: [
			'id',
			'delayMinutes',
			'cooldownMinutes',
			'digestIntervalDays',
			'digestHour',
			'digestEmail',
			'digestSlack',
			'lastDigestAt'
		]
	},
	// A workspace by name; its bot token is no field of the schema at all.
	// Scanner logins are their owner's, and no assistant gets any (`scannerAccessPermissions`).
	ScannerAccess: {
		visible: ['id', 'lastUsedAt', 'expiresAt'],
		redacted: ['name', 'username']
	},
	MyScanners: { visible: ['allowed'] },
	AiAssistantConference: { visible: ['canSwitch', 'conferenceId', 'teamRoles'] },
	NewScannerAccess: { visible: ['id'], redacted: ['name', 'username', 'password'] },
	// Pages a scanner delivered that came to nobody: their owner's, and no assistant gets any
	// (`unassignedScanPermissions`). The pages are other people's documents.
	MyUnassignedScans: { visible: ['total'] },
	UnassignedScan: {
		visible: ['id', 'createdAt', 'expiresAt', 'page', 'reason', 'mimeType', 'size'],
		redacted: ['scanner', 'fileName', 'conferenceTitle', 'url']
	},
	// GDPR data exports are for system admins only, never an assistant (FORBIDDEN over MCP); should
	// that change, who asked stays a person's name.
	PersonalDataExport: {
		visible: ['id', 'createdAt', 'locale', 'status', 'finishedAt', 'expiresAt', 'downloadedAt'],
		redacted: ['requestedByName']
	},
	SlackWorkspaceInfo: { visible: ['id', 'name', 'slackTeamName', 'conferenceCount'] },
	Chatmessage: {
		visible: [
			'id',
			'createdAt',
			'search_distance',
			'chatId',
			'fromTeam',
			'mine',
			'paperId',
			'authorParticipantId',
			'teamAuthorUserId',
			'hiddenAt',
			'hiddenById',
			'hiddenReportId'
		],
		redacted: ['body', 'authorName', 'hiddenReason', 'hiddenByName']
	},
	// What participant care hid of a reported chat: the record of its case, never a word of it.
	HiddenChatMessage: {
		visible: ['id', 'createdAt', 'authorParticipantId', 'hiddenAt'],
		redacted: ['body', 'authorName', 'hiddenReason', 'hiddenByName']
	},
	Chatreport: {
		visible: [
			...ROW,
			'conferenceId',
			'chatId',
			'status',
			'resolvedAt',
			'resolvedById',
			'reporterUserId',
			'reporterParticipantId'
		],
		redacted: ['reason', 'reporterName', 'resolutionNote', 'resolvedByName']
	},
	Teammemberinvitation: {
		visible: [
			...ROW,
			'conferenceId',
			'role',
			'expiresAt',
			'usedAt',
			'revokedAt',
			'invitedById',
			'acceptedById',
			'userExists'
		],
		redacted: ['email', 'token']
	},
	Possibleduplicate: {
		// `reasons` names the kinds of signals the accounts share (`name`, `birthday`, …), not values.
		visible: [
			...ROW,
			'userId',
			'candidateId',
			'score',
			'reasons',
			'status',
			'inferred',
			'decidedById',
			'decidedAt'
		]
	},
	PossibleDuplicateAttendance: { visible: ['conferenceId', 'title', 'role', 'startConference'] },
	Searchhistory: {
		visible: [...ROW, 'conferenceId', 'userId', 'originId', 'resultId'],
		// What was searched for, typically a name.
		redacted: ['label']
	},
	Surveyanswer: {
		visible: [...ROW, 'conferenceParticipantId', 'questionId', 'optionId']
	},
	Paymenttransaction: {
		visible: [
			...ROW,
			'payerParticipantId',
			'amount',
			'recievedAt',
			'transferReportedAt',
			'discardedAt'
		]
	},
	// what the bank payment sync matched: amounts and dates; the sender and the purpose name people
	Banktransfer: {
		visible: [...ROW, 'externalId', 'paymentTransactionId', 'amount', 'bookedAt', 'result'],
		redacted: ['counterparty', 'purpose']
	},
	Userreferenceinpaymenttransaction: {
		visible: [...ROW, 'conferenceParticipantId', 'paymentTransactionId']
	},
	Nametagopening: { visible: [...ROW, 'conferenceParticipantId', 'openedAt'] },
	Attendanceentry: {
		visible: [
			...ROW,
			'conferenceParticipantId',
			'sessionId',
			'recordedById',
			'timestamp',
			'checkPassed'
		]
	},

	// --- Assignment -----------------------------------------------------------------------------
	Assignmentreview: {
		visible: [
			...ROW,
			'conferenceId',
			'delegationId',
			'singleParticipantId',
			'evaluation',
			'flagged',
			'disqualified',
			'required',
			'prioritizedRoleId'
		],
		redacted: ['note']
	},
	Assignmentsinglerole: { visible: [...ROW, 'roleId', 'singleParticipantId'] },
	Assignmentunit: {
		visible: [...ROW, 'conferenceId', 'roleId', 'sourceDelegationId', 'sourceSingleParticipantId']
	},
	Assignmentunitmember: { visible: [...ROW, 'delegationMemberId', 'unitId'] },
	Assignmentweights: {
		visible: [
			...ROW,
			'conferenceId',
			'experienceEffect',
			'experienceModifier',
			'markBonus',
			'markEffect',
			'nullRating',
			'ratingFactor'
		]
	},
	Roleapplication: { visible: [...ROW, 'delegationId', 'roleId', 'rank'] },
	SightingDeck: { visible: ['index', 'overallRated', 'overallTotal', 'start', 'total'] },
	SightingDeckCounts: { visible: ['disqualified', 'flagged', 'rated', 'unrated'] },
	SightingDeckEntry: { visible: ['id', 'kind', 'required', 'school', 'size', 'status'] },
	SightingNameMatch: { visible: ['id'] },
	SightingSchool: { visible: ['applications', 'city', 'people', 'school', 'schoolId'] },
	CollectiveGroup: {
		visible: ['key', 'singleParticipantIds', 'size', 'supervisorId']
	},
	CollectiveGroupMember: { visible: ['delegationId', 'delegationMemberId'] },
	CollectiveGroupSchool: { visible: ['id', 'isForeignSchool', 'name'] },
	SchoolApplicants: { visible: ['singleParticipantIds', 'size'] },
	SeatPlanningAssignedRole: { visible: ['memberCount', 'nationAlpha3Code', 'roleId'] },
	SeatPlanningCommitteeSeat: {
		visible: ['committeeId', 'nationAlpha3Code'],
		redacted: ['memberNames']
	},

	// --- The conference and its content ---------------------------------------------------------
	Conference: {
		// The organizer's own data is not a person's, except where it can name one: the account
		// holder and the postal addressee may be the treasurer, and the account theirs.
		redacted: ['bankAccountHolder', 'iban', 'bic', 'postalName'],
		visible: [
			...ROW,
			'applicationDeadline',
			'assignmentReleased',
			'assignmentReleasedAt',
			'bankName',
			'certificateFileId',
			'contractFileId',
			'currency',
			'documentLayouts',
			'emailsPerSecond',
			'emblemFileId',
			'endConference',
			'feeAmount',
			'guardianConsentFileId',
			'guidePublished',
			'imageFileId',
			'isOpenPaperSubmission',
			'language',
			'linkToPaperInbox',
			'linkToPreparationGuide',
			'linkToServicesPage',
			'linkToTeamWiki',
			'location',
			'logoFileId',
			'longTitle',
			'maxCollectiveGroupSize',
			'maxForeignGuaranteedSeatsPercent',
			'maxGuaranteedSeatsPerForeignSchool',
			'mcpEnabled',
			'messagingEnabled',
			'groupChatsEnabled',
			'mediaConsentFileId',
			'nametagBinCount',
			'nationPositionPapers',
			'nationWorkingPapers',
			'nsaIntroductionPapers',
			'nsaPositionPapers',
			'nsaWorkingPapers',
			'participantMaxAge',
			'participantMinAge',
			'paymentDeadline',
			'postalApartment',
			'postalCity',
			'postalCountry',
			'postalDeadline',
			'postalLostAfterDays',
			'postalStreet',
			'postalZip',
			'qrCorporateDesign',
			'registrationDeadlineGracePeriodMinutes',
			'reviewFeedbackSurvey',
			'seriesId',
			'showCalendar',
			'startConference',
			'state',
			'supervisorMinAge',
			'termsAndConditionsFileId',
			'timezone',
			'title',
			'totalParticipants',
			'totalSeats',
			'unlockPayments',
			'unlockPostals',
			'waitingListLength',
			'website'
		]
	},
	// --- Preparation guide (`docs/plans/guide.md`): the team's texts about the conference, never
	// about people; who edited is an id.
	Conferenceseries: { visible: [...ROW, 'abbreviation', 'name'] },
	ConferenceFeatureContent: { visible: ['hasAgendaItem', 'hasCalendarDay', 'hasPublishedGuide'] },
	Guidepage: {
		visible: [
			...ROW,
			'agendaItemId',
			'committeeId',
			'conferenceId',
			'content',
			'draftUpdatedAt',
			'draftUpdatedById',
			'kind',
			'publishedConferenceId',
			'publishedScope',
			'publishedSeriesId',
			'publishedVersionId',
			'publishedYear',
			'scope',
			'seriesId',
			'title',
			'usedInSidebars',
			'year'
		]
	},
	Guidepageversion: {
		visible: [
			'id',
			'createdAt',
			'search_distance',
			'conferenceId',
			'content',
			'number',
			'pageId',
			'pdfFileId',
			'pdfUrl',
			'publishedById',
			'scope',
			'seriesId',
			'title',
			'year'
		]
	},
	Guidepagefile: { visible: ['id', 'createdAt', 'search_distance', 'fileId', 'pageId'] },
	Guideoutline: {
		visible: [
			...ROW,
			'conferenceId',
			'draft',
			'draftUpdatedAt',
			'draftUpdatedById',
			'published',
			'publishedAt',
			'publishedById'
		]
	},
	Guideoutlineversion: {
		visible: [
			'id',
			'createdAt',
			'search_distance',
			'number',
			'outline',
			'outlineId',
			'publishedById'
		]
	},
	GuideMarkdown: { visible: ['markdown', 'omittedBlocks'] },
	AgendaItemCommitteeText: {
		visible: [
			'markdown',
			'omittedBlocks',
			'pageId',
			'pdfUrl',
			'publishedAt',
			'title',
			'versionNumber'
		]
	},
	GuideConferenceTitle: { visible: ['id', 'title'] },
	GuidePagePublishPreview: {
		visible: ['firstPublish', 'scope', 'scopeChanges', 'textChanges', 'titleChanges']
	},
	GuideFileUrl: { visible: ['fileId', 'fileName', 'url'] },
	ImportedGuideFile: { visible: ['fileName', 'id', 'mimeType', 'size'] },
	GuideView: { visible: ['preview'] },
	GuideSectionView: { visible: ['key', 'title'] },
	GuideEntryView: { visible: ['indent', 'key', 'pageId', 'title'] },
	GuideHeadingView: { visible: ['anchor', 'level', 'text'] },
	GuideReaderPage: {
		visible: ['content', 'entryKey', 'pageId', 'pdfUrl', 'sectionTitle', 'title', 'updatedAt']
	},
	GuideOutlineDraftChange: { visible: ['draft', 'draftUpdatedAt', 'sectionId'] },
	GuideReaderGroupView: { visible: ['roleId', 'roleName', 'type'] },
	GuideVisibilityRow: { visible: ['cells', 'key', 'kind', 'sectionId', 'title'] },
	GuideMatrixPage: { visible: ['id', 'state', 'title'] },
	GuideMatrixCell: {
		visible: ['agendaItemId', 'committeeId', 'kind', 'pageId', 'state', 'title']
	},
	GuideMatrixRow: { visible: ['key', 'kind', 'label', 'number'] },
	GuideMatrixCommittee: { visible: ['abbreviation', 'id', 'name', 'published', 'total'] },
	GuideCommitteeMatrixView: { visible: ['hasTemplate'] },
	GuidePendingPage: { visible: ['id', 'kind', 'state', 'title'] },
	GuidePendingChanges: { visible: ['sidebarChanged', 'sidebarPublished'] },
	GuidePublishedChanges: { visible: ['publishedPageIds', 'sidebarPublished'] },
	Committee: {
		visible: [
			...ROW,
			'abbreviation',
			'conferenceId',
			'name',
			'numOfSeatsPerDelegation',
			'regionalBaseline',
			'regionalBaselineTargets',
			'resolutionHeadline'
		]
	},
	Committeeagendaitem: {
		visible: [...ROW, 'committeeId', 'discussionPoints', 'reviewHelpStatus', 'teaserText', 'title']
	},
	Conferencerole: {
		visible: [
			...ROW,
			'abbreviation',
			'conferenceId',
			'description',
			'icon',
			'kind',
			'name',
			'nationAlpha3Code',
			'seatAmount'
		]
	},
	Nation: { visible: ['createdAt', 'updatedAt', 'search_distance', 'alpha2Code', 'alpha3Code'] },
	// Public World Bank figures about a country, nobody's data.
	CountryIndicator: { visible: ['id', 'alpha3Code', 'indicator', 'value', 'year'] },
	CountryComparisonIndicator: {
		visible: ['id', 'indicator', 'group', 'worldCount', 'worldMedian']
	},
	CountryStanding: {
		visible: [
			'id',
			'alpha3Code',
			'value',
			'year',
			'worldRank',
			'regionalGroup',
			'regionRank',
			'regionCount',
			'regionMedian'
		]
	},
	Calendarday: { visible: [...ROW, 'conferenceId', 'date', 'name'] },
	Calendarentry: {
		visible: [
			...ROW,
			'calendarDayId',
			'color',
			'description',
			'endTime',
			'icon',
			'name',
			'placeId',
			'room',
			'startTime'
		]
	},
	Calendartrack: { visible: [...ROW, 'conferenceId', 'description', 'name', 'sortOrder'] },
	Place: {
		visible: [
			...ROW,
			'address',
			'conferenceId',
			'directions',
			'info',
			'latitude',
			'longitude',
			'name',
			'sitePlanFileId',
			'websiteUrl'
		]
	},
	Surveyquestion: {
		visible: [
			...ROW,
			'conferenceId',
			'deadline',
			'description',
			'draft',
			'hidden',
			'showSelectionOnDashboard',
			'title',
			'unansweredCount'
		]
	},
	Surveyoption: {
		visible: [...ROW, 'countSurveyAnswers', 'description', 'questionId', 'title', 'upperLimit']
	},
	Attendancesession: {
		visible: [
			...ROW,
			'conferenceId',
			'createdById',
			'endedAt',
			'entryCount',
			'mode',
			'occasion',
			'showOnCertificate',
			'startedAt'
		]
	},
	Resolution: {
		visible: [
			...ROW,
			'committeeId',
			'conferenceId',
			'fileId',
			'title',
			'chasePaperId',
			'chaseSnapshotId'
		]
	},

	// --- The CHASE link -------------------------------------------------------------------------
	Instancelink: {
		visible: [...ROW, 'remoteUrl', 'lastEventAt', 'lastReconcileAt'],
		redacted: ['lastError']
	},
	// CHASE's presence records name people by their e-mail address.
	ChasePresence: { visible: ['conferenceId', 'exportedAt'] },
	ChasePresenceParticipant: { visible: ['kind', 'committeeId'], redacted: ['email'] },
	ChasePresenceRepresentation: {
		visible: ['id', 'type', 'alpha2Code', 'alpha3Code', 'icon', 'name']
	},
	ChasePresenceEvent: { visible: ['id', 'committeeId', 'present', 'type', 'timestamp'] },
	NsaCard: {
		visible: ['conferenceParticipantId', 'cardNumber', 'nsaIcon', 'nsaName'],
		redacted: ['givenName', 'familyName', 'code']
	},
	Storedfile: {
		// Every stored file an assistant reaches is a conference picture, template, site plan or
		// resolution; scans of somebody's documents are kept from it (`handledScans`).
		visible: [...ROW, 'fileName', 'key', 'mimeType', 'purpose', 'size', 'uploadedById', 'url'],
		// A capability to write the file, not something to read.
		redacted: ['uploadUrl']
	},
	NametagBin: {
		visible: [
			'fromLetter',
			'index',
			'letters',
			'nationParticipants',
			'otherParticipants',
			'participants',
			'toLetter'
		]
	},
	NametagBinGroup: {
		visible: [
			'icon',
			'nationAlpha2Code',
			'nationAlpha3Code',
			'participants',
			'roleName',
			'sortName'
		]
	},
	OwnNametagTable: { visible: ['fromLetter', 'index', 'others', 'toLetter'] },

	// --- Papers: the texts are the conference's work, their authors stay ids ---------------------
	Paper: {
		visible: [
			...ROW,
			'agendaItemId',
			'authorConferenceNumber',
			'authorParticipantId',
			'delegationId',
			'firstSubmittedAt',
			'status',
			'type'
		]
	},
	Paperversion: {
		visible: [
			'id',
			'createdAt',
			'search_distance',
			'content',
			'contentHash',
			'editedByTeam',
			'editedByUserId',
			'paperId',
			'status',
			'version'
		]
	},
	Paperreview: {
		visible: [
			'id',
			'anonymousAs',
			'createdAt',
			'search_distance',
			// The text with the reviewer's own names masked (`reviewNameMask.ts`), by the owner's
			// decision: names of others the reviewer typed (delegates, colleagues) stay in it. The
			// AI access manual says so.
			'maskedComments',
			'paperVersionId',
			'reviewerId',
			'statusAfter',
			'statusBefore',
			// why a review gave no feedback (an enum) and the paper that counts instead (an id)
			'noReviewReason',
			'duplicateOfPaperId',
			// null over MCP: only an author in person is asked (`inPersonRater`)
			'helpfulnessFeedback'
		],
		// What a reviewer wrote to a participant unmasked, and the name they signed with (may be a
		// person's).
		redacted: ['comments', 'anonymousName']
	},
	Paperreviewdraft: {
		// Only the caller's own drafts are readable (`paperReviewDraftPermissions.ts`): what the
		// assistant wrote about a paper, and what the reviewer changed in the app. `comments` stays
		// visible by the owner's decision, so the assistant reads its reviewer's draft back; the
		// reviewer may type anything there, personal data included. The AI access manual says so.
		visible: [
			...ROW,
			'comments',
			'lastEditedVia',
			'origin',
			'paperId',
			'paperVersionId',
			'reviewerId',
			'startedAt',
			'statusAfter',
			'noReviewReason',
			'duplicateOfPaperId'
		]
	},
	// Anonymous helpfulness ratings (`docs/architecture/review-feedback.md`): figures of groups
	// of at least three ratings; the spread between reviewers names nobody.
	ReviewFeedbackStatistics: {
		visible: [
			'average',
			'count',
			'distribution',
			'lowerQuartile',
			'median',
			'minCount',
			'rateableReviews',
			'ratedReviews',
			'shown',
			'standardDeviation',
			'upperQuartile'
		]
	},
	ReviewFeedbackGroup: {
		visible: ['average', 'count', 'distribution', 'label', 'shown']
	},
	ReviewFeedbackReviewerSpread: {
		visible: [
			'averageHistogram',
			'averageSpread',
			'highestAverage',
			'lowestAverage',
			'minRatings',
			'minReviewers',
			'reviewerEffect',
			'reviewers',
			'shown'
		]
	},
	ReviewFeedbackTagCount: {
		visible: ['count', 'tag']
	},
	ReviewDraftInProgress: {
		// Another reviewer's draft: which paper, whose (an id) and since when, to the hour. The
		// reviewer's name is theirs.
		visible: ['paperId', 'reviewerId', 'startedAt', 'lastChangedAt'],
		redacted: ['reviewerGivenName', 'reviewerFamilyName']
	},
	PaperReviewDraftSave: {
		visible: ['paperVersion', 'updatedAt']
	},
	SavedPaperReviewDraft: {
		// The quotes are the paper's words, which `Paperversion.content` shows as well.
		visible: ['draftId', 'link', 'paperVersion', 'unmatchedQuotes']
	},
	Reviewersnippet: {
		// The caller's own text blocks; an assistant reaches only those they let AI assistants read
		// (`aiReadable`, `registerReviewerSnippetAbilities`), so their text is theirs to give it,
		// as Markdown. The editor's JSON stays out: the Markdown says the same.
		visible: [...ROW, 'name', 'userId', 'aiReadable', 'markdown'],
		redacted: ['content']
	},
	ReviewerStat: {
		// A code name made up per reviewer, not their name.
		visible: ['anonymizedName', 'firstReviews', 'isCurrentUser', 'totalReviews']
	},
	MyReviewStats: { visible: ['firstReviews', 'followUpReviews', 'totalReviews'] },
	ReviewedPaper: {
		// A paper the caller reviewed: its id, their own last verdict and when, and since when a new
		// version waits; nothing about the people.
		visible: ['paperId', 'myLastVerdict', 'myLastReviewedAt', 'waitingSince']
	},
	CreatePaperReviewResult: { visible: ['pieceUnlocked', 'reviewId', 'showReviewedPapersHint'] },
	FlagCollectionStats: {
		visible: ['completedFlags', 'foundPieces', 'totalFlags', 'totalPieces', 'unlockedPieces']
	},
	FlagPiece: {
		visible: ['agendaItemId', 'agendaItemTitle', 'committeeAbbreviation', 'id', 'state']
	},
	FlagProgress: {
		visible: [
			'abbreviation',
			'alpha2Code',
			'alpha3Code',
			'icon',
			'foundPieces',
			'id',
			'isComplete',
			'name',
			'totalPieces',
			'type',
			'unlockedPieces'
		]
	},
	UnlockedPieceData: {
		visible: [
			'flagAlpha2Code',
			'flagAlpha3Code',
			'flagId',
			'flagName',
			'flagType',
			'icon',
			'foundCount',
			'isComplete',
			'pieceName',
			'totalCount'
		]
	},

	// --- Schools: the institution, never its contact person ---------------------------------------
	// A school's address is the institution's, so an assistant can look it up and fill it in. The
	// contact person and the team's notes may name people.
	School: {
		visible: [
			...ROW,
			'name',
			'street',
			'apartment',
			'zip',
			'city',
			'region',
			'country',
			'isForeignSchool',
			'website',
			'conferenceParticipationsCount'
		],
		redacted: ['contactName', 'contactEmail', 'contactPhone', 'notes']
	},
	ConferenceSchools: {
		visible: [
			'delegationCount',
			'delegationMembers',
			'school',
			'schoolId',
			'singleParticipants',
			'sumParticipants'
		]
	},
	SchoolConferenceMetrics: {
		visible: [
			'applied',
			'attended',
			'conferenceId',
			'conferenceTitle',
			'delegations',
			'fromWaitingList',
			'participants',
			'seated',
			'startConference',
			'supervisors',
			'waitingList'
		]
	},
	Schoolsuggestion: { visible: [...ROW, 'conferenceId', 'dismissed', 'key', 'similarity'] },
	Schoolsuggestionvariant: { visible: [...ROW, 'schoolId', 'suggestionId', 'sumParticipants'] },

	// --- Mails ----------------------------------------------------------------------------------
	Conferenceemailfooter: { visible: [...ROW, 'conferenceId', 'locale', 'text'] },
	Conferenceemailsetting: { visible: [...ROW, 'conferenceId', 'enabled', 'kind'] },
	Conferenceemailtext: {
		visible: [...ROW, 'body', 'conferenceId', 'heading', 'kind', 'locale', 'subject']
	},
	Emaillog: {
		visible: [
			...ROW,
			'attempts',
			'conferenceId',
			'kind',
			'sentAt',
			'sentById',
			'status',
			'subjectKey',
			'trigger',
			'userId'
		],
		// The address, and the mail server's answer, which tends to quote it.
		redacted: ['email', 'error']
	},
	EmailKindStats: { visible: ['failed', 'kind', 'sent', 'skipped'] },
	OpenEmailCount: { visible: ['kind', 'open'] },
	// A rendered mail greets its recipient by name.
	EmailPreview: { redacted: ['html', 'subject'] },
	EmailStatusResult: { visible: ['status'], redacted: ['email'] },
	PersonEmail: {
		visible: ['automatic', 'kind', 'lastAt', 'lastStatus', 'subjectKey'],
		// Names the student a supervisor is told about.
		redacted: ['detail']
	},
	SendPersonEmailResult: { visible: ['sent'], redacted: ['error'] },
	TeamKickoffCounts: { visible: ['failed', 'mailed', 'onSlack'] },

	// --- The MCP log --------------------------------------------------------------------------
	Mcpauditentry: {
		visible: [
			'id',
			'createdAt',
			'search_distance',
			'conferenceId',
			'userId',
			'clientId',
			'tool',
			'outcome',
			'durationMs'
		],
		// What an assistant sent, and the refusals quoting it: a refused query can hold a name.
		redacted: ['arguments', 'message']
	},

	// --- Lists and pages ------------------------------------------------------------------------
	UpdateAllConferenceParticipantsResponse: { visible: ['changed'] },
	// The team's tables (`dataTable/`): row ids and counts. A page's values and a group's value are
	// the rows' own columns, a family name among them, so they stay hidden.
	DataTablePage: { visible: ['hasMore', 'ids', 'total'], redacted: ['values'] },
	DataTableGroup: { aggregate: ['count'], redacted: ['value'] },
	// Saved views: who and where are ids; the name and the state are text people wrote, and a
	// filter in the state can hold a name.
	Tableview: {
		visible: [
			...ROW,
			'conferenceId',
			'createdById',
			'isDefault',
			'ownerUserId',
			'shared',
			'tableKey'
		],
		redacted: ['name', 'state']
	},
	Tableviewdefault: { visible: [...ROW, 'conferenceId', 'tableKey', 'userId', 'viewId'] },
	DelegationPreview: {
		visible: [
			'applied',
			'conferenceId',
			'conferenceTitle',
			'headDelegateSchoolId',
			'headDelegateSchoolName',
			'id',
			'memberCount',
			'schools'
		],
		redacted: ['entryCode', 'headDelegateFullName']
	},
	PreviewConferenceSupervisor: {
		visible: ['different_school', 'school_city', 'school_name'],
		redacted: ['family_name', 'given_name']
	},
	ScanLookupResult: {
		visible: [
			'checkPassed',
			'committeeAbbreviation',
			'didAttend',
			'found',
			'guardianConsent',
			'inConference',
			'isHeadDelegate',
			'isSupervisor',
			'isTeamMember',
			'isWaitingList',
			'issues',
			'mayRecordAnyway',
			'missingSurveyOptions',
			'nationAlpha2Code',
			'nationAlpha3Code',
			'nonStateActorIcon',
			'nonStateActorName',
			'paymentStatus',
			'singleRoleName',
			'termsAndConditions',
			'userId'
		],
		redacted: ['accessCardId', 'birthday', 'familyName', 'givenName']
	},

	// --- Statistics -----------------------------------------------------------------------------
	// Message counts: no text, author or chat; the API withholds 1–4 by inbox and committee
	StatisticsMaskedCount: { visible: ['count', 'fewerThanFive'] },
	StatisticsMessageCommitteeInbox: { visible: ['abbreviation', 'committeeId', 'name'] },
	StatisticsMessageDay: { visible: ['date', 'direct', 'groups', 'team'] },
	StatisticsMessageEdge: { visible: ['from', 'messages', 'to'] },
	StatisticsMessageHour: { visible: ['hour', 'messages', 'weekday'] },
	StatisticsMessageNode: {
		visible: ['abbreviation', 'icon', 'key', 'kind', 'name', 'received', 'sent']
	},
	StatisticsMessageReach: {
		visible: [
			'seated',
			'wroteAny',
			'wroteCommitteeGroup',
			'wroteDelegationGroup',
			'wroteDirect',
			'wroteRoleGroup',
			'wroteTeam'
		]
	},
	StatisticsMessageResponses: {
		visible: ['answered', 'archived', 'medianMinutes', 'unanswered', 'waiting']
	},
	StatisticsMessagesPerKindChats: {
		visible: ['committeeGroups', 'delegationGroups', 'direct', 'roleGroups', 'team', 'total']
	},
	StatisticsMessagesPerKindMessages: {
		visible: ['committeeGroups', 'delegationGroups', 'direct', 'roleGroups', 'team', 'total']
	},
	StatisticsResult: { visible: ['refreshedAt'] },
	StatisticsResultAddresses: {
		visible: ['atCountryCentre', 'country', 'lat', 'lng', 'zipPrefix'],
		aggregate: ['count']
	},
	StatisticsResultAgeCategoryBreakdown: { visible: ['categoryId', 'count'] },
	StatisticsResultAgeCategoryStats: {
		visible: ['average', 'categoryId', 'categoryName', 'categoryType', 'count']
	},
	StatisticsResultAgeCommitteeStats: {
		visible: ['abbreviation', 'average', 'committeeId', 'committeeName', 'count']
	},
	StatisticsResultAgeDistributionEntry: { visible: ['age', 'count'] },
	StatisticsResultAgeOverall: { visible: ['average', 'missingBirthdays', 'total'] },
	StatisticsResultCommitteeFillRate: {
		visible: [
			'abbreviation',
			'assignedSeats',
			'committeeId',
			'fillPercentage',
			'name',
			'totalSeats'
		]
	},
	StatisticsResultCountdowns: { visible: ['daysUntilConference', 'daysUntilEndRegistration'] },
	StatisticsResultNationality: { visible: ['count', 'country'] },
	StatisticsResultPaperStats: { visible: ['total', 'withReviews', 'withoutReviews'] },
	StatisticsResultPapersByCommittee: {
		visible: ['abbreviation', 'committeeId', 'count', 'name']
	},
	StatisticsResultPapersByStatus: {
		visible: ['accepted', 'changesRequested', 'draft', 'revised', 'submitted']
	},
	StatisticsResultPapersByType: {
		visible: ['introductionPaper', 'positionPaper', 'workingPaper']
	},
	StatisticsResultPostalPaymentProgress: {
		visible: [
			'bothComplete',
			'maxParticipants',
			'neitherComplete',
			'paymentDone',
			'paymentOnlyComplete',
			'paymentPending',
			'paymentPercentage',
			'paymentProblem',
			'postalDone',
			'postalOnlyComplete',
			'postalPending',
			'postalPercentage',
			'postalProblem'
		]
	},
	StatisticsResultRegistered: { visible: ['applied', 'notApplied', 'supervisors', 'total'] },
	StatisticsResultRegisteredDelegationMembers: { visible: ['applied', 'notApplied', 'total'] },
	StatisticsResultRegisteredDelegations: { visible: ['applied', 'notApplied', 'total'] },
	StatisticsResultRegisteredParticipantDietVariations: {
		aggregate: ['omnivore', 'vegan', 'vegetarian']
	},
	StatisticsResultRegisteredParticipantGenderVariations: {
		aggregate: ['diverse', 'female', 'male', 'noStatement']
	},
	StatisticsResultRegisteredSingleParticipants: { visible: ['applied', 'notApplied', 'total'] },
	StatisticsResultRegisteredSingleParticipantsByRole: {
		visible: ['applied', 'icon', 'notApplied', 'role', 'total']
	},
	StatisticsResultRegistrationTimeline: {
		visible: [
			'cumulativeDelegationMembers',
			'cumulativeDelegations',
			'cumulativeSingleParticipants',
			'cumulativeSupervisors',
			'date'
		]
	},
	StatisticsResultRoleBased: {
		visible: [
			'delegationMembersWithCommittee',
			'delegationMembersWithRole',
			'delegationMembersWithoutCommittee',
			'delegationMembersWithoutRole',
			'delegationsWithAssignment',
			'delegationsWithoutAssignment',
			'singleParticipantsWithRole',
			'singleParticipantsWithoutRole'
		]
	},
	// Delegations per role and wish place: counts about roles, never about a person.
	StatisticsResultRoleWishRank: { visible: ['count', 'granted', 'rank'] },
	StatisticsResultRoleWishes: {
		visible: ['granted', 'kind', 'name', 'nationAlpha3Code', 'roleId', 'total']
	},
	StatisticsResultRolePopularity: {
		visible: [
			'abbreviation',
			'applications',
			'firstChoice',
			'icon',
			'kind',
			'laterChoice',
			'name',
			'nationAlpha2Code',
			'nationAlpha3Code',
			'roleId',
			'secondChoice',
			'seats',
			'thirdChoice',
			'weightedPopularity'
		]
	},
	StatisticsResultSchool: { visible: ['people', 'school'] },
	StatisticsResultSeats: { visible: ['total'] },
	StatisticsResultSeatsOfKind: { visible: ['roles', 'seats'] },
	StatisticsResultSupervisorStats: {
		visible: [
			'accepted',
			'acceptedAndNotPresent',
			'acceptedAndPresent',
			'doesNotPlanAttendance',
			'plansAttendance',
			'rejected',
			'rejectedAndNotPresent',
			'rejectedAndPresent',
			'total'
		]
	},
	StatisticsResultWaitingList: {
		visible: ['assigned', 'hidden', 'total', 'unassigned', 'visible']
	},
	StatisticsResultPostalShipments: {
		visible: [
			'arrived',
			'arrivedAfterReport',
			'arrivedWithoutReport',
			'expected',
			'inTransit',
			'lostAfterDays',
			'medianTransitDays',
			'notSent',
			'possiblyLost',
			'reportedBySupervisor'
		]
	},
	StatisticsResultPostalShipmentDay: { visible: ['arrived', 'date', 'sent'] },
	StatisticsResultPaymentTransfers: {
		visible: [
			'inTransitAmount',
			'inTransitCount',
			'inTransitPeople',
			'medianTransferDays',
			'overdueAfterDays',
			'overdueAmount',
			'overdueCount',
			'receivedAmount',
			'unreportedAmount',
			'unreportedCount'
		]
	},
	StatisticsResultPaymentTransferDay: { visible: ['date', 'received', 'reported'] },
	StatisticsResultTransitBucket: { visible: ['bucket', 'count'] },

	// --- Identity, sessions and secrets: nothing for an assistant ---------------------------------
	Certificate: { visible: ['sessions'], redacted: ['fullName', 'code'] },
	// minors are counted by age, which is redacted per person
	EntranceSummary: { visible: ['checkedIn', 'expected'], aggregate: ['minorsWithoutConsent'] },
	SignedCode: { redacted: ['code'] },
	InvitationLetterOptions: {
		visible: ['defaultLocale', 'assignmentReleased', 'defaultAddressSource']
	},
	InvitationLetterAddress: { visible: ['missing'], redacted: ['lines'] },
	// conference content, no person: the template and the text generated from conference data
	InvitationLetterTexts: { visible: ['kind', 'locale', 'template', 'generated'] },
	InvitationLetterPerson: {
		visible: ['userId', 'hasBirthday', 'role', 'ticked'],
		redacted: ['name']
	},
	SignedCodeKey: { visible: ['kid', 'publicKey'] },
	JWK: { visible: ['alg', 'e', 'kty', 'n', 'use'] },
	// Somebody's login at the identity provider. Its queries and mutations refuse an assistant
	// (`assertCanManageAccount`); should one get through, nothing about the person reaches it.
	Accountaction: {
		visible: [
			'id',
			'createdAt',
			'search_distance',
			'conferenceId',
			'userId',
			'actorId',
			'kind',
			'complete'
		],
		redacted: ['detail', 'reason']
	},
	ManagedAccount: {
		visible: ['configured'],
		redacted: [
			'username',
			'email',
			'hasPassword',
			'temporaryPasswords',
			'isSuspended',
			'lastSignInAt',
			'createdAt',
			'identities',
			'ssoIdentities'
		]
	},
	AccountFactor: {
		redacted: ['id', 'type', 'name', 'agent', 'createdAt', 'lastUsedAt', 'remainingCodes']
	},
	AccountSignIn: { redacted: ['id', 'key', 'at', 'success', 'device'] },
	AccountActionResult: {
		visible: ['complete', 'mailSent', 'resetLinkSent'],
		redacted: ['mailError', 'temporaryPassword']
	},
	ImpersonationStatus: { visible: ['isImpersonating'] },
	ImpersonationUser: {
		visible: ['sub'],
		redacted: ['email', 'family_name', 'given_name', 'preferred_username']
	},
	OfflineUser: {
		visible: ['sub'],
		redacted: [
			'email',
			'family_name',
			'given_name',
			'hasPassword',
			'locale',
			'mfaVerificationFactors',
			'phone',
			'preferred_username',
			'socialIdentities'
		]
	},
	OfflineUserSsoIdentity: { redacted: ['identityId', 'issuer'] },
	CreatedInvitation: {
		visible: ['addedDirectly', 'expiresAt', 'id', 'role'],
		redacted: ['email', 'token']
	},
	InvitationError: { redacted: ['email', 'error'] },
	RegeneratedInvitation: { visible: ['expiresAt'], redacted: ['token'] },

	// --- Root fields returning plain values -----------------------------------------------------
	Query: {
		visible: [
			'announcementsCount',
			'assignmentReviewsCount',
			'attendanceEntriesCount',
			'bankTransfersCount',
			'canImpersonateUser',
			'canManageAccount',
			'canUpdateSchool',
			'certificateHoldersCount',
			'chatsCount',
			'committeeAgendaItemsCount',
			'conferenceParticipantsCount',
			'conferenceSupervisorsCount',
			'delegationMembersCount',
			'delegationsCount',
			'emailLogsCount',
			'logoutUrl',
			'mcpAuditEntriesCount',
			'mcpServerUrl',
			'myOIDCRoles',
			'mySlackConnection',
			'papersCount',
			'possibleDuplicatesCount',
			'schoolSuggestionsCount',
			'singleParticipantsCount',
			'supervisorSignupOpen',
			'surveyAnswersCount',
			'teamMembersCount',
			'waitingListEntriesCount'
		]
	}
};

const lookup = new Map<string, FieldClass>();
for (const [typeName, classes] of Object.entries(FIELDS)) {
	for (const fieldClass of ['visible', 'aggregate', 'redacted'] as const) {
		for (const field of classes[fieldClass] ?? []) {
			lookup.set(`${typeName}.${field}`, fieldClass);
		}
	}
}

/**
 * How a leaf field may reach an assistant; `undefined` for a field nobody classified, which the
 * caller treats as redacted.
 */
export function fieldClassOf({ typeName, fieldName }: { typeName: string; fieldName: string }) {
	return lookup.get(`${typeName}.${fieldName}`);
}

/** How a leaf field may reach an assistant: `fieldClassOf`, redacted when unclassified. */
export function classifyField({
	typeName,
	fieldName
}: {
	typeName: string;
	fieldName: string;
}): FieldClass {
	return fieldClassOf({ typeName, fieldName }) ?? 'redacted';
}

/** Every classified field, as `Type.field`, for the coverage test. */
export function classifiedFields() {
	return [...lookup.keys()];
}

/**
 * Free-form arguments (strings, JSON, input objects) of fields that are not rumble's `where`,
 * `orderBy` or `search`, which an assistant may pass. Every other one is refused: it could look a
 * person up by name, code or address. Plain ids, numbers, booleans, enums and dates are always
 * fine. Listed as `Type.field.argument`.
 */
export const ALLOWED_FREE_ARGUMENTS: ReadonlySet<string> = new Set([
	// School names are not personal.
	'Query.searchSchools.search',
	'Query.sightingSchools.search',
	// Cache busters.
	'Query.openEmailCounts.revision',
	'Query.personEmails.revision',
	// Workflow states of the sighting.
	'Query.sightingDeck.status',
	'Query.sightingEntries.status'
]);
