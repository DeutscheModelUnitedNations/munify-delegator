// This file is auto-generated. Do not edit manually.
// @generated
/* eslint-disable */
// biome-ignore-all lint: This file is auto-generated
// biome-ignore-all assist: This file is auto-generated
// biome-ignore-all syntax: This file is auto-generated
import { urqlClient } from "../client";
import { Client as UrqlClient, fetchExchange } from '@urql/core';
import { cacheExchange } from '@urql/exchange-graphcache';
import { schema } from './schema.js';
import { ExportedClient, makeMutation, makeSubscription, makeQuery, ResettableClient, rumbleExchange } from '@m1212e/rumble/client';

export type AccountAction = {
  id: ID,
  createdAt: DateTime,
  conferenceId: ID,
  userId: ID,
  actorId: ID | null,
  kind: AccountActionKindEnum,
  detail: String | null,
  complete: Boolean,
  reason: String,
  /**
   * Get the conference related to this accountAction
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the user related to this accountAction
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the actor related to this accountAction
   */
  actor: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null
};

export type ID = string;

export type String = string;

export type Boolean = boolean;

export type AccountActionKindEnum = "PASSWORD_RESET" | "RESET_LINK_SENT" | "FACTOR_REMOVED" | "IDENTITY_UNLINKED" | "SUSPENDED" | "UNSUSPENDED" | "SIGNED_OUT";

export type AccountActionKindEnumWhereInputArgument = {
  eq?: AccountActionKindEnum | null | undefined,
  ne?: AccountActionKindEnum | null | undefined,
  in?: AccountActionKindEnum[] | null | undefined,
  notIn?: AccountActionKindEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AccountActionKindEnumWhereInputArgument[] | null | undefined,
  OR?: AccountActionKindEnumWhereInputArgument[] | null | undefined,
  NOT?: AccountActionKindEnumWhereInputArgument | null | undefined
};

export type AccountActionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  actorId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  detail?: SortingParameter | null | undefined,
  complete?: SortingParameter | null | undefined,
  reason?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AccountActionOrderInputArgument | null | undefined
};

export type AccountActionResult = {
  /**
   * False where the provider stopped halfway: what it changed is logged and a mail telling of it is attempted (mailSent), the rest is not done.
   */
  complete: Boolean,
  mailSent: Boolean,
  /**
   * Whether the reset used a link to choose a new password instead of a temporary password; mailSent says whether the mail with it went out.
   */
  resetLinkSent: Boolean,
  /**
   * Why the mail service did not send it.
   */
  mailError: String | null,
  /**
   * The new temporary password of a reset, answered this once to read out should the mail not arrive.
   */
  temporaryPassword: String | null
};

/**
 * A column of accountAction the search can look at
 */
export type AccountActionSearchFieldEnum = "id" | "conferenceId" | "userId" | "actorId" | "detail" | "reason";

/**
 * Finds rows similar to `term`, closest first
 */
export type AccountActionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AccountActionSearchFieldEnum[] | null | undefined
};

export type AccountActionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  actorId?: IDWhereInputArgument | null | undefined,
  kind?: AccountActionKindEnumWhereInputArgument | null | undefined,
  detail?: StringWhereInputArgument | null | undefined,
  complete?: BooleanWhereInputArgument | null | undefined,
  reason?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  actor?: UserWhereInputArgument | null | undefined,
  AND?: AccountActionWhereInputArgument[] | null | undefined,
  OR?: AccountActionWhereInputArgument[] | null | undefined,
  NOT?: AccountActionWhereInputArgument | null | undefined
};

/**
 * A second factor of the login: a passkey, an authenticator app or backup codes.
 */
export type AccountFactor = {
  id: ID,
  /**
   * Totp, WebAuthn (passkey), BackupCode, …
   */
  type: String,
  /**
   * A passkey's name.
   */
  name: String | null,
  /**
   * The browser it was added with.
   */
  agent: String | null,
  createdAt: DateTime | null,
  lastUsedAt: DateTime | null,
  /**
   * Backup codes not used yet.
   */
  remainingCodes: Int | null
};

export type Int = number;

/**
 * A sign-in attempt at the provider; where it came from is left out.
 */
export type AccountSignIn = {
  id: ID,
  /**
   * The provider's log key, e.g. Interaction.SignIn.Submit.
   */
  key: String,
  at: DateTime,
  success: Boolean,
  /**
   * Browser and system.
   */
  device: String | null
};

/**
 * A postal address, modeled after the OIDC `address` claim and schema.org's PostalAddress.
 */
export type Address = {
  streetAddress: String | null,
  locality: String | null,
  region: String | null,
  postalCode: String | null,
  countryCode: String | null
};

/**
 * Input counterpart of Address, validated and normalized with Google's libaddressinput metadata (offline). countryCode and streetAddress are required, the other fields depend on the country.
 */
export type AddressInput = {
  streetAddress: String,
  locality?: String | null | undefined,
  region?: String | null | undefined,
  postalCode?: String | null | undefined,
  countryCode: String
};

export type AdministrativeStatusEnum = "DONE" | "PROBLEM" | "PENDING" | "NEEDS_HUMAN_REVIEW";

export type AdministrativeStatusEnumWhereInputArgument = {
  eq?: AdministrativeStatusEnum | null | undefined,
  ne?: AdministrativeStatusEnum | null | undefined,
  in?: AdministrativeStatusEnum[] | null | undefined,
  notIn?: AdministrativeStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AdministrativeStatusEnumWhereInputArgument[] | null | undefined,
  OR?: AdministrativeStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: AdministrativeStatusEnumWhereInputArgument | null | undefined
};

/**
 * How someone's age on the first conference day misses the conference's range: `tooYoung`, a participant younger than `participantMinAge`; `tooOld`, one older than `participantMaxAge`, yet younger than `supervisorMinAge`; `shouldBeSupervisor`, one older than `participantMaxAge`, old enough to be a supervisor; `shouldNotBeSupervisor`, a supervisor younger than `supervisorMinAge`.
 */
export type AgeIssue = "tooYoung" | "tooOld" | "shouldBeSupervisor" | "shouldNotBeSupervisor";

/**
 * The caller's age does not fit the conference's range, and the limits it missed.
 */
export type AgeNotice = {
  issue: AgeIssue,
  /**
   * Their age on the first conference day.
   */
  age: Int,
  participantMinAge: Int | null,
  participantMaxAge: Int | null,
  supervisorMinAge: Int | null
};

export type AgeRole = "participant" | "supervisor";

/**
 * An agenda item's published committee text: the published version of its guide page, as Markdown.
 */
export type AgendaItemCommitteeText = {
  pageId: ID,
  title: String,
  versionNumber: Int,
  publishedAt: DateTime,
  /**
   * The text with the conference, committee and topics filled in. `{{Diskussionspunkte}}` stays: the points for discussion are the agenda item's `discussionPoints`.
   */
  markdown: String,
  /**
   * The rich blocks Markdown has no syntax for (callout, toggle, button, embed), left out of `markdown`.
   */
  omittedBlocks: String[],
  /**
   * A short-lived download link of the committee text PDF rendered on publishing.
   */
  pdfUrl: String | null
};

export type AgreementDetail = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceParticipantId: ID,
  field: AgreementFieldEnum,
  state: AgreementStateEnum,
  source: AgreementSourceEnum,
  /**
   * Get the participant related to this agreementDetail
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant
};

export type AgreementDetailOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  field?: SortingParameter | null | undefined,
  state?: SortingParameter | null | undefined,
  source?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AgreementDetailOrderInputArgument | null | undefined
};

/**
 * A column of agreementDetail the search can look at
 */
export type AgreementDetailSearchFieldEnum = "id" | "conferenceParticipantId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AgreementDetailSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AgreementDetailSearchFieldEnum[] | null | undefined
};

export type AgreementDetailWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  field?: AgreementFieldEnumWhereInputArgument | null | undefined,
  state?: AgreementStateEnumWhereInputArgument | null | undefined,
  source?: AgreementSourceEnumWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  AND?: AgreementDetailWhereInputArgument[] | null | undefined,
  OR?: AgreementDetailWhereInputArgument[] | null | undefined,
  NOT?: AgreementDetailWhereInputArgument | null | undefined
};

export type AgreementFieldEnum = "termsAccepted" | "termsPlaceDate" | "termsSignature" | "guardianPlaceDate" | "guardian1Name" | "guardian2Name" | "guardian1Signature" | "guardian2Signature" | "mediaPhoto" | "mediaVideo" | "mediaByDmun" | "mediaByOthers" | "mediaInternal" | "mediaDocumentation" | "mediaPapers" | "mediaPress" | "mediaWebsite" | "mediaSocial" | "mediaSearch" | "mediaAdvertising" | "mediaPlaceDate" | "mediaSignature" | "mediaGuardian1Name" | "mediaGuardian2Name" | "mediaGuardianPlaceDate" | "mediaGuardian1Signature" | "mediaGuardian2Signature";

export type AgreementFieldEnumWhereInputArgument = {
  eq?: AgreementFieldEnum | null | undefined,
  ne?: AgreementFieldEnum | null | undefined,
  in?: AgreementFieldEnum[] | null | undefined,
  notIn?: AgreementFieldEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AgreementFieldEnumWhereInputArgument[] | null | undefined,
  OR?: AgreementFieldEnumWhereInputArgument[] | null | undefined,
  NOT?: AgreementFieldEnumWhereInputArgument | null | undefined
};

export type AgreementSourceEnum = "SCAN" | "MANUAL";

export type AgreementSourceEnumWhereInputArgument = {
  eq?: AgreementSourceEnum | null | undefined,
  ne?: AgreementSourceEnum | null | undefined,
  in?: AgreementSourceEnum[] | null | undefined,
  notIn?: AgreementSourceEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AgreementSourceEnumWhereInputArgument[] | null | undefined,
  OR?: AgreementSourceEnumWhereInputArgument[] | null | undefined,
  NOT?: AgreementSourceEnumWhereInputArgument | null | undefined
};

export type AgreementStateEnum = "yes" | "no" | "unclear";

export type AgreementStateEnumWhereInputArgument = {
  eq?: AgreementStateEnum | null | undefined,
  ne?: AgreementStateEnum | null | undefined,
  in?: AgreementStateEnum[] | null | undefined,
  notIn?: AgreementStateEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AgreementStateEnumWhereInputArgument[] | null | undefined,
  OR?: AgreementStateEnumWhereInputArgument[] | null | undefined,
  NOT?: AgreementStateEnumWhereInputArgument | null | undefined
};

/**
 * A conference the caller's AI assistant is about: one they are on the team of, or any for a system admin. Read its title and whether it switched assistants on (`mcpEnabled`) from the conference itself.
 */
export type AiAssistantConference = {
  conferenceId: ID,
  /**
   * The caller's team roles there, which their assistant acts with; empty for a system admin off the team, who counts as holding every one.
   */
  teamRoles: TeamRoleEnum[],
  /**
   * Whether the caller may switch assistants there on or off (`setConferenceMcpEnabled`).
   */
  canSwitch: Boolean
};

export type Announcement = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  title: String,
  body: String,
  importance: AnnouncementImportanceEnum,
  pinned: Boolean,
  signature: String | null,
  status: AnnouncementStatusEnum,
  publishAt: DateTime | null,
  visibleUntil: DateTime | null,
  editedAt: DateTime | null,
  notifyByMail: Boolean,
  mailIncludesText: Boolean,
  mailSince: DateTime | null,
  mailRevision: Int,
  releaseAnnounced: Boolean,
  authorId: ID | null,
  publishedById: ID | null,
  /**
   * Get the conference related to this announcement
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the author related to this announcement
   */
  author: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null,
  /**
   * Get the publishedBy related to this announcement
   */
  publishedBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null,
  /**
   * Get the audiences related to this announcement
   */
  audiences: (p?: {
    where?: AnnouncementAudienceWhereInputArgument | null | undefined,
    orderBy?: AnnouncementAudienceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AnnouncementAudienceSearchInputArgument | null | undefined
  }) => AnnouncementAudience[],
  /**
   * Get the attachments related to this announcement
   */
  attachments: (p?: {
    where?: AnnouncementAttachmentWhereInputArgument | null | undefined,
    orderBy?: AnnouncementAttachmentOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AnnouncementAttachmentSearchInputArgument | null | undefined
  }) => AnnouncementAttachment[],
  /**
   * Where the announcement is in its life right now: `DRAFT`, `SCHEDULED` (published, its time not yet come), `PUBLISHED` (out), `EXPIRED` (past `visibleUntil`) or `ARCHIVED`.
   */
  state: String,
  /**
   * How many people its audience holds right now.
   */
  recipientCount: Int,
  /**
   * How many of them marked it as read.
   */
  readCount: Int
};

export type AnnouncementAttachment = {
  id: ID,
  createdAt: DateTime,
  announcementId: ID,
  fileId: ID,
  position: Int,
  /**
   * Get the announcement related to this announcementAttachment
   */
  announcement: (p?: {
    where?: AnnouncementWhereInputArgument | null | undefined,
    orderBy?: AnnouncementOrderInputArgument | null | undefined
  }) => Announcement,
  /**
   * Get the file related to this announcementAttachment
   */
  file: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile
};

export type AnnouncementAttachmentOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  announcementId?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  position?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AnnouncementAttachmentOrderInputArgument | null | undefined
};

/**
 * A column of announcementAttachment the search can look at
 */
export type AnnouncementAttachmentSearchFieldEnum = "id" | "announcementId" | "fileId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AnnouncementAttachmentSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AnnouncementAttachmentSearchFieldEnum[] | null | undefined
};

export type AnnouncementAttachmentWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  announcementId?: IDWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  position?: IntWhereInputArgument | null | undefined,
  announcement?: AnnouncementWhereInputArgument | null | undefined,
  file?: StoredFileWhereInputArgument | null | undefined,
  AND?: AnnouncementAttachmentWhereInputArgument[] | null | undefined,
  OR?: AnnouncementAttachmentWhereInputArgument[] | null | undefined,
  NOT?: AnnouncementAttachmentWhereInputArgument | null | undefined
};

export type AnnouncementAudience = {
  id: ID,
  createdAt: DateTime,
  announcementId: ID,
  kind: AnnouncementAudienceKindEnum,
  committeeId: ID | null,
  roleId: ID | null,
  surveyOptionId: ID | null,
  teamRole: TeamRoleEnum | null,
  /**
   * Get the announcement related to this announcementAudience
   */
  announcement: (p?: {
    where?: AnnouncementWhereInputArgument | null | undefined,
    orderBy?: AnnouncementOrderInputArgument | null | undefined
  }) => Announcement,
  /**
   * Get the committee related to this announcementAudience
   */
  committee: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined
  }) => Committee | null,
  /**
   * Get the role related to this announcementAudience
   */
  role: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null,
  /**
   * Get the surveyOption related to this announcementAudience
   */
  surveyOption: (p?: {
    where?: SurveyOptionWhereInputArgument | null | undefined,
    orderBy?: SurveyOptionOrderInputArgument | null | undefined
  }) => SurveyOption | null
};

/**
 * How many people an audience reaches, each counted once, by how they take part.
 */
export type AnnouncementAudienceCounts = {
  total: Int,
  delegates: Int,
  singleParticipants: Int,
  supervisors: Int,
  waitingList: Int,
  team: Int
};

/**
 * One block of an audience; whoever matches any block of an announcement reads it. `COMMITTEE`, `ROLE` and `SURVEY_OPTION` name what they are about, `TEAM` optionally one team role.
 */
export type AnnouncementAudienceInput = {
  kind: AnnouncementAudienceKindEnum,
  committeeId?: ID | null | undefined,
  roleId?: ID | null | undefined,
  surveyOptionId?: ID | null | undefined,
  teamRole?: TeamRoleEnum | null | undefined
};

export type AnnouncementAudienceKindEnum = "EVERYONE" | "DELEGATES" | "SINGLE_PARTICIPANTS" | "SUPERVISORS" | "APPLICANTS" | "SEATED" | "WAITING_LIST" | "TEAM" | "COMMITTEE" | "ROLE" | "SURVEY_OPTION" | "PAYMENT_OPEN" | "PAPERWORK_OPEN" | "MINORS" | "ADULTS";

export type AnnouncementAudienceKindEnumWhereInputArgument = {
  eq?: AnnouncementAudienceKindEnum | null | undefined,
  ne?: AnnouncementAudienceKindEnum | null | undefined,
  in?: AnnouncementAudienceKindEnum[] | null | undefined,
  notIn?: AnnouncementAudienceKindEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AnnouncementAudienceKindEnumWhereInputArgument[] | null | undefined,
  OR?: AnnouncementAudienceKindEnumWhereInputArgument[] | null | undefined,
  NOT?: AnnouncementAudienceKindEnumWhereInputArgument | null | undefined
};

export type AnnouncementAudienceOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  announcementId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  surveyOptionId?: SortingParameter | null | undefined,
  teamRole?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AnnouncementAudienceOrderInputArgument | null | undefined
};

/**
 * A column of announcementAudience the search can look at
 */
export type AnnouncementAudienceSearchFieldEnum = "id" | "announcementId" | "committeeId" | "roleId" | "surveyOptionId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AnnouncementAudienceSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AnnouncementAudienceSearchFieldEnum[] | null | undefined
};

export type AnnouncementAudienceWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  announcementId?: IDWhereInputArgument | null | undefined,
  kind?: AnnouncementAudienceKindEnumWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  surveyOptionId?: IDWhereInputArgument | null | undefined,
  teamRole?: TeamRoleEnumWhereInputArgument | null | undefined,
  announcement?: AnnouncementWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  role?: ConferenceRoleWhereInputArgument | null | undefined,
  surveyOption?: SurveyOptionWhereInputArgument | null | undefined,
  AND?: AnnouncementAudienceWhereInputArgument[] | null | undefined,
  OR?: AnnouncementAudienceWhereInputArgument[] | null | undefined,
  NOT?: AnnouncementAudienceWhereInputArgument | null | undefined
};

export type AnnouncementFeedAttachment = {
  id: ID,
  fileName: String | null,
  mimeType: String,
  size: Int,
  /**
   * The file straight from the bucket.
   */
  url: String
};

/**
 * An announcement as one of its readers gets it.
 */
export type AnnouncementFeedItem = {
  id: ID,
  title: String,
  /**
   * Markdown.
   */
  body: String,
  importance: AnnouncementImportanceEnum,
  pinned: Boolean,
  signature: String | null,
  publishAt: DateTime,
  /**
   * When its title or text last changed since it came out.
   */
  editedAt: DateTime | null,
  /**
   * Whether the caller marked it as read.
   */
  read: Boolean,
  attachments: () => AnnouncementFeedAttachment[]
};

export type AnnouncementImportanceEnum = "NORMAL" | "IMPORTANT" | "URGENT";

export type AnnouncementImportanceEnumWhereInputArgument = {
  eq?: AnnouncementImportanceEnum | null | undefined,
  ne?: AnnouncementImportanceEnum | null | undefined,
  in?: AnnouncementImportanceEnum[] | null | undefined,
  notIn?: AnnouncementImportanceEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AnnouncementImportanceEnumWhereInputArgument[] | null | undefined,
  OR?: AnnouncementImportanceEnumWhereInputArgument[] | null | undefined,
  NOT?: AnnouncementImportanceEnumWhereInputArgument | null | undefined
};

export type AnnouncementOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  body?: SortingParameter | null | undefined,
  importance?: SortingParameter | null | undefined,
  pinned?: SortingParameter | null | undefined,
  signature?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  publishAt?: SortingParameter | null | undefined,
  visibleUntil?: SortingParameter | null | undefined,
  editedAt?: SortingParameter | null | undefined,
  notifyByMail?: SortingParameter | null | undefined,
  mailIncludesText?: SortingParameter | null | undefined,
  mailSince?: SortingParameter | null | undefined,
  mailRevision?: SortingParameter | null | undefined,
  releaseAnnounced?: SortingParameter | null | undefined,
  authorId?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AnnouncementOrderInputArgument | null | undefined
};

/**
 * A column of announcement the search can look at
 */
export type AnnouncementSearchFieldEnum = "id" | "conferenceId" | "title" | "body" | "signature" | "authorId" | "publishedById";

/**
 * Finds rows similar to `term`, closest first
 */
export type AnnouncementSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AnnouncementSearchFieldEnum[] | null | undefined
};

export type AnnouncementStatusEnum = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type AnnouncementStatusEnumWhereInputArgument = {
  eq?: AnnouncementStatusEnum | null | undefined,
  ne?: AnnouncementStatusEnum | null | undefined,
  in?: AnnouncementStatusEnum[] | null | undefined,
  notIn?: AnnouncementStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AnnouncementStatusEnumWhereInputArgument[] | null | undefined,
  OR?: AnnouncementStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: AnnouncementStatusEnumWhereInputArgument | null | undefined
};

export type AnnouncementWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  body?: StringWhereInputArgument | null | undefined,
  importance?: AnnouncementImportanceEnumWhereInputArgument | null | undefined,
  pinned?: BooleanWhereInputArgument | null | undefined,
  signature?: StringWhereInputArgument | null | undefined,
  status?: AnnouncementStatusEnumWhereInputArgument | null | undefined,
  publishAt?: DateTimeWhereInputArgument | null | undefined,
  visibleUntil?: DateTimeWhereInputArgument | null | undefined,
  editedAt?: DateTimeWhereInputArgument | null | undefined,
  notifyByMail?: BooleanWhereInputArgument | null | undefined,
  mailIncludesText?: BooleanWhereInputArgument | null | undefined,
  mailSince?: DateTimeWhereInputArgument | null | undefined,
  mailRevision?: IntWhereInputArgument | null | undefined,
  releaseAnnounced?: BooleanWhereInputArgument | null | undefined,
  authorId?: IDWhereInputArgument | null | undefined,
  publishedById?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  author?: UserWhereInputArgument | null | undefined,
  publishedBy?: UserWhereInputArgument | null | undefined,
  audiences?: AnnouncementAudienceWhereInputArgument | null | undefined,
  attachments?: AnnouncementAttachmentWhereInputArgument | null | undefined,
  AND?: AnnouncementWhereInputArgument[] | null | undefined,
  OR?: AnnouncementWhereInputArgument[] | null | undefined,
  NOT?: AnnouncementWhereInputArgument | null | undefined
};

/**
 * A person of an application the plausibility checks find something about, which keeps the application from being sent. Says what is wrong, never the values.
 */
export type ApplicationBlocker = {
  userId: ID,
  /**
   * The person's given name; null when the caller may not read it.
   */
  givenName: PersonName | null,
  /**
   * The person's family name; null when the caller may not read it.
   */
  familyName: PersonName | null,
  /**
   * Their age on the first conference day misses the range for their role: a participant's issue for delegates and single participants, `shouldNotBeSupervisor` for supervisors.
   */
  ageIssue: AgeIssue | null,
  /**
   * The profile fields the account form refuses, in its order.
   */
  invalidFields: ProfileField[]
};

export type AssignmentExperienceEffectEnum = "WISHES_AND_SEATING" | "SEATING_ONLY";

export type AssignmentExperienceEffectEnumWhereInputArgument = {
  eq?: AssignmentExperienceEffectEnum | null | undefined,
  ne?: AssignmentExperienceEffectEnum | null | undefined,
  in?: AssignmentExperienceEffectEnum[] | null | undefined,
  notIn?: AssignmentExperienceEffectEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AssignmentExperienceEffectEnumWhereInputArgument[] | null | undefined,
  OR?: AssignmentExperienceEffectEnumWhereInputArgument[] | null | undefined,
  NOT?: AssignmentExperienceEffectEnumWhereInputArgument | null | undefined
};

export type AssignmentMarkEffectEnum = "WISHES_AND_SEATING" | "SEATING_ONLY";

export type AssignmentMarkEffectEnumWhereInputArgument = {
  eq?: AssignmentMarkEffectEnum | null | undefined,
  ne?: AssignmentMarkEffectEnum | null | undefined,
  in?: AssignmentMarkEffectEnum[] | null | undefined,
  notIn?: AssignmentMarkEffectEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AssignmentMarkEffectEnumWhereInputArgument[] | null | undefined,
  OR?: AssignmentMarkEffectEnumWhereInputArgument[] | null | undefined,
  NOT?: AssignmentMarkEffectEnumWhereInputArgument | null | undefined
};

export type AssignmentMoveInput = {
  delegationId?: ID | null | undefined,
  unitId?: ID | null | undefined,
  roleId?: ID | null | undefined
};

export type AssignmentReview = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  delegationId: ID | null,
  singleParticipantId: ID | null,
  evaluation: Float | null,
  flagged: Boolean,
  disqualified: Boolean,
  required: Boolean,
  prioritizedRoleId: ID | null,
  note: String | null,
  /**
   * Get the conference related to this assignmentReview
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the delegation related to this assignmentReview
   */
  delegation: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined
  }) => Delegation | null,
  /**
   * Get the singleParticipant related to this assignmentReview
   */
  singleParticipant: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined
  }) => SingleParticipant | null,
  /**
   * Get the prioritizedRole related to this assignmentReview
   */
  prioritizedRole: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null
};

export type Float = number;

export type AssignmentReviewOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  singleParticipantId?: SortingParameter | null | undefined,
  evaluation?: SortingParameter | null | undefined,
  flagged?: SortingParameter | null | undefined,
  disqualified?: SortingParameter | null | undefined,
  required?: SortingParameter | null | undefined,
  prioritizedRoleId?: SortingParameter | null | undefined,
  note?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AssignmentReviewOrderInputArgument | null | undefined
};

/**
 * A column of assignmentReview the search can look at
 */
export type AssignmentReviewSearchFieldEnum = "id" | "conferenceId" | "delegationId" | "singleParticipantId" | "prioritizedRoleId" | "note";

/**
 * Finds rows similar to `term`, closest first
 */
export type AssignmentReviewSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AssignmentReviewSearchFieldEnum[] | null | undefined
};

export type AssignmentReviewWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  singleParticipantId?: IDWhereInputArgument | null | undefined,
  evaluation?: FloatWhereInputArgument | null | undefined,
  flagged?: BooleanWhereInputArgument | null | undefined,
  disqualified?: BooleanWhereInputArgument | null | undefined,
  required?: BooleanWhereInputArgument | null | undefined,
  prioritizedRoleId?: IDWhereInputArgument | null | undefined,
  note?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  singleParticipant?: SingleParticipantWhereInputArgument | null | undefined,
  prioritizedRole?: ConferenceRoleWhereInputArgument | null | undefined,
  AND?: AssignmentReviewWhereInputArgument[] | null | undefined,
  OR?: AssignmentReviewWhereInputArgument[] | null | undefined,
  NOT?: AssignmentReviewWhereInputArgument | null | undefined
};

export type AssignmentSingleRole = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  singleParticipantId: ID,
  roleId: ID | null,
  /**
   * Get the singleParticipant related to this assignmentSingleRole
   */
  singleParticipant: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined
  }) => SingleParticipant,
  /**
   * Get the role related to this assignmentSingleRole
   */
  role: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null
};

export type AssignmentSingleRoleOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  singleParticipantId?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AssignmentSingleRoleOrderInputArgument | null | undefined
};

/**
 * A column of assignmentSingleRole the search can look at
 */
export type AssignmentSingleRoleSearchFieldEnum = "id" | "singleParticipantId" | "roleId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AssignmentSingleRoleSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AssignmentSingleRoleSearchFieldEnum[] | null | undefined
};

export type AssignmentSingleRoleWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  singleParticipantId?: IDWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  singleParticipant?: SingleParticipantWhereInputArgument | null | undefined,
  role?: ConferenceRoleWhereInputArgument | null | undefined,
  AND?: AssignmentSingleRoleWhereInputArgument[] | null | undefined,
  OR?: AssignmentSingleRoleWhereInputArgument[] | null | undefined,
  NOT?: AssignmentSingleRoleWhereInputArgument | null | undefined
};

export type AssignmentSplitPartInput = {
  memberIds: ID[]
};

export type AssignmentUnit = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  sourceDelegationId: ID | null,
  sourceSingleParticipantId: ID | null,
  roleId: ID | null,
  /**
   * Get the conference related to this assignmentUnit
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the sourceDelegation related to this assignmentUnit
   */
  sourceDelegation: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined
  }) => Delegation | null,
  /**
   * Get the sourceSingleParticipant related to this assignmentUnit
   */
  sourceSingleParticipant: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined
  }) => SingleParticipant | null,
  /**
   * Get the role related to this assignmentUnit
   */
  role: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null,
  /**
   * Get the members related to this assignmentUnit
   */
  members: (p?: {
    where?: AssignmentUnitMemberWhereInputArgument | null | undefined,
    orderBy?: AssignmentUnitMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentUnitMemberSearchInputArgument | null | undefined
  }) => AssignmentUnitMember[]
};

export type AssignmentUnitMember = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  unitId: ID,
  delegationMemberId: ID,
  /**
   * Get the conference related to this assignmentUnitMember
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the unit related to this assignmentUnitMember
   */
  unit: (p?: {
    where?: AssignmentUnitWhereInputArgument | null | undefined,
    orderBy?: AssignmentUnitOrderInputArgument | null | undefined
  }) => AssignmentUnit,
  /**
   * Get the delegationMember related to this assignmentUnitMember
   */
  delegationMember: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined
  }) => DelegationMember
};

export type AssignmentUnitMemberOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  unitId?: SortingParameter | null | undefined,
  delegationMemberId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AssignmentUnitMemberOrderInputArgument | null | undefined
};

/**
 * A column of assignmentUnitMember the search can look at
 */
export type AssignmentUnitMemberSearchFieldEnum = "id" | "unitId" | "delegationMemberId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AssignmentUnitMemberSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AssignmentUnitMemberSearchFieldEnum[] | null | undefined
};

export type AssignmentUnitMemberWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  unitId?: IDWhereInputArgument | null | undefined,
  delegationMemberId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  unit?: AssignmentUnitWhereInputArgument | null | undefined,
  delegationMember?: DelegationMemberWhereInputArgument | null | undefined,
  AND?: AssignmentUnitMemberWhereInputArgument[] | null | undefined,
  OR?: AssignmentUnitMemberWhereInputArgument[] | null | undefined,
  NOT?: AssignmentUnitMemberWhereInputArgument | null | undefined
};

export type AssignmentUnitOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  sourceDelegationId?: SortingParameter | null | undefined,
  sourceSingleParticipantId?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AssignmentUnitOrderInputArgument | null | undefined
};

/**
 * A column of assignmentUnit the search can look at
 */
export type AssignmentUnitSearchFieldEnum = "id" | "conferenceId" | "sourceDelegationId" | "sourceSingleParticipantId" | "roleId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AssignmentUnitSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AssignmentUnitSearchFieldEnum[] | null | undefined
};

export type AssignmentUnitWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  sourceDelegationId?: IDWhereInputArgument | null | undefined,
  sourceSingleParticipantId?: IDWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  sourceDelegation?: DelegationWhereInputArgument | null | undefined,
  sourceSingleParticipant?: SingleParticipantWhereInputArgument | null | undefined,
  role?: ConferenceRoleWhereInputArgument | null | undefined,
  members?: AssignmentUnitMemberWhereInputArgument | null | undefined,
  AND?: AssignmentUnitWhereInputArgument[] | null | undefined,
  OR?: AssignmentUnitWhereInputArgument[] | null | undefined,
  NOT?: AssignmentUnitWhereInputArgument | null | undefined
};

export type AssignmentWeight = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  nullRating: Float,
  ratingFactor: Float,
  markBonus: Float,
  markEffect: AssignmentMarkEffectEnum,
  experienceModifier: Float,
  experienceEffect: AssignmentExperienceEffectEnum,
  /**
   * Get the conference related to this assignmentWeight
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference
};

export type AssignmentWeightOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  nullRating?: SortingParameter | null | undefined,
  ratingFactor?: SortingParameter | null | undefined,
  markBonus?: SortingParameter | null | undefined,
  markEffect?: SortingParameter | null | undefined,
  experienceModifier?: SortingParameter | null | undefined,
  experienceEffect?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AssignmentWeightOrderInputArgument | null | undefined
};

/**
 * A column of assignmentWeights the search can look at
 */
export type AssignmentWeightSearchFieldEnum = "id" | "conferenceId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AssignmentWeightSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AssignmentWeightSearchFieldEnum[] | null | undefined
};

export type AssignmentWeightWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  nullRating?: FloatWhereInputArgument | null | undefined,
  ratingFactor?: FloatWhereInputArgument | null | undefined,
  markBonus?: FloatWhereInputArgument | null | undefined,
  markEffect?: AssignmentMarkEffectEnumWhereInputArgument | null | undefined,
  experienceModifier?: FloatWhereInputArgument | null | undefined,
  experienceEffect?: AssignmentExperienceEffectEnumWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  AND?: AssignmentWeightWhereInputArgument[] | null | undefined,
  OR?: AssignmentWeightWhereInputArgument[] | null | undefined,
  NOT?: AssignmentWeightWhereInputArgument | null | undefined
};

export type AttendanceEntry = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  timestamp: DateTime,
  conferenceParticipantId: ID,
  recordedById: ID,
  sessionId: ID,
  checkPassed: Boolean | null,
  /**
   * Get the conferenceParticipant related to this attendanceEntry
   */
  conferenceParticipant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the recordedBy related to this attendanceEntry
   */
  recordedBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the session related to this attendanceEntry
   */
  session: (p?: {
    where?: AttendanceSessionWhereInputArgument | null | undefined,
    orderBy?: AttendanceSessionOrderInputArgument | null | undefined
  }) => AttendanceSession
};

export type AttendanceEntryOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  timestamp?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  recordedById?: SortingParameter | null | undefined,
  sessionId?: SortingParameter | null | undefined,
  checkPassed?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AttendanceEntryOrderInputArgument | null | undefined
};

/**
 * A column of attendanceEntry the search can look at
 */
export type AttendanceEntrySearchFieldEnum = "id" | "conferenceParticipantId" | "recordedById" | "sessionId";

/**
 * Finds rows similar to `term`, closest first
 */
export type AttendanceEntrySearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AttendanceEntrySearchFieldEnum[] | null | undefined
};

export type AttendanceEntryWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  timestamp?: DateTimeWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  recordedById?: IDWhereInputArgument | null | undefined,
  sessionId?: IDWhereInputArgument | null | undefined,
  checkPassed?: BooleanWhereInputArgument | null | undefined,
  conferenceParticipant?: ConferenceParticipantWhereInputArgument | null | undefined,
  recordedBy?: UserWhereInputArgument | null | undefined,
  session?: AttendanceSessionWhereInputArgument | null | undefined,
  AND?: AttendanceEntryWhereInputArgument[] | null | undefined,
  OR?: AttendanceEntryWhereInputArgument[] | null | undefined,
  NOT?: AttendanceEntryWhereInputArgument | null | undefined
};

export type AttendanceSession = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  occasion: String,
  startedAt: DateTime,
  endedAt: DateTime | null,
  createdById: ID,
  mode: AttendanceSessionModeEnum,
  showOnCertificate: Boolean,
  /**
   * Get the conference related to this attendanceSession
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the createdBy related to this attendanceSession
   */
  createdBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the entries related to this attendanceSession
   */
  entries: (p?: {
    where?: AttendanceEntryWhereInputArgument | null | undefined,
    orderBy?: AttendanceEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceEntrySearchInputArgument | null | undefined
  }) => AttendanceEntry[],
  /**
   * Get the surveyOptions related to this attendanceSession
   */
  surveyOptions: (p?: {
    where?: SurveyOptionWhereInputArgument | null | undefined,
    orderBy?: SurveyOptionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyOptionSearchInputArgument | null | undefined
  }) => SurveyOption[],
  /**
   * How many people were scanned in the session.
   */
  entryCount: Int
};

export type AttendanceSessionModeEnum = "CHECK" | "RECORD" | "BADGE";

export type AttendanceSessionModeEnumWhereInputArgument = {
  eq?: AttendanceSessionModeEnum | null | undefined,
  ne?: AttendanceSessionModeEnum | null | undefined,
  in?: AttendanceSessionModeEnum[] | null | undefined,
  notIn?: AttendanceSessionModeEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: AttendanceSessionModeEnumWhereInputArgument[] | null | undefined,
  OR?: AttendanceSessionModeEnumWhereInputArgument[] | null | undefined,
  NOT?: AttendanceSessionModeEnumWhereInputArgument | null | undefined
};

export type AttendanceSessionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  occasion?: SortingParameter | null | undefined,
  startedAt?: SortingParameter | null | undefined,
  endedAt?: SortingParameter | null | undefined,
  createdById?: SortingParameter | null | undefined,
  mode?: SortingParameter | null | undefined,
  showOnCertificate?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: AttendanceSessionOrderInputArgument | null | undefined
};

/**
 * A column of attendanceSession the search can look at
 */
export type AttendanceSessionSearchFieldEnum = "id" | "conferenceId" | "occasion" | "createdById";

/**
 * Finds rows similar to `term`, closest first
 */
export type AttendanceSessionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: AttendanceSessionSearchFieldEnum[] | null | undefined
};

export type AttendanceSessionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  occasion?: StringWhereInputArgument | null | undefined,
  startedAt?: DateTimeWhereInputArgument | null | undefined,
  endedAt?: DateTimeWhereInputArgument | null | undefined,
  createdById?: IDWhereInputArgument | null | undefined,
  mode?: AttendanceSessionModeEnumWhereInputArgument | null | undefined,
  showOnCertificate?: BooleanWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  createdBy?: UserWhereInputArgument | null | undefined,
  entries?: AttendanceEntryWhereInputArgument | null | undefined,
  surveyOptions?: SurveyOptionWhereInputArgument | null | undefined,
  AND?: AttendanceSessionWhereInputArgument[] | null | undefined,
  OR?: AttendanceSessionWhereInputArgument[] | null | undefined,
  NOT?: AttendanceSessionWhereInputArgument | null | undefined
};

export type BankTransfer = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  externalId: Int,
  paymentTransactionId: ID,
  amount: Float,
  bookedAt: DateTime,
  counterparty: String | null,
  purpose: String | null,
  result: BankTransferResultEnum,
  /**
   * Get the paymentTransaction related to this bankTransfer
   */
  paymentTransaction: (p?: {
    where?: PaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: PaymentTransactionOrderInputArgument | null | undefined
  }) => PaymentTransaction
};

export type BankTransferOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  externalId?: SortingParameter | null | undefined,
  paymentTransactionId?: SortingParameter | null | undefined,
  amount?: SortingParameter | null | undefined,
  bookedAt?: SortingParameter | null | undefined,
  counterparty?: SortingParameter | null | undefined,
  purpose?: SortingParameter | null | undefined,
  result?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: BankTransferOrderInputArgument | null | undefined
};

export type BankTransferResultEnum = "RECEIVED" | "AMOUNT_MISMATCH" | "ALREADY_RECEIVED";

export type BankTransferResultEnumWhereInputArgument = {
  eq?: BankTransferResultEnum | null | undefined,
  ne?: BankTransferResultEnum | null | undefined,
  in?: BankTransferResultEnum[] | null | undefined,
  notIn?: BankTransferResultEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: BankTransferResultEnumWhereInputArgument[] | null | undefined,
  OR?: BankTransferResultEnumWhereInputArgument[] | null | undefined,
  NOT?: BankTransferResultEnumWhereInputArgument | null | undefined
};

/**
 * A column of bankTransfer the search can look at
 */
export type BankTransferSearchFieldEnum = "id" | "paymentTransactionId" | "counterparty" | "purpose";

/**
 * Finds rows similar to `term`, closest first
 */
export type BankTransferSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: BankTransferSearchFieldEnum[] | null | undefined
};

export type BankTransferWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  externalId?: IntWhereInputArgument | null | undefined,
  paymentTransactionId?: IDWhereInputArgument | null | undefined,
  amount?: FloatWhereInputArgument | null | undefined,
  bookedAt?: DateTimeWhereInputArgument | null | undefined,
  counterparty?: StringWhereInputArgument | null | undefined,
  purpose?: StringWhereInputArgument | null | undefined,
  result?: BankTransferResultEnumWhereInputArgument | null | undefined,
  paymentTransaction?: PaymentTransactionWhereInputArgument | null | undefined,
  AND?: BankTransferWhereInputArgument[] | null | undefined,
  OR?: BankTransferWhereInputArgument[] | null | undefined,
  NOT?: BankTransferWhereInputArgument | null | undefined
};

/**
 * A 64 bit integer: a number, or text beyond 2^53 where JavaScript would round it. Arguments take both.
 */
export type BigInt = number | bigint;

export type BigIntWhereInputArgument = {
  eq?: BigInt | bigint | null | undefined,
  ne?: BigInt | bigint | null | undefined,
  in?: (BigInt | bigint)[] | null | undefined,
  notIn?: (BigInt | bigint)[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  gt?: BigInt | bigint | null | undefined,
  gte?: BigInt | bigint | null | undefined,
  lt?: BigInt | bigint | null | undefined,
  lte?: BigInt | bigint | null | undefined,
  AND?: BigIntWhereInputArgument[] | null | undefined,
  OR?: BigIntWhereInputArgument[] | null | undefined,
  NOT?: BigIntWhereInputArgument | null | undefined
};

export type BooleanWhereInputArgument = {
  eq?: Boolean | null | undefined,
  ne?: Boolean | null | undefined,
  in?: Boolean[] | null | undefined,
  notIn?: Boolean[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: BooleanWhereInputArgument[] | null | undefined,
  OR?: BooleanWhereInputArgument[] | null | undefined,
  NOT?: BooleanWhereInputArgument | null | undefined
};

export type CalendarDay = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  date: Date,
  name: String,
  conferenceId: ID,
  /**
   * Get the conference related to this calendarDay
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the entries related to this calendarDay
   */
  entries: (p?: {
    where?: CalendarEntryWhereInputArgument | null | undefined,
    orderBy?: CalendarEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarEntrySearchInputArgument | null | undefined
  }) => CalendarEntry[],
  /**
   * Get the tracks related to this calendarDay
   */
  tracks: (p?: {
    where?: CalendarTrackWhereInputArgument | null | undefined,
    orderBy?: CalendarTrackOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarTrackSearchInputArgument | null | undefined
  }) => CalendarTrack[]
};

export type CalendarDayOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  date?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: CalendarDayOrderInputArgument | null | undefined
};

/**
 * A column of calendarDay the search can look at
 */
export type CalendarDaySearchFieldEnum = "id" | "name" | "conferenceId";

/**
 * Finds rows similar to `term`, closest first
 */
export type CalendarDaySearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: CalendarDaySearchFieldEnum[] | null | undefined
};

export type CalendarDayWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  date?: DateWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  entries?: CalendarEntryWhereInputArgument | null | undefined,
  tracks?: CalendarTrackWhereInputArgument | null | undefined,
  AND?: CalendarDayWhereInputArgument[] | null | undefined,
  OR?: CalendarDayWhereInputArgument[] | null | undefined,
  NOT?: CalendarDayWhereInputArgument | null | undefined
};

export type CalendarEntry = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  startTime: DateTime,
  endTime: DateTime,
  name: String,
  description: String | null,
  icon: String | null,
  color: CalendarEntryColorEnum,
  room: String | null,
  calendarDayId: ID,
  placeId: ID | null,
  /**
   * Get the calendarDay related to this calendarEntry
   */
  calendarDay: (p?: {
    where?: CalendarDayWhereInputArgument | null | undefined,
    orderBy?: CalendarDayOrderInputArgument | null | undefined
  }) => CalendarDay,
  /**
   * Get the place related to this calendarEntry
   */
  place: (p?: {
    where?: PlaceWhereInputArgument | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined
  }) => Place | null,
  /**
   * Get the tracks related to this calendarEntry
   */
  tracks: (p?: {
    where?: CalendarTrackWhereInputArgument | null | undefined,
    orderBy?: CalendarTrackOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarTrackSearchInputArgument | null | undefined
  }) => CalendarTrack[],
  /**
   * Get the surveyOptions related to this calendarEntry
   */
  surveyOptions: (p?: {
    where?: SurveyOptionWhereInputArgument | null | undefined,
    orderBy?: SurveyOptionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyOptionSearchInputArgument | null | undefined
  }) => SurveyOption[]
};

export type CalendarEntryColorEnum = "SESSION" | "WORKSHOP" | "LOGISTICS" | "SOCIAL" | "CEREMONY" | "BREAK" | "HIGHLIGHT" | "INFO";

export type CalendarEntryColorEnumWhereInputArgument = {
  eq?: CalendarEntryColorEnum | null | undefined,
  ne?: CalendarEntryColorEnum | null | undefined,
  in?: CalendarEntryColorEnum[] | null | undefined,
  notIn?: CalendarEntryColorEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: CalendarEntryColorEnumWhereInputArgument[] | null | undefined,
  OR?: CalendarEntryColorEnumWhereInputArgument[] | null | undefined,
  NOT?: CalendarEntryColorEnumWhereInputArgument | null | undefined
};

export type CalendarEntryOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  startTime?: SortingParameter | null | undefined,
  endTime?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  icon?: SortingParameter | null | undefined,
  color?: SortingParameter | null | undefined,
  room?: SortingParameter | null | undefined,
  calendarDayId?: SortingParameter | null | undefined,
  placeId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: CalendarEntryOrderInputArgument | null | undefined
};

/**
 * A column of calendarEntry the search can look at
 */
export type CalendarEntrySearchFieldEnum = "id" | "name" | "description" | "icon" | "room" | "calendarDayId" | "placeId";

/**
 * Finds rows similar to `term`, closest first
 */
export type CalendarEntrySearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: CalendarEntrySearchFieldEnum[] | null | undefined
};

export type CalendarEntryWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  startTime?: DateTimeWhereInputArgument | null | undefined,
  endTime?: DateTimeWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  icon?: StringWhereInputArgument | null | undefined,
  color?: CalendarEntryColorEnumWhereInputArgument | null | undefined,
  room?: StringWhereInputArgument | null | undefined,
  calendarDayId?: IDWhereInputArgument | null | undefined,
  placeId?: IDWhereInputArgument | null | undefined,
  calendarDay?: CalendarDayWhereInputArgument | null | undefined,
  place?: PlaceWhereInputArgument | null | undefined,
  tracks?: CalendarTrackWhereInputArgument | null | undefined,
  surveyOptions?: SurveyOptionWhereInputArgument | null | undefined,
  AND?: CalendarEntryWhereInputArgument[] | null | undefined,
  OR?: CalendarEntryWhereInputArgument[] | null | undefined,
  NOT?: CalendarEntryWhereInputArgument | null | undefined
};

export type CalendarTrack = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  name: String,
  description: String | null,
  sortOrder: Int,
  conferenceId: ID,
  /**
   * Get the conference related to this calendarTrack
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the calendarDays related to this calendarTrack
   */
  calendarDays: (p?: {
    where?: CalendarDayWhereInputArgument | null | undefined,
    orderBy?: CalendarDayOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarDaySearchInputArgument | null | undefined
  }) => CalendarDay[],
  /**
   * Get the committees related to this calendarTrack
   */
  committees: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined
  }) => Committee[],
  /**
   * Get the conferenceRoles related to this calendarTrack
   */
  conferenceRoles: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceRoleSearchInputArgument | null | undefined
  }) => ConferenceRole[],
  /**
   * Get the entries related to this calendarTrack
   */
  entries: (p?: {
    where?: CalendarEntryWhereInputArgument | null | undefined,
    orderBy?: CalendarEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarEntrySearchInputArgument | null | undefined
  }) => CalendarEntry[]
};

export type CalendarTrackOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  sortOrder?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: CalendarTrackOrderInputArgument | null | undefined
};

/**
 * A column of calendarTrack the search can look at
 */
export type CalendarTrackSearchFieldEnum = "id" | "name" | "description" | "conferenceId";

/**
 * Finds rows similar to `term`, closest first
 */
export type CalendarTrackSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: CalendarTrackSearchFieldEnum[] | null | undefined
};

export type CalendarTrackWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  sortOrder?: IntWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  calendarDays?: CalendarDayWhereInputArgument | null | undefined,
  committees?: CommitteeWhereInputArgument | null | undefined,
  conferenceRoles?: ConferenceRoleWhereInputArgument | null | undefined,
  entries?: CalendarEntryWhereInputArgument | null | undefined,
  AND?: CalendarTrackWhereInputArgument[] | null | undefined,
  OR?: CalendarTrackWhereInputArgument[] | null | undefined,
  NOT?: CalendarTrackWhereInputArgument | null | undefined
};

/**
 * A signed participation certificate, or nulls while attendance is not recorded.
 */
export type Certificate = {
  /**
   * The certificate as a signed code (`#lib/signedCode/signedCode`), which the PDF shows as a QR code linking to its check.
   */
  code: String | null,
  /**
   * The holder's name as the certificate states it.
   */
  fullName: String | null,
  /**
   * The names of the conference's check-in occasions the holder was checked in at, in the order they started; the team can take one off the certificates.
   */
  sessions: String[]
};

export type ChasePresence = {
  /**
   * When CHASE was asked, ISO 8601
   */
  exportedAt: String,
  conferenceId: ID,
  participants: () => ChasePresenceParticipant[]
};

export type ChasePresenceEvent = {
  id: ID,
  committeeId: ID,
  present: Boolean,
  type: String,
  /**
   * ISO 8601
   */
  timestamp: String
};

export type ChasePresenceParticipant = {
  email: String,
  /**
   * `DELEGATE` or `NSA`
   */
  kind: String,
  committeeId: ID | null,
  representation: () => ChasePresenceRepresentation | null,
  events: () => ChasePresenceEvent[]
};

export type ChasePresenceRepresentation = {
  id: ID,
  /**
   * `DELEGATION`, `NSA` or `UN`
   */
  type: String,
  alpha2Code: String | null,
  alpha3Code: String | null,
  icon: String | null,
  name: String | null
};

export type Chat = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  kind: ChatKindEnum,
  participantId: ID | null,
  otherParticipantId: ID | null,
  delegationId: ID | null,
  inbox: ChatInboxEnum | null,
  committeeId: ID | null,
  roleId: ID | null,
  lastMessageAt: DateTime | null,
  lastParticipantMessageAt: DateTime | null,
  teamReadAt: DateTime | null,
  underReview: Boolean,
  /**
   * Get the conference related to this chat
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the participant related to this chat
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant | null,
  /**
   * Get the otherParticipant related to this chat
   */
  otherParticipant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant | null,
  /**
   * Get the delegation related to this chat
   */
  delegation: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined
  }) => Delegation | null,
  /**
   * Get the committee related to this chat
   */
  committee: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined
  }) => Committee | null,
  /**
   * Get the role related to this chat
   */
  role: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null,
  /**
   * Get the messages related to this chat
   */
  messages: (p?: {
    where?: ChatMessageWhereInputArgument | null | undefined,
    orderBy?: ChatMessageOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatMessageSearchInputArgument | null | undefined
  }) => ChatMessage[],
  /**
   * Get the reports related to this chat
   */
  reports: (p?: {
    where?: ChatReportWhereInputArgument | null | undefined,
    orderBy?: ChatReportOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatReportSearchInputArgument | null | undefined
  }) => ChatReport[],
  /**
   * How the caller relates to the chat: `PARTICIPANT` (a party), `TEAM` (answers its inbox) or `REVIEW` (participant care reading a reported chat, who cannot write).
   */
  side: String,
  /**
   * The seated people of the chat other than the caller: the other party of a direct chat, the participant of a team chat for the inbox, both parties, everybody seated in the group of a committee or custom role, or every member of a delegation group, for participant care. Empty for a member of a delegation group and for someone who holds no seat (any more).
   */
  contacts: () => ChatContact[],
  /**
   * Who the participants of the chat are, by name and account: for participant care only (of a team chat, and of a chat it reviews); empty for everybody else, who know the people by role, and always in a chat with the trusted persons.
   */
  people: () => ChatPerson[],
  /**
   * A chat with one trusted person: their account, for themselves only (null for everybody else, and for every other chat).
   */
  trustedUserId: ID | null,
  /**
   * The full name of the one trusted person the chat is with; null for a chat with all of them and for every other chat.
   */
  trustedPersonName: String | null,
  /**
   * A team chat: when its inbox put it away into the archive, for whoever answers the inbox (null for everybody else). The next message empties it.
   */
  teamArchivedAt: DateTime | null,
  /**
   * Whether the chat is in the archive of its inbox, for whoever answers the inbox (false for everybody else): put away until the next message.
   */
  archived: Boolean,
  /**
   * A team chat: where it stands for its inbox (`SEEN`, `IN_PROGRESS`, `DONE`, `ANSWERED`), for whoever answers the inbox (null for everybody else, and until somebody set one). Opening a chat sets nothing.
   */
  teamStatus: ChatTeamStatusEnum | null,
  /**
   * When `teamStatus` was set, for whoever answers the inbox.
   */
  teamStatusAt: DateTime | null,
  /**
   * Who of the inbox set `teamStatus`, for whoever answers the inbox.
   */
  teamStatusById: ID | null,
  /**
   * The name of who of the inbox set `teamStatus`, for whoever answers the inbox; null once the account is gone.
   */
  teamStatusByName: String | null,
  /**
   * A team chat, for its participant: `SEEN` once the inbox saw their latest message, `IN_PROGRESS` once it is working on it; null otherwise and for everybody else. Never who.
   */
  teamAcknowledgement: ChatTeamStatusEnum | null,
  /**
   * How many messages the caller (or, for a team chat, their inbox) has not read. Nothing for a group the caller muted.
   */
  unreadCount: Int,
  /**
   * A group the caller muted for themselves: it counts nothing unread and sends them no mail.
   */
  muted: Boolean,
  /**
   * The beginning of the latest message; a placeholder for one participant care hid.
   */
  lastMessagePreview: String | null,
  /**
   * A direct chat whose other party the caller blocked.
   */
  blockedByMe: Boolean,
  /**
   * Why the caller cannot write into the chat right now (`DISABLED`, `GROUPS_DISABLED`, `NOT_RELEASED`, `NOT_SEATED`, `SUSPENDED`, `BLOCKED`, `REVIEW`); null when they can.
   */
  writeRefusal: String | null
};

/**
 * A seated person as the chats show them: by role and committee, never by name. `ordinal` tells apart several people sharing both.
 */
export type ChatContact = {
  participantId: ID,
  roleId: ID,
  /**
   * NATION, NON_STATE_ACTOR or CUSTOM.
   */
  roleKind: String,
  nationAlpha3Code: String | null,
  nationAlpha2Code: String | null,
  roleName: String | null,
  roleAbbreviation: String | null,
  roleIcon: String | null,
  committeeId: ID | null,
  committeeAbbreviation: String | null,
  committeeName: String | null,
  ordinal: Int | null,
  /**
   * The person's account: for participant care only, null for everybody else.
   */
  userId: ID | null,
  /**
   * Whether participant care took the person out of the chats between participants: for participant care only.
   */
  suspended: Boolean | null
};

/**
 * What waits in the caller's chats of a conference, counted over all of them however many there are.
 */
export type ChatCounts = {
  /**
   * Unread messages in all chats the caller takes part in or answers.
   */
  unread: Int,
  /**
   * Those of them in the inboxes and groups the caller answers for the team.
   */
  unreadInTeam: Int,
  /**
   * Chats between participants the caller only reads because they were reported.
   */
  reported: Int,
  /**
   * The two chats holding something unread that were written in last.
   */
  latestUnreadChatIds: ID[]
};

/**
 * The group of a committee or custom role the caller is in, as a participant seated there or for the team.
 */
export type ChatGroupOption = {
  /**
   * `COMMITTEE` or `ROLE`.
   */
  kind: String,
  committeeId: ID | null,
  committeeAbbreviation: String | null,
  committeeName: String | null,
  roleId: ID | null,
  roleName: String | null,
  roleIcon: String | null,
  /**
   * Whether the caller is in it for the team.
   */
  asTeam: Boolean,
  /**
   * The group chat, once it was opened.
   */
  chatId: ID | null
};

/**
 * What whoever answers an inbox says of a team chat: seen (an answer is still to come), being worked on, or finished without an answer.
 */
export type ChatHandSetTeamStatus = "SEEN" | "IN_PROGRESS" | "DONE";

export type ChatInboxEnum = "PARTICIPANT_CARE" | "CHAIR" | "CONSULTANT" | "TRUSTED_PERSON" | "ROLE_SUPPORT";

export type ChatInboxEnumWhereInputArgument = {
  eq?: ChatInboxEnum | null | undefined,
  ne?: ChatInboxEnum | null | undefined,
  in?: ChatInboxEnum[] | null | undefined,
  notIn?: ChatInboxEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: ChatInboxEnumWhereInputArgument[] | null | undefined,
  OR?: ChatInboxEnumWhereInputArgument[] | null | undefined,
  NOT?: ChatInboxEnumWhereInputArgument | null | undefined
};

/**
 * A team inbox a chat can be opened with.
 */
export type ChatInboxOption = {
  inbox: ChatInboxEnum,
  committeeId: ID | null,
  committeeAbbreviation: String | null,
  committeeName: String | null,
  /**
   * The custom role of a `ROLE_SUPPORT` inbox.
   */
  roleId: ID | null,
  roleName: String | null,
  roleIcon: String | null,
  /**
   * The one trusted person this inbox is, to pass to `openTeamChat`; null for the trusted persons together and for every other inbox.
   */
  trustedPersonId: ID | null,
  /**
   * The full name of that trusted person.
   */
  personName: String | null,
  /**
   * The chat with this inbox, once one was opened.
   */
  chatId: ID | null
};

export type ChatKindEnum = "DIRECT" | "DELEGATION" | "TEAM" | "COMMITTEE" | "ROLE";

export type ChatKindEnumWhereInputArgument = {
  eq?: ChatKindEnum | null | undefined,
  ne?: ChatKindEnum | null | undefined,
  in?: ChatKindEnum[] | null | undefined,
  notIn?: ChatKindEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: ChatKindEnumWhereInputArgument[] | null | undefined,
  OR?: ChatKindEnumWhereInputArgument[] | null | undefined,
  NOT?: ChatKindEnumWhereInputArgument | null | undefined
};

export type ChatMessage = {
  id: ID,
  createdAt: DateTime,
  chatId: ID,
  authorParticipantId: String | null,
  fromTeam: Boolean,
  paperId: ID | null,
  hiddenAt: DateTime | null,
  hiddenById: String | null,
  hiddenReason: String | null,
  hiddenReportId: String | null,
  /**
   * Get the chat related to this chatMessage
   */
  chat: (p?: {
    where?: ChatWhereInputArgument | null | undefined,
    orderBy?: ChatOrderInputArgument | null | undefined
  }) => Chat,
  /**
   * Get the paper related to this chatMessage
   */
  paper: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined
  }) => Paper | null,
  /**
   * Written by the caller.
   */
  mine: Boolean,
  /**
   * The team member who wrote from the inbox: for the team only.
   */
  teamAuthorUserId: ID | null,
  /**
   * The author's full name where the reader may know it: of a team member writing from an inbox, of a member of the reader's own delegation group, and of anybody for participant care. Null otherwise: participants know each other by role.
   */
  authorName: String | null,
  /**
   * The text. Null for the parties of the chat once participant care hid the message (`hiddenAt`): they see that it was hidden, not what it said. Participant care and system admins keep reading it.
   */
  body: String | null,
  /**
   * Who of participant care hid the message, for participant care and system admins; null for everybody else and for a message not hidden.
   */
  hiddenByName: String | null
};

export type ChatMessageOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  chatId?: SortingParameter | null | undefined,
  authorParticipantId?: SortingParameter | null | undefined,
  teamAuthorUserId?: SortingParameter | null | undefined,
  fromTeam?: SortingParameter | null | undefined,
  body?: SortingParameter | null | undefined,
  paperId?: SortingParameter | null | undefined,
  hiddenAt?: SortingParameter | null | undefined,
  hiddenById?: SortingParameter | null | undefined,
  hiddenReason?: SortingParameter | null | undefined,
  hiddenReportId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ChatMessageOrderInputArgument | null | undefined
};

/**
 * A column of chatMessage the search can look at
 */
export type ChatMessageSearchFieldEnum = "id" | "chatId" | "authorParticipantId" | "teamAuthorUserId" | "body" | "paperId" | "hiddenById" | "hiddenReason" | "hiddenReportId";

/**
 * Finds rows similar to `term`, closest first
 */
export type ChatMessageSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ChatMessageSearchFieldEnum[] | null | undefined
};

export type ChatMessageWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  chatId?: IDWhereInputArgument | null | undefined,
  authorParticipantId?: StringWhereInputArgument | null | undefined,
  teamAuthorUserId?: StringWhereInputArgument | null | undefined,
  fromTeam?: BooleanWhereInputArgument | null | undefined,
  body?: StringWhereInputArgument | null | undefined,
  paperId?: IDWhereInputArgument | null | undefined,
  hiddenAt?: DateTimeWhereInputArgument | null | undefined,
  hiddenById?: StringWhereInputArgument | null | undefined,
  hiddenReason?: StringWhereInputArgument | null | undefined,
  hiddenReportId?: StringWhereInputArgument | null | undefined,
  chat?: ChatWhereInputArgument | null | undefined,
  paper?: PaperWhereInputArgument | null | undefined,
  AND?: ChatMessageWhereInputArgument[] | null | undefined,
  OR?: ChatMessageWhereInputArgument[] | null | undefined,
  NOT?: ChatMessageWhereInputArgument | null | undefined
};

export type ChatOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  participantId?: SortingParameter | null | undefined,
  otherParticipantId?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  inbox?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  trustedUserId?: SortingParameter | null | undefined,
  lastMessageAt?: SortingParameter | null | undefined,
  lastParticipantMessageAt?: SortingParameter | null | undefined,
  teamReadAt?: SortingParameter | null | undefined,
  teamStatus?: SortingParameter | null | undefined,
  teamStatusAt?: SortingParameter | null | undefined,
  teamStatusById?: SortingParameter | null | undefined,
  teamArchivedAt?: SortingParameter | null | undefined,
  underReview?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ChatOrderInputArgument | null | undefined
};

/**
 * A participant of a chat by name, as participant care sees them.
 */
export type ChatPerson = {
  participantId: ID,
  userId: ID,
  name: String,
  /**
   * How many settled reports there are about chats this person takes part in, not counting their own.
   */
  earlierReports: Int
};

export type ChatReport = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  chatId: ID,
  reporterUserId: String,
  reason: String,
  status: ChatReportStatusEnum,
  resolvedById: String | null,
  resolvedAt: DateTime | null,
  resolutionNote: String | null,
  /**
   * Get the chat related to this chatReport
   */
  chat: (p?: {
    where?: ChatWhereInputArgument | null | undefined,
    orderBy?: ChatOrderInputArgument | null | undefined
  }) => Chat,
  /**
   * Get the conference related to this chatReport
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Who reported the chat.
   */
  reporterName: String | null,
  /**
   * The reporter's participant row in the conference: which of the chat's people it was.
   */
  reporterParticipantId: ID | null,
  /**
   * Who settled the report.
   */
  resolvedByName: String | null,
  /**
   * The messages participant care hid while this report was the oldest open one of its chat, the oldest first; kept with the report once it is settled and the chat is private again.
   */
  hiddenMessages: () => HiddenChatMessage[]
};

export type ChatReportOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  chatId?: SortingParameter | null | undefined,
  reporterUserId?: SortingParameter | null | undefined,
  reason?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  resolvedById?: SortingParameter | null | undefined,
  resolvedAt?: SortingParameter | null | undefined,
  resolutionNote?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ChatReportOrderInputArgument | null | undefined
};

/**
 * A column of chatReport the search can look at
 */
export type ChatReportSearchFieldEnum = "id" | "conferenceId" | "chatId" | "reporterUserId" | "reason" | "resolvedById" | "resolutionNote";

/**
 * Finds rows similar to `term`, closest first
 */
export type ChatReportSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ChatReportSearchFieldEnum[] | null | undefined
};

export type ChatReportStatusEnum = "OPEN" | "RESOLVED";

export type ChatReportStatusEnumWhereInputArgument = {
  eq?: ChatReportStatusEnum | null | undefined,
  ne?: ChatReportStatusEnum | null | undefined,
  in?: ChatReportStatusEnum[] | null | undefined,
  notIn?: ChatReportStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: ChatReportStatusEnumWhereInputArgument[] | null | undefined,
  OR?: ChatReportStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: ChatReportStatusEnumWhereInputArgument | null | undefined
};

export type ChatReportWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  chatId?: IDWhereInputArgument | null | undefined,
  reporterUserId?: StringWhereInputArgument | null | undefined,
  reason?: StringWhereInputArgument | null | undefined,
  status?: ChatReportStatusEnumWhereInputArgument | null | undefined,
  resolvedById?: StringWhereInputArgument | null | undefined,
  resolvedAt?: DateTimeWhereInputArgument | null | undefined,
  resolutionNote?: StringWhereInputArgument | null | undefined,
  chat?: ChatWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  AND?: ChatReportWhereInputArgument[] | null | undefined,
  OR?: ChatReportWhereInputArgument[] | null | undefined,
  NOT?: ChatReportWhereInputArgument | null | undefined
};

/**
 * A column of chat the search can look at
 */
export type ChatSearchFieldEnum = "id" | "conferenceId" | "participantId" | "otherParticipantId" | "delegationId" | "committeeId" | "roleId" | "trustedUserId" | "teamStatusById";

/**
 * Finds rows similar to `term`, closest first
 */
export type ChatSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ChatSearchFieldEnum[] | null | undefined
};

export type ChatTeamStatusEnum = "SEEN" | "IN_PROGRESS" | "DONE" | "ANSWERED";

export type ChatTeamStatusEnumWhereInputArgument = {
  eq?: ChatTeamStatusEnum | null | undefined,
  ne?: ChatTeamStatusEnum | null | undefined,
  in?: ChatTeamStatusEnum[] | null | undefined,
  notIn?: ChatTeamStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: ChatTeamStatusEnumWhereInputArgument[] | null | undefined,
  OR?: ChatTeamStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: ChatTeamStatusEnumWhereInputArgument | null | undefined
};

export type ChatWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  kind?: ChatKindEnumWhereInputArgument | null | undefined,
  participantId?: IDWhereInputArgument | null | undefined,
  otherParticipantId?: IDWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  inbox?: ChatInboxEnumWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  trustedUserId?: StringWhereInputArgument | null | undefined,
  lastMessageAt?: DateTimeWhereInputArgument | null | undefined,
  lastParticipantMessageAt?: DateTimeWhereInputArgument | null | undefined,
  teamReadAt?: DateTimeWhereInputArgument | null | undefined,
  teamStatus?: ChatTeamStatusEnumWhereInputArgument | null | undefined,
  teamStatusAt?: DateTimeWhereInputArgument | null | undefined,
  teamStatusById?: StringWhereInputArgument | null | undefined,
  teamArchivedAt?: DateTimeWhereInputArgument | null | undefined,
  underReview?: BooleanWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  otherParticipant?: ConferenceParticipantWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  role?: ConferenceRoleWhereInputArgument | null | undefined,
  messages?: ChatMessageWhereInputArgument | null | undefined,
  reports?: ChatReportWhereInputArgument | null | undefined,
  AND?: ChatWhereInputArgument[] | null | undefined,
  OR?: ChatWhereInputArgument[] | null | undefined,
  NOT?: ChatWhereInputArgument | null | undefined
};

/**
 * A part of a field, in millimetres from its top.
 */
export type ClearSpanInput = {
  top: Float,
  bottom: Float
};

/**
 * The applied students of one supervisor from one school, with every member from that school of a delegation the supervisor is linked to through any member, as long as there are at most `conference.maxCollectiveGroupSize` of them: they all get a seat or none.
 */
export type CollectiveGroup = {
  /**
   * The supervisor and the school, as one key.
   */
  key: String,
  /**
   * The conference supervisor.
   */
  supervisorId: ID,
  school: () => CollectiveGroupSchool,
  members: () => CollectiveGroupMember[],
  singleParticipantIds: ID[],
  /**
   * Delegation members and single participants together.
   */
  size: Int
};

/**
 * A delegation member of a group decided together.
 */
export type CollectiveGroupMember = {
  delegationMemberId: ID,
  /**
   * The delegation whose review decides about the member.
   */
  delegationId: ID
};

/**
 * The school of a group decided together.
 */
export type CollectiveGroupSchool = {
  id: ID,
  name: String,
  /**
   * An Auslandsschule.
   */
  isForeignSchool: Boolean
};

export type Committee = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  name: String,
  abbreviation: String,
  conferenceId: ID,
  numOfSeatsPerDelegation: Int,
  resolutionHeadline: String | null,
  regionalBaseline: RegionalBaselineEnum,
  regionalBaselineTargets: Int[],
  /**
   * Get the conference related to this committee
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the calendarTracks related to this committee
   */
  calendarTracks: (p?: {
    where?: CalendarTrackWhereInputArgument | null | undefined,
    orderBy?: CalendarTrackOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarTrackSearchInputArgument | null | undefined
  }) => CalendarTrack[],
  /**
   * Get the agendaItems related to this committee
   */
  agendaItems: (p?: {
    where?: CommitteeAgendaItemWhereInputArgument | null | undefined,
    orderBy?: CommitteeAgendaItemOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeAgendaItemSearchInputArgument | null | undefined
  }) => CommitteeAgendaItem[],
  /**
   * Get the delegationMembers related to this committee
   */
  delegationMembers: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationMemberSearchInputArgument | null | undefined
  }) => DelegationMember[],
  /**
   * Get the roles related to this committee
   */
  roles: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceRoleSearchInputArgument | null | undefined
  }) => ConferenceRole[],
  /**
   * Get the resolutions related to this committee
   */
  resolutions: (p?: {
    where?: ResolutionWhereInputArgument | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined
  }) => Resolution[]
};

export type CommitteeAgendaItem = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  title: String,
  teaserText: String | null,
  committeeId: ID,
  reviewHelpStatus: ReviewHelpStatusEnum,
  discussionPoints: String[],
  /**
   * Get the committee related to this committeeAgendaItem
   */
  committee: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined
  }) => Committee,
  /**
   * Get the papers related to this committeeAgendaItem
   */
  papers: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperSearchInputArgument | null | undefined
  }) => Paper[]
};

export type CommitteeAgendaItemOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  teaserText?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  reviewHelpStatus?: SortingParameter | null | undefined,
  discussionPoints?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: CommitteeAgendaItemOrderInputArgument | null | undefined
};

/**
 * A column of committeeAgendaItem the search can look at
 */
export type CommitteeAgendaItemSearchFieldEnum = "id" | "title";

/**
 * Finds rows similar to `term`, closest first
 */
export type CommitteeAgendaItemSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: CommitteeAgendaItemSearchFieldEnum[] | null | undefined
};

export type CommitteeAgendaItemWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  teaserText?: StringWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  reviewHelpStatus?: ReviewHelpStatusEnumWhereInputArgument | null | undefined,
  discussionPoints?: StringArrayWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  AND?: CommitteeAgendaItemWhereInputArgument[] | null | undefined,
  OR?: CommitteeAgendaItemWhereInputArgument[] | null | undefined,
  NOT?: CommitteeAgendaItemWhereInputArgument | null | undefined
};

export type CommitteeAssignmentInput = {
  delegationMemberId: ID,
  /**
   * Null clears the delegate's committee.
   */
  committeeId?: ID | null | undefined
};

export type CommitteeOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  abbreviation?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  numOfSeatsPerDelegation?: SortingParameter | null | undefined,
  resolutionHeadline?: SortingParameter | null | undefined,
  regionalBaseline?: SortingParameter | null | undefined,
  regionalBaselineTargets?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: CommitteeOrderInputArgument | null | undefined
};

/**
 * A column of committee the search can look at
 */
export type CommitteeSearchFieldEnum = "id" | "name" | "abbreviation";

/**
 * Finds rows similar to `term`, closest first
 */
export type CommitteeSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: CommitteeSearchFieldEnum[] | null | undefined
};

export type CommitteeWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  abbreviation?: StringWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  numOfSeatsPerDelegation?: IntWhereInputArgument | null | undefined,
  resolutionHeadline?: StringWhereInputArgument | null | undefined,
  regionalBaseline?: RegionalBaselineEnumWhereInputArgument | null | undefined,
  regionalBaselineTargets?: IntArrayWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  calendarTracks?: CalendarTrackWhereInputArgument | null | undefined,
  agendaItems?: CommitteeAgendaItemWhereInputArgument | null | undefined,
  delegationMembers?: DelegationMemberWhereInputArgument | null | undefined,
  roles?: ConferenceRoleWhereInputArgument | null | undefined,
  resolutions?: ResolutionWhereInputArgument | null | undefined,
  AND?: CommitteeWhereInputArgument[] | null | undefined,
  OR?: CommitteeWhereInputArgument[] | null | undefined,
  NOT?: CommitteeWhereInputArgument | null | undefined
};

export type Conference = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  title: String,
  longTitle: String | null,
  location: String | null,
  language: String | null,
  website: String | null,
  endConference: DateTime,
  applicationDeadline: DateTime,
  startConference: DateTime,
  state: ConferenceStateEnum,
  imageFileId: ID | null,
  linkToPreparationGuide: String | null,
  bankAccountHolder: String | null,
  bankName: String | null,
  bic: String | null,
  currency: String | null,
  feeAmount: Float | null,
  paymentDeadline: DateTime | null,
  guardianConsentFileId: ID | null,
  iban: String | null,
  mediaConsentFileId: ID | null,
  postalApartment: String | null,
  postalCity: String | null,
  postalCountry: String | null,
  postalName: String | null,
  postalStreet: String | null,
  postalZip: String | null,
  termsAndConditionsFileId: ID | null,
  unlockPayments: Boolean,
  unlockPostals: Boolean,
  postalLostAfterDays: Int,
  postalDeadline: DateTime | null,
  linkToPaperInbox: String | null,
  contractFileId: ID | null,
  certificateFileId: ID | null,
  documentLayouts: JSON | null,
  registrationDeadlineGracePeriodMinutes: Int,
  isOpenPaperSubmission: Boolean,
  nsaIntroductionPapers: Boolean,
  nsaPositionPapers: Boolean,
  nsaWorkingPapers: Boolean,
  nationPositionPapers: Boolean,
  nationWorkingPapers: Boolean,
  reviewFeedbackSurvey: Boolean,
  emblemFileId: ID | null,
  linkToServicesPage: String | null,
  linkToTeamWiki: String | null,
  logoFileId: ID | null,
  showCalendar: Boolean,
  timezone: String,
  assignmentReleased: Boolean,
  assignmentReleasedAt: DateTime | null,
  nametagBinCount: Int,
  maxCollectiveGroupSize: Int | null,
  maxGuaranteedSeatsPerForeignSchool: Int | null,
  maxForeignGuaranteedSeatsPercent: Int | null,
  participantMinAge: Int | null,
  participantMaxAge: Int | null,
  supervisorMinAge: Int | null,
  emailsPerSecond: Int | null,
  mcpEnabled: Boolean,
  messagingEnabled: Boolean,
  groupChatsEnabled: Boolean,
  seriesId: ID | null,
  guidePublished: Boolean,
  qrCorporateDesign: Boolean,
  /**
   * Get the series related to this conference
   */
  series: (p?: {
    where?: ConferenceSeriesWhereInputArgument | null | undefined,
    orderBy?: ConferenceSeriesOrderInputArgument | null | undefined
  }) => ConferenceSeries | null,
  /**
   * Get the imageFile related to this conference
   */
  imageFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the emblemFile related to this conference
   */
  emblemFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the logoFile related to this conference
   */
  logoFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the contractFile related to this conference
   */
  contractFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the guardianConsentFile related to this conference
   */
  guardianConsentFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the mediaConsentFile related to this conference
   */
  mediaConsentFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the termsAndConditionsFile related to this conference
   */
  termsAndConditionsFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the certificateFile related to this conference
   */
  certificateFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the guideOutline related to this conference
   */
  guideOutline: (p?: {
    where?: GuideOutlineWhereInputArgument | null | undefined,
    orderBy?: GuideOutlineOrderInputArgument | null | undefined
  }) => GuideOutline | null,
  /**
   * Get the WaitingListEntry related to this conference
   */
  WaitingListEntry: (p?: {
    where?: WaitingListEntryWhereInputArgument | null | undefined,
    orderBy?: WaitingListEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: WaitingListEntrySearchInputArgument | null | undefined
  }) => WaitingListEntry[],
  /**
   * Get the calendarDays related to this conference
   */
  calendarDays: (p?: {
    where?: CalendarDayWhereInputArgument | null | undefined,
    orderBy?: CalendarDayOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarDaySearchInputArgument | null | undefined
  }) => CalendarDay[],
  /**
   * Get the calendarTracks related to this conference
   */
  calendarTracks: (p?: {
    where?: CalendarTrackWhereInputArgument | null | undefined,
    orderBy?: CalendarTrackOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarTrackSearchInputArgument | null | undefined
  }) => CalendarTrack[],
  /**
   * Get the committees related to this conference
   */
  committees: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined
  }) => Committee[],
  /**
   * Get the conferenceSupervisors related to this conference
   */
  conferenceSupervisors: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSupervisorSearchInputArgument | null | undefined
  }) => ConferenceSupervisor[],
  /**
   * Get the conferenceParticipants related to this conference
   */
  conferenceParticipants: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceParticipantSearchInputArgument | null | undefined
  }) => ConferenceParticipant[],
  /**
   * Get the delegationMembers related to this conference
   */
  delegationMembers: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationMemberSearchInputArgument | null | undefined
  }) => DelegationMember[],
  /**
   * Get the delegations related to this conference
   */
  delegations: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined
  }) => Delegation[],
  /**
   * Get the roles related to this conference
   */
  roles: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceRoleSearchInputArgument | null | undefined
  }) => ConferenceRole[],
  /**
   * Get the papers related to this conference
   */
  papers: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperSearchInputArgument | null | undefined
  }) => Paper[],
  /**
   * Get the paymentTransactions related to this conference
   */
  paymentTransactions: (p?: {
    where?: PaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: PaymentTransactionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaymentTransactionSearchInputArgument | null | undefined
  }) => PaymentTransaction[],
  /**
   * Get the places related to this conference
   */
  places: (p?: {
    where?: PlaceWhereInputArgument | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined
  }) => Place[],
  /**
   * Get the resolutions related to this conference
   */
  resolutions: (p?: {
    where?: ResolutionWhereInputArgument | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined
  }) => Resolution[],
  /**
   * Get the singleParticipants related to this conference
   */
  singleParticipants: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SingleParticipantSearchInputArgument | null | undefined
  }) => SingleParticipant[],
  /**
   * Get the surveyQuestions related to this conference
   */
  surveyQuestions: (p?: {
    where?: SurveyQuestionWhereInputArgument | null | undefined,
    orderBy?: SurveyQuestionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyQuestionSearchInputArgument | null | undefined
  }) => SurveyQuestion[],
  /**
   * Get the teamMemberInvitations related to this conference
   */
  teamMemberInvitations: (p?: {
    where?: TeamMemberInvitationWhereInputArgument | null | undefined,
    orderBy?: TeamMemberInvitationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberInvitationSearchInputArgument | null | undefined
  }) => TeamMemberInvitation[],
  /**
   * Get the teamMembers related to this conference
   */
  teamMembers: (p?: {
    where?: TeamMemberWhereInputArgument | null | undefined,
    orderBy?: TeamMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberSearchInputArgument | null | undefined
  }) => TeamMember[],
  /**
   * The people of applied registrations grouped by their own school, which is how the organizers see which schools are sending how many people.
   */
  schools: () => ConferenceSchools[],
  /**
   * Everyone who actually holds a seat - delegates of assigned delegations plus role holders.
   */
  totalParticipants: Int,
  /**
   * Seats on offer: every nation of a committee is worth its `numOfSeatsPerDelegation`, every non-state actor and custom role its `seatAmount`.
   */
  totalSeats: Int,
  /**
   * How many entries the conference's waiting list holds, hidden ones included.
   */
  waitingListLength: Int
};

export type ConferenceEmailFooter = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  locale: String,
  text: String,
  /**
   * Get the conference related to this conferenceEmailFooter
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference
};

export type ConferenceEmailFooterOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  locale?: SortingParameter | null | undefined,
  text?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceEmailFooterOrderInputArgument | null | undefined
};

/**
 * A column of conferenceEmailFooter the search can look at
 */
export type ConferenceEmailFooterSearchFieldEnum = "id" | "conferenceId" | "locale" | "text";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceEmailFooterSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceEmailFooterSearchFieldEnum[] | null | undefined
};

export type ConferenceEmailFooterWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  locale?: StringWhereInputArgument | null | undefined,
  text?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  AND?: ConferenceEmailFooterWhereInputArgument[] | null | undefined,
  OR?: ConferenceEmailFooterWhereInputArgument[] | null | undefined,
  NOT?: ConferenceEmailFooterWhereInputArgument | null | undefined
};

export type ConferenceEmailSetting = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  kind: EmailKindEnum,
  enabled: Boolean,
  /**
   * Get the conference related to this conferenceEmailSetting
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference
};

export type ConferenceEmailSettingOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  enabled?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceEmailSettingOrderInputArgument | null | undefined
};

/**
 * A column of conferenceEmailSetting the search can look at
 */
export type ConferenceEmailSettingSearchFieldEnum = "id" | "conferenceId";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceEmailSettingSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceEmailSettingSearchFieldEnum[] | null | undefined
};

export type ConferenceEmailSettingWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  kind?: EmailKindEnumWhereInputArgument | null | undefined,
  enabled?: BooleanWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  AND?: ConferenceEmailSettingWhereInputArgument[] | null | undefined,
  OR?: ConferenceEmailSettingWhereInputArgument[] | null | undefined,
  NOT?: ConferenceEmailSettingWhereInputArgument | null | undefined
};

export type ConferenceEmailText = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  kind: EmailKindEnum,
  locale: String,
  subject: String | null,
  heading: String | null,
  body: String | null,
  /**
   * Get the conference related to this conferenceEmailText
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference
};

export type ConferenceEmailTextOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  locale?: SortingParameter | null | undefined,
  subject?: SortingParameter | null | undefined,
  heading?: SortingParameter | null | undefined,
  body?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceEmailTextOrderInputArgument | null | undefined
};

/**
 * A column of conferenceEmailText the search can look at
 */
export type ConferenceEmailTextSearchFieldEnum = "id" | "conferenceId" | "locale" | "subject" | "heading" | "body";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceEmailTextSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceEmailTextSearchFieldEnum[] | null | undefined
};

export type ConferenceEmailTextWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  kind?: EmailKindEnumWhereInputArgument | null | undefined,
  locale?: StringWhereInputArgument | null | undefined,
  subject?: StringWhereInputArgument | null | undefined,
  heading?: StringWhereInputArgument | null | undefined,
  body?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  AND?: ConferenceEmailTextWhereInputArgument[] | null | undefined,
  OR?: ConferenceEmailTextWhereInputArgument[] | null | undefined,
  NOT?: ConferenceEmailTextWhereInputArgument | null | undefined
};

export type ConferenceFeatureContent = {
  /**
   * Some committee has an agenda item (paper submission).
   */
  hasAgendaItem: Boolean,
  /**
   * The calendar has a day (calendar).
   */
  hasCalendarDay: Boolean,
  /**
   * The guide sidebar is published (guide).
   */
  hasPublishedGuide: Boolean
};

/**
 * The caller's notification settings in one conference they are on the team of.
 */
export type ConferenceNotificationSettings = {
  /**
   * The caller's membership of that team.
   */
  id: ID,
  conferenceId: ID,
  conferenceTitle: String,
  /**
   * Whether the caller may follow agenda items there (`myFollowableAgendaItems`): they review papers.
   */
  canFollowAgendaItems: Boolean,
  /**
   * The Slack workspace the conference picked; null while it has none, and Slack tells nobody.
   */
  slackWorkspaceName: String | null,
  /**
   * One per topic the caller can be told about there; empty when there is none.
   */
  settings: () => NotificationSetting[]
};

export type ConferenceOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  longTitle?: SortingParameter | null | undefined,
  location?: SortingParameter | null | undefined,
  language?: SortingParameter | null | undefined,
  website?: SortingParameter | null | undefined,
  endConference?: SortingParameter | null | undefined,
  applicationDeadline?: SortingParameter | null | undefined,
  startConference?: SortingParameter | null | undefined,
  state?: SortingParameter | null | undefined,
  imageFileId?: SortingParameter | null | undefined,
  linkToPreparationGuide?: SortingParameter | null | undefined,
  bankAccountHolder?: SortingParameter | null | undefined,
  bankName?: SortingParameter | null | undefined,
  bic?: SortingParameter | null | undefined,
  currency?: SortingParameter | null | undefined,
  feeAmount?: SortingParameter | null | undefined,
  paymentDeadline?: SortingParameter | null | undefined,
  guardianConsentFileId?: SortingParameter | null | undefined,
  iban?: SortingParameter | null | undefined,
  mediaConsentFileId?: SortingParameter | null | undefined,
  postalApartment?: SortingParameter | null | undefined,
  postalCity?: SortingParameter | null | undefined,
  postalCountry?: SortingParameter | null | undefined,
  postalName?: SortingParameter | null | undefined,
  postalStreet?: SortingParameter | null | undefined,
  postalZip?: SortingParameter | null | undefined,
  termsAndConditionsFileId?: SortingParameter | null | undefined,
  unlockPayments?: SortingParameter | null | undefined,
  unlockPostals?: SortingParameter | null | undefined,
  postalLostAfterDays?: SortingParameter | null | undefined,
  postalDeadline?: SortingParameter | null | undefined,
  linkToPaperInbox?: SortingParameter | null | undefined,
  contractFileId?: SortingParameter | null | undefined,
  certificateFileId?: SortingParameter | null | undefined,
  documentLayouts?: SortingParameter | null | undefined,
  registrationDeadlineGracePeriodMinutes?: SortingParameter | null | undefined,
  isOpenPaperSubmission?: SortingParameter | null | undefined,
  nsaIntroductionPapers?: SortingParameter | null | undefined,
  nsaPositionPapers?: SortingParameter | null | undefined,
  nsaWorkingPapers?: SortingParameter | null | undefined,
  nationPositionPapers?: SortingParameter | null | undefined,
  nationWorkingPapers?: SortingParameter | null | undefined,
  reviewFeedbackSurvey?: SortingParameter | null | undefined,
  emblemFileId?: SortingParameter | null | undefined,
  linkToServicesPage?: SortingParameter | null | undefined,
  linkToTeamWiki?: SortingParameter | null | undefined,
  logoFileId?: SortingParameter | null | undefined,
  showCalendar?: SortingParameter | null | undefined,
  timezone?: SortingParameter | null | undefined,
  assignmentReleased?: SortingParameter | null | undefined,
  assignmentReleasedAt?: SortingParameter | null | undefined,
  nametagBinCount?: SortingParameter | null | undefined,
  maxCollectiveGroupSize?: SortingParameter | null | undefined,
  maxGuaranteedSeatsPerForeignSchool?: SortingParameter | null | undefined,
  maxForeignGuaranteedSeatsPercent?: SortingParameter | null | undefined,
  participantMinAge?: SortingParameter | null | undefined,
  participantMaxAge?: SortingParameter | null | undefined,
  supervisorMinAge?: SortingParameter | null | undefined,
  emailsPerSecond?: SortingParameter | null | undefined,
  mcpEnabled?: SortingParameter | null | undefined,
  messagingEnabled?: SortingParameter | null | undefined,
  groupChatsEnabled?: SortingParameter | null | undefined,
  seriesId?: SortingParameter | null | undefined,
  guidePublished?: SortingParameter | null | undefined,
  qrCorporateDesign?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceOrderInputArgument | null | undefined
};

export type ConferenceParticipant = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  userId: ID,
  conferenceId: ID,
  paymentStatus: AdministrativeStatusEnum,
  didAttend: Boolean,
  guardianConsent: AdministrativeStatusEnum,
  mediaConsent: AdministrativeStatusEnum,
  termsAndConditions: AdministrativeStatusEnum,
  mediaConsentStatus: MediaConsentStatusEnum,
  assignedDocumentNumber: Int | null,
  accessCardId: String | null,
  nsaCardNumber: Int,
  messagingSuspended: Boolean,
  postalInfoRead: Boolean,
  postalConfirmedDetails: String | null,
  postalConfirmedOfAge: Boolean | null,
  postalSentAt: DateTime | null,
  postalSentById: String | null,
  postalArrivedAt: DateTime | null,
  paymentInfoRead: Boolean,
  schoolId: ID | null,
  /**
   * Get the conference related to this conferenceParticipant
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the user related to this conferenceParticipant
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the school related to this conferenceParticipant
   */
  school: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined
  }) => School | null,
  /**
   * Get the attendanceEntries related to this conferenceParticipant
   */
  attendanceEntries: (p?: {
    where?: AttendanceEntryWhereInputArgument | null | undefined,
    orderBy?: AttendanceEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceEntrySearchInputArgument | null | undefined
  }) => AttendanceEntry[],
  /**
   * Get the supervisors related to this conferenceParticipant
   */
  supervisors: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSupervisorSearchInputArgument | null | undefined
  }) => ConferenceSupervisor[],
  /**
   * Get the delegationMember related to this conferenceParticipant
   */
  delegationMember: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined
  }) => DelegationMember | null,
  /**
   * Get the singleParticipant related to this conferenceParticipant
   */
  singleParticipant: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined
  }) => SingleParticipant | null,
  /**
   * Get the conferenceSupervisor related to this conferenceParticipant
   */
  conferenceSupervisor: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined
  }) => ConferenceSupervisor | null,
  /**
   * Get the postalScans related to this conferenceParticipant
   */
  postalScans: (p?: {
    where?: PostalScanWhereInputArgument | null | undefined,
    orderBy?: PostalScanOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PostalScanSearchInputArgument | null | undefined
  }) => PostalScan[],
  /**
   * Get the agreementDetails related to this conferenceParticipant
   */
  agreementDetails: (p?: {
    where?: AgreementDetailWhereInputArgument | null | undefined,
    orderBy?: AgreementDetailOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AgreementDetailSearchInputArgument | null | undefined
  }) => AgreementDetail[],
  /**
   * 18 by the start of the conference, so no guardian has to consent; see `isOfAgeAtConference`.
   */
  ofAgeAtConference: Boolean,
  /**
   * What the entrance check finds open for the person, without any scanner session: what their check-in page shows.
   */
  checkIssues: ScanIssue[]
};

export type ConferenceParticipantOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  paymentStatus?: SortingParameter | null | undefined,
  didAttend?: SortingParameter | null | undefined,
  guardianConsent?: SortingParameter | null | undefined,
  mediaConsent?: SortingParameter | null | undefined,
  termsAndConditions?: SortingParameter | null | undefined,
  mediaConsentStatus?: SortingParameter | null | undefined,
  assignedDocumentNumber?: SortingParameter | null | undefined,
  accessCardId?: SortingParameter | null | undefined,
  nsaCardNumber?: SortingParameter | null | undefined,
  messagingSuspended?: SortingParameter | null | undefined,
  postalInfoRead?: SortingParameter | null | undefined,
  postalConfirmedDetails?: SortingParameter | null | undefined,
  postalConfirmedOfAge?: SortingParameter | null | undefined,
  postalSentAt?: SortingParameter | null | undefined,
  postalSentById?: SortingParameter | null | undefined,
  postalArrivedAt?: SortingParameter | null | undefined,
  paymentInfoRead?: SortingParameter | null | undefined,
  schoolId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceParticipantOrderInputArgument | null | undefined
};

/**
 * A column of conferenceParticipant the search can look at
 */
export type ConferenceParticipantSearchFieldEnum = "id" | "userId" | "conferenceId" | "accessCardId" | "postalConfirmedDetails" | "postalSentById" | "schoolId";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceParticipantSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceParticipantSearchFieldEnum[] | null | undefined
};

export type ConferenceParticipantWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  paymentStatus?: AdministrativeStatusEnumWhereInputArgument | null | undefined,
  didAttend?: BooleanWhereInputArgument | null | undefined,
  guardianConsent?: AdministrativeStatusEnumWhereInputArgument | null | undefined,
  mediaConsent?: AdministrativeStatusEnumWhereInputArgument | null | undefined,
  termsAndConditions?: AdministrativeStatusEnumWhereInputArgument | null | undefined,
  mediaConsentStatus?: MediaConsentStatusEnumWhereInputArgument | null | undefined,
  assignedDocumentNumber?: IntWhereInputArgument | null | undefined,
  accessCardId?: StringWhereInputArgument | null | undefined,
  nsaCardNumber?: IntWhereInputArgument | null | undefined,
  messagingSuspended?: BooleanWhereInputArgument | null | undefined,
  postalInfoRead?: BooleanWhereInputArgument | null | undefined,
  postalConfirmedDetails?: StringWhereInputArgument | null | undefined,
  postalConfirmedOfAge?: BooleanWhereInputArgument | null | undefined,
  postalSentAt?: DateTimeWhereInputArgument | null | undefined,
  postalSentById?: StringWhereInputArgument | null | undefined,
  postalArrivedAt?: DateTimeWhereInputArgument | null | undefined,
  paymentInfoRead?: BooleanWhereInputArgument | null | undefined,
  schoolId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  attendanceEntries?: AttendanceEntryWhereInputArgument | null | undefined,
  supervisors?: ConferenceSupervisorWhereInputArgument | null | undefined,
  delegationMember?: DelegationMemberWhereInputArgument | null | undefined,
  singleParticipant?: SingleParticipantWhereInputArgument | null | undefined,
  conferenceSupervisor?: ConferenceSupervisorWhereInputArgument | null | undefined,
  postalScans?: PostalScanWhereInputArgument | null | undefined,
  agreementDetails?: AgreementDetailWhereInputArgument | null | undefined,
  AND?: ConferenceParticipantWhereInputArgument[] | null | undefined,
  OR?: ConferenceParticipantWhereInputArgument[] | null | undefined,
  NOT?: ConferenceParticipantWhereInputArgument | null | undefined
};

export type ConferenceRole = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  kind: ConferenceRoleKindEnum,
  nationAlpha3Code: ID | null,
  name: String | null,
  abbreviation: String | null,
  description: String | null,
  icon: String | null,
  seatAmount: Int | null,
  /**
   * Get the conference related to this conferenceRole
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the nation related to this conferenceRole
   */
  nation: (p?: {
    where?: NationWhereInputArgument | null | undefined,
    orderBy?: NationOrderInputArgument | null | undefined
  }) => Nation | null,
  /**
   * Get the calendarTracks related to this conferenceRole
   */
  calendarTracks: (p?: {
    where?: CalendarTrackWhereInputArgument | null | undefined,
    orderBy?: CalendarTrackOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarTrackSearchInputArgument | null | undefined
  }) => CalendarTrack[],
  /**
   * Get the committees related to this conferenceRole
   */
  committees: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined
  }) => Committee[],
  /**
   * Get the assignedDelegations related to this conferenceRole
   */
  assignedDelegations: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined
  }) => Delegation[],
  /**
   * Get the assignedSingleParticipants related to this conferenceRole
   */
  assignedSingleParticipants: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SingleParticipantSearchInputArgument | null | undefined
  }) => SingleParticipant[],
  /**
   * Get the roleApplications related to this conferenceRole
   */
  roleApplications: (p?: {
    where?: RoleApplicationWhereInputArgument | null | undefined,
    orderBy?: RoleApplicationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: RoleApplicationSearchInputArgument | null | undefined
  }) => RoleApplication[],
  /**
   * Get the appliedSingleParticipants related to this conferenceRole
   */
  appliedSingleParticipants: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SingleParticipantSearchInputArgument | null | undefined
  }) => SingleParticipant[]
};

export type ConferenceRoleKindEnum = "NATION" | "NON_STATE_ACTOR" | "CUSTOM";

export type ConferenceRoleKindEnumWhereInputArgument = {
  eq?: ConferenceRoleKindEnum | null | undefined,
  ne?: ConferenceRoleKindEnum | null | undefined,
  in?: ConferenceRoleKindEnum[] | null | undefined,
  notIn?: ConferenceRoleKindEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: ConferenceRoleKindEnumWhereInputArgument[] | null | undefined,
  OR?: ConferenceRoleKindEnumWhereInputArgument[] | null | undefined,
  NOT?: ConferenceRoleKindEnumWhereInputArgument | null | undefined
};

export type ConferenceRoleOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  nationAlpha3Code?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  abbreviation?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  icon?: SortingParameter | null | undefined,
  seatAmount?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceRoleOrderInputArgument | null | undefined
};

/**
 * A column of conferenceRole the search can look at
 */
export type ConferenceRoleSearchFieldEnum = "id" | "conferenceId" | "nationAlpha3Code" | "name" | "abbreviation" | "description" | "icon";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceRoleSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceRoleSearchFieldEnum[] | null | undefined
};

export type ConferenceRoleWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  kind?: ConferenceRoleKindEnumWhereInputArgument | null | undefined,
  nationAlpha3Code?: IDWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  abbreviation?: StringWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  icon?: StringWhereInputArgument | null | undefined,
  seatAmount?: IntWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  nation?: NationWhereInputArgument | null | undefined,
  calendarTracks?: CalendarTrackWhereInputArgument | null | undefined,
  committees?: CommitteeWhereInputArgument | null | undefined,
  assignedDelegations?: DelegationWhereInputArgument | null | undefined,
  assignedSingleParticipants?: SingleParticipantWhereInputArgument | null | undefined,
  roleApplications?: RoleApplicationWhereInputArgument | null | undefined,
  appliedSingleParticipants?: SingleParticipantWhereInputArgument | null | undefined,
  AND?: ConferenceRoleWhereInputArgument[] | null | undefined,
  OR?: ConferenceRoleWhereInputArgument[] | null | undefined,
  NOT?: ConferenceRoleWhereInputArgument | null | undefined
};

export type ConferenceSchools = {
  schoolId: ID,
  /**
   * The school's name
   */
  school: String,
  delegationCount: Int,
  delegationMembers: Int,
  singleParticipants: Int,
  sumParticipants: Int
};

/**
 * A column of conference the search can look at
 */
export type ConferenceSearchFieldEnum = "id" | "title" | "longTitle" | "location" | "language" | "website" | "imageFileId" | "linkToPreparationGuide" | "bankAccountHolder" | "bankName" | "bic" | "currency" | "guardianConsentFileId" | "iban" | "mediaConsentFileId" | "postalApartment" | "postalCity" | "postalCountry" | "postalName" | "postalStreet" | "postalZip" | "termsAndConditionsFileId" | "linkToPaperInbox" | "contractFileId" | "certificateFileId" | "emblemFileId" | "linkToServicesPage" | "linkToTeamWiki" | "logoFileId" | "timezone" | "seriesId";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceSearchFieldEnum[] | null | undefined
};

export type ConferenceSeries = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  name: String,
  abbreviation: String,
  /**
   * Get the conferences related to this conferenceSeries
   */
  conferences: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[]
};

export type ConferenceSeriesOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  abbreviation?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceSeriesOrderInputArgument | null | undefined
};

/**
 * A column of conferenceSeries the search can look at
 */
export type ConferenceSeriesSearchFieldEnum = "id" | "name" | "abbreviation";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceSeriesSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceSeriesSearchFieldEnum[] | null | undefined
};

export type ConferenceSeriesWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  abbreviation?: StringWhereInputArgument | null | undefined,
  conferences?: ConferenceWhereInputArgument | null | undefined,
  AND?: ConferenceSeriesWhereInputArgument[] | null | undefined,
  OR?: ConferenceSeriesWhereInputArgument[] | null | undefined,
  NOT?: ConferenceSeriesWhereInputArgument | null | undefined
};

export type ConferenceStateEnum = "PRE" | "PARTICIPANT_REGISTRATION" | "PREPARATION" | "ACTIVE" | "POST";

export type ConferenceStateEnumWhereInputArgument = {
  eq?: ConferenceStateEnum | null | undefined,
  ne?: ConferenceStateEnum | null | undefined,
  in?: ConferenceStateEnum[] | null | undefined,
  notIn?: ConferenceStateEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: ConferenceStateEnumWhereInputArgument[] | null | undefined,
  OR?: ConferenceStateEnumWhereInputArgument[] | null | undefined,
  NOT?: ConferenceStateEnumWhereInputArgument | null | undefined
};

export type ConferenceSupervisor = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceParticipantId: ID,
  plansOwnAttendenceAtConference: Boolean,
  connectionCode: String,
  /**
   * Get the conference related to this conferenceSupervisor
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the school related to this conferenceSupervisor
   */
  school: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined
  }) => School | null,
  /**
   * Get the participant related to this conferenceSupervisor
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the user related to this conferenceSupervisor
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the supervised related to this conferenceSupervisor
   */
  supervised: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceParticipantSearchInputArgument | null | undefined
  }) => ConferenceParticipant[],
  /**
   * Get the supervisedDelegationMembers related to this conferenceSupervisor
   */
  supervisedDelegationMembers: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationMemberSearchInputArgument | null | undefined
  }) => DelegationMember[],
  /**
   * Get the supervisedSingleParticipants related to this conferenceSupervisor
   */
  supervisedSingleParticipants: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SingleParticipantSearchInputArgument | null | undefined
  }) => SingleParticipant[],
  /**
   * The people of the application the plausibility checks find something about (a profile the account form refuses, an age outside the conference's range for their role). Sending the application is refused while there are any, unless participant care sends it, who may override them; empty once it was sent. For a supervisor, sending is confirming they attend in person (`plansOwnAttendenceAtConference`), judged by `supervisorMinAge`.
   */
  applicationBlockers: () => ApplicationBlocker[]
};

export type ConferenceSupervisorOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  plansOwnAttendenceAtConference?: SortingParameter | null | undefined,
  connectionCode?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ConferenceSupervisorOrderInputArgument | null | undefined
};

/**
 * A column of conferenceSupervisor the search can look at
 */
export type ConferenceSupervisorSearchFieldEnum = "id" | "conferenceParticipantId" | "connectionCode";

/**
 * Finds rows similar to `term`, closest first
 */
export type ConferenceSupervisorSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ConferenceSupervisorSearchFieldEnum[] | null | undefined
};

export type ConferenceSupervisorWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  plansOwnAttendenceAtConference?: BooleanWhereInputArgument | null | undefined,
  connectionCode?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  supervised?: ConferenceParticipantWhereInputArgument | null | undefined,
  supervisedDelegationMembers?: DelegationMemberWhereInputArgument | null | undefined,
  supervisedSingleParticipants?: SingleParticipantWhereInputArgument | null | undefined,
  AND?: ConferenceSupervisorWhereInputArgument[] | null | undefined,
  OR?: ConferenceSupervisorWhereInputArgument[] | null | undefined,
  NOT?: ConferenceSupervisorWhereInputArgument | null | undefined
};

export type ConferenceWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  longTitle?: StringWhereInputArgument | null | undefined,
  location?: StringWhereInputArgument | null | undefined,
  language?: StringWhereInputArgument | null | undefined,
  website?: StringWhereInputArgument | null | undefined,
  endConference?: DateTimeWhereInputArgument | null | undefined,
  applicationDeadline?: DateTimeWhereInputArgument | null | undefined,
  startConference?: DateTimeWhereInputArgument | null | undefined,
  state?: ConferenceStateEnumWhereInputArgument | null | undefined,
  imageFileId?: IDWhereInputArgument | null | undefined,
  linkToPreparationGuide?: StringWhereInputArgument | null | undefined,
  bankAccountHolder?: StringWhereInputArgument | null | undefined,
  bankName?: StringWhereInputArgument | null | undefined,
  bic?: StringWhereInputArgument | null | undefined,
  currency?: StringWhereInputArgument | null | undefined,
  feeAmount?: FloatWhereInputArgument | null | undefined,
  paymentDeadline?: DateTimeWhereInputArgument | null | undefined,
  guardianConsentFileId?: IDWhereInputArgument | null | undefined,
  iban?: StringWhereInputArgument | null | undefined,
  mediaConsentFileId?: IDWhereInputArgument | null | undefined,
  postalApartment?: StringWhereInputArgument | null | undefined,
  postalCity?: StringWhereInputArgument | null | undefined,
  postalCountry?: StringWhereInputArgument | null | undefined,
  postalName?: StringWhereInputArgument | null | undefined,
  postalStreet?: StringWhereInputArgument | null | undefined,
  postalZip?: StringWhereInputArgument | null | undefined,
  termsAndConditionsFileId?: IDWhereInputArgument | null | undefined,
  unlockPayments?: BooleanWhereInputArgument | null | undefined,
  unlockPostals?: BooleanWhereInputArgument | null | undefined,
  postalLostAfterDays?: IntWhereInputArgument | null | undefined,
  postalDeadline?: DateTimeWhereInputArgument | null | undefined,
  linkToPaperInbox?: StringWhereInputArgument | null | undefined,
  contractFileId?: IDWhereInputArgument | null | undefined,
  certificateFileId?: IDWhereInputArgument | null | undefined,
  documentLayouts?: JSONWhereInputArgument | null | undefined,
  registrationDeadlineGracePeriodMinutes?: IntWhereInputArgument | null | undefined,
  isOpenPaperSubmission?: BooleanWhereInputArgument | null | undefined,
  nsaIntroductionPapers?: BooleanWhereInputArgument | null | undefined,
  nsaPositionPapers?: BooleanWhereInputArgument | null | undefined,
  nsaWorkingPapers?: BooleanWhereInputArgument | null | undefined,
  nationPositionPapers?: BooleanWhereInputArgument | null | undefined,
  nationWorkingPapers?: BooleanWhereInputArgument | null | undefined,
  reviewFeedbackSurvey?: BooleanWhereInputArgument | null | undefined,
  emblemFileId?: IDWhereInputArgument | null | undefined,
  linkToServicesPage?: StringWhereInputArgument | null | undefined,
  linkToTeamWiki?: StringWhereInputArgument | null | undefined,
  logoFileId?: IDWhereInputArgument | null | undefined,
  showCalendar?: BooleanWhereInputArgument | null | undefined,
  timezone?: StringWhereInputArgument | null | undefined,
  assignmentReleased?: BooleanWhereInputArgument | null | undefined,
  assignmentReleasedAt?: DateTimeWhereInputArgument | null | undefined,
  nametagBinCount?: IntWhereInputArgument | null | undefined,
  maxCollectiveGroupSize?: IntWhereInputArgument | null | undefined,
  maxGuaranteedSeatsPerForeignSchool?: IntWhereInputArgument | null | undefined,
  maxForeignGuaranteedSeatsPercent?: IntWhereInputArgument | null | undefined,
  participantMinAge?: IntWhereInputArgument | null | undefined,
  participantMaxAge?: IntWhereInputArgument | null | undefined,
  supervisorMinAge?: IntWhereInputArgument | null | undefined,
  emailsPerSecond?: IntWhereInputArgument | null | undefined,
  mcpEnabled?: BooleanWhereInputArgument | null | undefined,
  messagingEnabled?: BooleanWhereInputArgument | null | undefined,
  groupChatsEnabled?: BooleanWhereInputArgument | null | undefined,
  seriesId?: IDWhereInputArgument | null | undefined,
  guidePublished?: BooleanWhereInputArgument | null | undefined,
  qrCorporateDesign?: BooleanWhereInputArgument | null | undefined,
  series?: ConferenceSeriesWhereInputArgument | null | undefined,
  imageFile?: StoredFileWhereInputArgument | null | undefined,
  emblemFile?: StoredFileWhereInputArgument | null | undefined,
  logoFile?: StoredFileWhereInputArgument | null | undefined,
  contractFile?: StoredFileWhereInputArgument | null | undefined,
  guardianConsentFile?: StoredFileWhereInputArgument | null | undefined,
  mediaConsentFile?: StoredFileWhereInputArgument | null | undefined,
  termsAndConditionsFile?: StoredFileWhereInputArgument | null | undefined,
  certificateFile?: StoredFileWhereInputArgument | null | undefined,
  guideOutline?: GuideOutlineWhereInputArgument | null | undefined,
  WaitingListEntry?: WaitingListEntryWhereInputArgument | null | undefined,
  calendarDays?: CalendarDayWhereInputArgument | null | undefined,
  calendarTracks?: CalendarTrackWhereInputArgument | null | undefined,
  committees?: CommitteeWhereInputArgument | null | undefined,
  conferenceSupervisors?: ConferenceSupervisorWhereInputArgument | null | undefined,
  conferenceParticipants?: ConferenceParticipantWhereInputArgument | null | undefined,
  delegationMembers?: DelegationMemberWhereInputArgument | null | undefined,
  delegations?: DelegationWhereInputArgument | null | undefined,
  roles?: ConferenceRoleWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  paymentTransactions?: PaymentTransactionWhereInputArgument | null | undefined,
  places?: PlaceWhereInputArgument | null | undefined,
  resolutions?: ResolutionWhereInputArgument | null | undefined,
  singleParticipants?: SingleParticipantWhereInputArgument | null | undefined,
  surveyQuestions?: SurveyQuestionWhereInputArgument | null | undefined,
  teamMemberInvitations?: TeamMemberInvitationWhereInputArgument | null | undefined,
  teamMembers?: TeamMemberWhereInputArgument | null | undefined,
  AND?: ConferenceWhereInputArgument[] | null | undefined,
  OR?: ConferenceWhereInputArgument[] | null | undefined,
  NOT?: ConferenceWhereInputArgument | null | undefined
};

/**
 * One indicator of a topic group for the compared countries.
 */
export type CountryComparisonIndicator = {
  id: ID,
  indicator: String,
  group: CountryIndicatorGroup,
  /**
   * How many countries have a figure from the last ten years.
   */
  worldCount: Int,
  worldMedian: Float | null,
  /**
   * The compared countries, in the order asked for.
   */
  countries: () => CountryStanding[]
};

/**
 * The most recent World Bank figure of one indicator for one country.
 */
export type CountryIndicator = {
  id: ID,
  alpha3Code: String,
  /**
   * The World Bank's indicator code, e.g. SP.POP.TOTL.
   */
  indicator: String,
  /**
   * Null when the World Bank has no figure from the last ten years.
   */
  value: Float | null,
  /**
   * The year the value is for.
   */
  year: Int | null
};

/**
 * A topic tab of comparing countries.
 */
export type CountryIndicatorGroup = "governance" | "economy" | "society" | "climateSecurity";

/**
 * One country's figure of one indicator and where it stands. Rank 1 is the highest value; it says nothing about better or worse. Ranks count only countries with a figure from the last ten years.
 */
export type CountryStanding = {
  id: ID,
  alpha3Code: String,
  value: Float | null,
  year: Int | null,
  worldRank: Int | null,
  /**
   * The UN regional group; null for a country that is no UN member state.
   */
  regionalGroup: String | null,
  regionRank: Int | null,
  regionCount: Int | null,
  regionMedian: Float | null
};

export type CreateInvitationInput = {
  email: String,
  role: TeamRoleEnum
};

export type CreateInvitationsResult = {
  created: () => CreatedInvitation[],
  errors: () => InvitationError[]
};

export type CreatePaperReviewResult = {
  reviewId: String,
  pieceUnlocked: Boolean,
  unlockedPieceData: () => UnlockedPieceData | null,
  /**
   * True once per reviewer, with their first review on a team that hears of changes on the papers it reviewed: the app explains that then.
   */
  showReviewedPapersHint: Boolean
};

export type CreatedInvitation = {
  /**
   * The invitation's id, also for someone added directly.
   */
  id: ID,
  email: String,
  role: TeamRoleEnum,
  /**
   * Plaintext, for copy-to-clipboard. Null when the user was added directly.
   */
  token: String | null,
  expiresAt: DateTime,
  /**
   * An existing account joined the team right away; nothing was mailed.
   */
  addedDirectly: Boolean
};

/**
 * One group of a grouped data table.
 */
export type DataTableGroup = {
  /**
   * What names the group (`#lib/dataGrid/grouping`): the value, a day, month or year, or the lower end of a range; null for the rows without one.
   */
  value: String | null,
  /**
   * How many rows the group holds.
   */
  count: Int
};

/**
 * One page of a data table: the rows the table shows, in its order.
 */
export type DataTablePage = {
  /**
   * The page's rows, in order.
   */
  ids: ID[],
  /**
   * Whether another page follows.
   */
  hasMore: Boolean,
  /**
   * Every row the search and filter match within the group, across all pages.
   */
  total: Int,
  /**
   * The rows' column values by column id, in order, for the tables that answer them (schools); null for the others, whose rows are read through their own queries by id.
   */
  values: JSON[] | null
};

/**
 * A point in time, ISO 8601 text
 */
export type DateTime = Date;

export type DateTimeWhereInputArgument = {
  eq?: DateTime | null | undefined,
  ne?: DateTime | null | undefined,
  in?: DateTime[] | null | undefined,
  notIn?: DateTime[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  gt?: DateTime | null | undefined,
  gte?: DateTime | null | undefined,
  lt?: DateTime | null | undefined,
  lte?: DateTime | null | undefined,
  AND?: DateTimeWhereInputArgument[] | null | undefined,
  OR?: DateTimeWhereInputArgument[] | null | undefined,
  NOT?: DateTimeWhereInputArgument | null | undefined
};

export type DateWhereInputArgument = {
  eq?: Date | null | undefined,
  ne?: Date | null | undefined,
  in?: Date[] | null | undefined,
  notIn?: Date[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  gt?: Date | null | undefined,
  gte?: Date | null | undefined,
  lt?: Date | null | undefined,
  lte?: Date | null | undefined,
  AND?: DateWhereInputArgument[] | null | undefined,
  OR?: DateWhereInputArgument[] | null | undefined,
  NOT?: DateWhereInputArgument | null | undefined
};

/**
 * A decimal number as text, e.g. "19.99", with every digit it has. Arguments also take numbers, which clients may have rounded.
 */
export type Decimal = string;

export type DecimalWhereInputArgument = {
  eq?: Decimal | number | null | undefined,
  ne?: Decimal | number | null | undefined,
  in?: (Decimal | number)[] | null | undefined,
  notIn?: (Decimal | number)[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  gt?: Decimal | number | null | undefined,
  gte?: Decimal | number | null | undefined,
  lt?: Decimal | number | null | undefined,
  lte?: Decimal | number | null | undefined,
  AND?: DecimalWhereInputArgument[] | null | undefined,
  OR?: DecimalWhereInputArgument[] | null | undefined,
  NOT?: DecimalWhereInputArgument | null | undefined
};

export type Delegation = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  entryCode: String,
  applied: Boolean,
  motivation: String | null,
  experience: String | null,
  assignedRoleId: ID | null,
  memberCount: Int,
  /**
   * Get the assignedRole related to this delegation
   */
  assignedRole: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null,
  /**
   * Get the conference related to this delegation
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the appliedForRoles related to this delegation
   */
  appliedForRoles: (p?: {
    where?: RoleApplicationWhereInputArgument | null | undefined,
    orderBy?: RoleApplicationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: RoleApplicationSearchInputArgument | null | undefined
  }) => RoleApplication[],
  /**
   * Get the assignmentReview related to this delegation
   */
  assignmentReview: (p?: {
    where?: AssignmentReviewWhereInputArgument | null | undefined,
    orderBy?: AssignmentReviewOrderInputArgument | null | undefined
  }) => AssignmentReview | null,
  /**
   * Get the members related to this delegation
   */
  members: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationMemberSearchInputArgument | null | undefined
  }) => DelegationMember[],
  /**
   * Get the papers related to this delegation
   */
  papers: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperSearchInputArgument | null | undefined
  }) => Paper[],
  /**
   * The people of the application the plausibility checks find something about (a profile the account form refuses, an age outside the conference's range for their role). Sending the application is refused while there are any, unless participant care sends it, who may override them; empty once it was sent.
   */
  applicationBlockers: () => ApplicationBlocker[]
};

export type DelegationMember = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  delegationId: ID,
  conferenceParticipantId: ID,
  isHeadDelegate: Boolean,
  assignedCommitteeId: ID | null,
  /**
   * Get the assignedCommittee related to this delegationMember
   */
  assignedCommittee: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined
  }) => Committee | null,
  /**
   * Get the conference related to this delegationMember
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the delegation related to this delegationMember
   */
  delegation: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined
  }) => Delegation,
  /**
   * Get the participant related to this delegationMember
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the school related to this delegationMember
   */
  school: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined
  }) => School | null,
  /**
   * Get the user related to this delegationMember
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the supervisors related to this delegationMember
   */
  supervisors: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSupervisorSearchInputArgument | null | undefined
  }) => ConferenceSupervisor[]
};

export type DelegationMemberOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  isHeadDelegate?: SortingParameter | null | undefined,
  assignedCommitteeId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: DelegationMemberOrderInputArgument | null | undefined
};

/**
 * A column of delegationMember the search can look at
 */
export type DelegationMemberSearchFieldEnum = "id" | "delegationId" | "conferenceParticipantId" | "assignedCommitteeId";

/**
 * Finds rows similar to `term`, closest first
 */
export type DelegationMemberSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: DelegationMemberSearchFieldEnum[] | null | undefined
};

export type DelegationMemberWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  isHeadDelegate?: BooleanWhereInputArgument | null | undefined,
  assignedCommitteeId?: IDWhereInputArgument | null | undefined,
  assignedCommittee?: CommitteeWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  supervisors?: ConferenceSupervisorWhereInputArgument | null | undefined,
  AND?: DelegationMemberWhereInputArgument[] | null | undefined,
  OR?: DelegationMemberWhereInputArgument[] | null | undefined,
  NOT?: DelegationMemberWhereInputArgument | null | undefined
};

export type DelegationOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  entryCode?: SortingParameter | null | undefined,
  applied?: SortingParameter | null | undefined,
  motivation?: SortingParameter | null | undefined,
  experience?: SortingParameter | null | undefined,
  assignedRoleId?: SortingParameter | null | undefined,
  memberCount?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: DelegationOrderInputArgument | null | undefined
};

/**
 * What the join form shows about a delegation before somebody joins it.
 */
export type DelegationPreview = {
  id: String,
  conferenceId: String,
  entryCode: String,
  /**
   * The head delegate's own school, which the join form offers the newcomer.
   */
  headDelegateSchoolId: String | null,
  headDelegateSchoolName: String | null,
  /**
   * The members' own schools, most common first.
   */
  schools: String[],
  memberCount: Int,
  headDelegateFullName: String,
  /**
   * An applied delegation takes nobody new.
   */
  applied: Boolean,
  conferenceTitle: String
};

/**
 * A column of delegation the search can look at
 */
export type DelegationSearchFieldEnum = "id" | "conferenceId" | "entryCode" | "motivation" | "experience" | "assignedRoleId";

/**
 * Finds rows similar to `term`, closest first
 */
export type DelegationSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: DelegationSearchFieldEnum[] | null | undefined
};

export type DelegationWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  entryCode?: StringWhereInputArgument | null | undefined,
  applied?: BooleanWhereInputArgument | null | undefined,
  motivation?: StringWhereInputArgument | null | undefined,
  experience?: StringWhereInputArgument | null | undefined,
  assignedRoleId?: IDWhereInputArgument | null | undefined,
  memberCount?: IntWhereInputArgument | null | undefined,
  assignedRole?: ConferenceRoleWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  appliedForRoles?: RoleApplicationWhereInputArgument | null | undefined,
  assignmentReview?: AssignmentReviewWhereInputArgument | null | undefined,
  members?: DelegationMemberWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  AND?: DelegationWhereInputArgument[] | null | undefined,
  OR?: DelegationWhereInputArgument[] | null | undefined,
  NOT?: DelegationWhereInputArgument | null | undefined
};

/**
 * How sending the summary by hand went: `SENT`, `NOTHING` when nothing waits, `UNAVAILABLE` when neither the mail service nor Slack took it.
 */
export type DigestPreviewResult = "SENT" | "NOTHING" | "UNAVAILABLE";

/**
 * An email address as the HTML standard defines it (https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address). Lowercased.
 */
export type EmailAddress = string;

export type EmailKindEnum = "DELEGATION_CREATED" | "DELEGATION_JOINED" | "DELEGATION_MEMBER_JOINED" | "APPLICATION_SENT" | "WAITING_LIST_REGISTERED" | "SUPERVISOR_CONNECTED" | "SURVEY_PUBLISHED" | "ASSIGNMENT_ACCEPTED" | "ASSIGNMENT_REJECTED" | "SUPERVISOR_ASSIGNMENT_SUMMARY" | "WAITING_LIST_SEATED" | "POSTAL_UNLOCKED" | "PAYMENT_UNLOCKED" | "POSTAL_RECEIVED" | "PAYMENT_RECEIVED" | "PAPERWORK_PROBLEM" | "APPLICATION_DEADLINE_REMINDER" | "OPEN_ISSUES_REMINDER" | "PHONE_READY_REMINDER" | "SURVEY_REMINDER" | "PAYMENT_DEADLINE_REMINDER" | "POSTAL_DEADLINE_REMINDER" | "CHASE_INTRO_REMINDER" | "CERTIFICATE_AVAILABLE" | "SUPERVISOR_STUDENT_LINKED" | "PAPER_REVIEWED" | "TEAM_INVITATION" | "TEAM_WELCOME" | "BADGE_FOUND" | "UNREAD_MESSAGES" | "ANNOUNCEMENT" | "CHAT_REPORTED" | "PAPER_SUBMITTED" | "SCAN_PROBLEM" | "ACCOUNT_CHANGED" | "TEAM_KICKOFF" | "PAPER_NOT_REVIEWED";

export type EmailKindEnumWhereInputArgument = {
  eq?: EmailKindEnum | null | undefined,
  ne?: EmailKindEnum | null | undefined,
  in?: EmailKindEnum[] | null | undefined,
  notIn?: EmailKindEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: EmailKindEnumWhereInputArgument[] | null | undefined,
  OR?: EmailKindEnumWhereInputArgument[] | null | undefined,
  NOT?: EmailKindEnumWhereInputArgument | null | undefined
};

/**
 * What the log says about one kind of automatic mail in a conference.
 */
export type EmailKindStats = {
  kind: EmailKindEnum,
  sent: Int,
  failed: Int,
  skipped: Int
};

export type EmailLog = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  kind: EmailKindEnum,
  userId: ID | null,
  subjectKey: String,
  trigger: EmailTriggerEnum,
  sentById: ID | null,
  status: EmailStatusEnum,
  email: String | null,
  attempts: Int,
  error: String | null,
  sentAt: DateTime | null,
  /**
   * Get the conference related to this emailLog
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the user related to this emailLog
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null,
  /**
   * Get the sentBy related to this emailLog
   */
  sentBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null
};

export type EmailLogOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  subjectKey?: SortingParameter | null | undefined,
  trigger?: SortingParameter | null | undefined,
  sentById?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  email?: SortingParameter | null | undefined,
  attempts?: SortingParameter | null | undefined,
  error?: SortingParameter | null | undefined,
  sentAt?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: EmailLogOrderInputArgument | null | undefined
};

/**
 * A column of emailLog the search can look at
 */
export type EmailLogSearchFieldEnum = "id" | "conferenceId" | "userId" | "subjectKey" | "sentById" | "email" | "error";

/**
 * Finds rows similar to `term`, closest first
 */
export type EmailLogSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: EmailLogSearchFieldEnum[] | null | undefined
};

export type EmailLogWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  kind?: EmailKindEnumWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  subjectKey?: StringWhereInputArgument | null | undefined,
  trigger?: EmailTriggerEnumWhereInputArgument | null | undefined,
  sentById?: IDWhereInputArgument | null | undefined,
  status?: EmailStatusEnumWhereInputArgument | null | undefined,
  email?: StringWhereInputArgument | null | undefined,
  attempts?: IntWhereInputArgument | null | undefined,
  error?: StringWhereInputArgument | null | undefined,
  sentAt?: DateTimeWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  sentBy?: UserWhereInputArgument | null | undefined,
  AND?: EmailLogWhereInputArgument[] | null | undefined,
  OR?: EmailLogWhereInputArgument[] | null | undefined,
  NOT?: EmailLogWhereInputArgument | null | undefined
};

export type EmailPreview = {
  subject: String,
  html: String
};

export type EmailStatusEnum = "SENDING" | "SENT" | "FAILED" | "SKIPPED";

export type EmailStatusEnumWhereInputArgument = {
  eq?: EmailStatusEnum | null | undefined,
  ne?: EmailStatusEnum | null | undefined,
  in?: EmailStatusEnum[] | null | undefined,
  notIn?: EmailStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: EmailStatusEnumWhereInputArgument[] | null | undefined,
  OR?: EmailStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: EmailStatusEnumWhereInputArgument | null | undefined
};

export type EmailStatusResult = {
  /**
   * The address, trimmed and lowercased.
   */
  email: String,
  status: TeamInvitationEmailStatus
};

export type EmailTriggerEnum = "AUTOMATIC" | "MANUAL";

export type EmailTriggerEnumWhereInputArgument = {
  eq?: EmailTriggerEnum | null | undefined,
  ne?: EmailTriggerEnum | null | undefined,
  in?: EmailTriggerEnum[] | null | undefined,
  notIn?: EmailTriggerEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: EmailTriggerEnumWhereInputArgument[] | null | undefined,
  OR?: EmailTriggerEnumWhereInputArgument[] | null | undefined,
  NOT?: EmailTriggerEnumWhereInputArgument | null | undefined
};

/**
 * The conference's entrance on one day, as counts.
 */
export type EntranceSummary = {
  /**
   * People holding a seat in the conference.
   */
  expected: Int,
  /**
   * Of them, how many passed the entrance check of a checking session since then.
   */
  checkedIn: Int,
  /**
   * Of them, how many are under 18 at the conference's start and their guardians' consent is not done.
   */
  minorsWithoutConsent: Int
};

export type FlagCollectionData = {
  flags: () => FlagProgress[],
  stats: () => FlagCollectionStats
};

export type FlagCollectionStats = {
  totalFlags: Int,
  completedFlags: Int,
  totalPieces: Int,
  foundPieces: Int,
  unlockedPieces: Int
};

export type FlagPiece = {
  id: String,
  agendaItemId: String | null,
  agendaItemTitle: String | null,
  committeeAbbreviation: String | null,
  /**
   * Locked until the paper is submitted, unlocked then, found once it is reviewed.
   */
  state: FlagPieceState
};

export type FlagPieceState = "LOCKED" | "UNLOCKED" | "FOUND";

export type FlagProgress = {
  id: String,
  type: FlagType,
  alpha2Code: String | null,
  alpha3Code: String | null,
  name: String,
  abbreviation: String | null,
  icon: String | null,
  totalPieces: Int,
  foundPieces: Int,
  unlockedPieces: Int,
  pieces: () => FlagPiece[],
  isComplete: Boolean
};

export type FlagType = "NATION" | "NSA";

export type FlagTypeForUnlock = "NATION" | "NSA";

export type FloatWhereInputArgument = {
  eq?: Float | null | undefined,
  ne?: Float | null | undefined,
  in?: Float[] | null | undefined,
  notIn?: Float[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  gt?: Float | null | undefined,
  gte?: Float | null | undefined,
  lt?: Float | null | undefined,
  lte?: Float | null | undefined,
  AND?: FloatWhereInputArgument[] | null | undefined,
  OR?: FloatWhereInputArgument[] | null | undefined,
  NOT?: FloatWhereInputArgument | null | undefined
};

/**
 * An agenda item of the conference and whether and how the caller follows it. Not followed, the channels read as a new follow would tell.
 */
export type FollowableAgendaItem = {
  /**
   * The agenda item.
   */
  id: ID,
  title: String,
  committeeId: ID,
  committeeAbbreviation: String,
  committeeName: String,
  /**
   * The caller is a chair or consultant of its committee: its papers are in their summary anyway.
   */
  ownCommittee: Boolean,
  following: Boolean,
  email: Boolean,
  slack: Boolean,
  digest: Boolean,
  /**
   * The webhook of the caller it calls, if any (`myNotificationWebhooks`).
   */
  webhookId: ID | null
};

export type FoodPreferenceEnum = "OMNIVORE" | "VEGETARIAN" | "VEGAN";

export type FoodPreferenceEnumWhereInputArgument = {
  eq?: FoodPreferenceEnum | null | undefined,
  ne?: FoodPreferenceEnum | null | undefined,
  in?: FoodPreferenceEnum[] | null | undefined,
  notIn?: FoodPreferenceEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: FoodPreferenceEnumWhereInputArgument[] | null | undefined,
  OR?: FoodPreferenceEnumWhereInputArgument[] | null | undefined,
  NOT?: FoodPreferenceEnumWhereInputArgument | null | undefined
};

export type GenderEnum = "MALE" | "FEMALE" | "DIVERSE" | "NO_STATEMENT";

export type GenderEnumWhereInputArgument = {
  eq?: GenderEnum | null | undefined,
  ne?: GenderEnum | null | undefined,
  in?: GenderEnum[] | null | undefined,
  notIn?: GenderEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: GenderEnumWhereInputArgument[] | null | undefined,
  OR?: GenderEnumWhereInputArgument[] | null | undefined,
  NOT?: GenderEnumWhereInputArgument | null | undefined
};

export type GuideAudienceInput = {
  type: GuideAudienceType,
  /**
   * With `customRoles`: custom roles of the conference (at least one).
   */
  roleIds?: ID[] | null | undefined
};

/**
 * Who a section or entry is for; supervisors and the team see everything.
 */
export type GuideAudienceType = "everyone" | "delegates" | "nonStateActors" | "customRoles" | "supervisors";

/**
 * A conference's committee template against its committees.
 */
export type GuideCommitteeMatrixView = {
  /**
   * Without one, the committee and agenda item pages.
   */
  hasTemplate: Boolean,
  committees: () => GuideMatrixCommittee[],
  rows: () => GuideMatrixRow[]
};

export type GuideConferenceTitle = {
  id: ID,
  title: String
};

export type GuideEntryView = {
  /**
   * Unique in the guide: a page shared by sections has one each.
   */
  key: String,
  pageId: ID,
  title: String,
  indent: Int
};

export type GuideFileUrl = {
  fileId: ID,
  url: String,
  fileName: String | null
};

export type GuideHeadingView = {
  /**
   * The heading's id in the page, for links into it.
   */
  anchor: String,
  level: Int,
  text: String
};

/**
 * A page text as Markdown, for assistants.
 */
export type GuideMarkdown = {
  markdown: String,
  /**
   * The rich blocks Markdown has no syntax for (callout, toggle, button, embed), left out of `markdown`. Read `content` (TipTap JSON) to see them; writing Markdown over them needs `replaceRichBlocks`.
   */
  omittedBlocks: String[]
};

export type GuideMatrixCell = {
  /**
   * page, missing (create it with ensureGuidePageOf for the committee or agenda item) or none (the committee has fewer agenda items).
   */
  kind: String,
  pageId: ID | null,
  title: String | null,
  state: GuidePageState | null,
  committeeId: ID | null,
  agendaItemId: ID | null
};

export type GuideMatrixCommittee = {
  id: ID,
  name: String,
  abbreviation: String,
  /**
   * Its own pages published as they stand.
   */
  published: Int,
  /**
   * Its own pages the template asks for.
   */
  total: Int
};

export type GuideMatrixPage = {
  id: ID,
  title: String,
  state: GuidePageState
};

export type GuideMatrixRow = {
  /**
   * shared (one page for all), committeePage or agendaItem.
   */
  kind: String,
  key: String,
  label: String | null,
  /**
   * The agenda item number (agendaItem).
   */
  number: Int | null,
  /**
   * The shared page.
   */
  page: () => GuideMatrixPage | null,
  /**
   * One per committee, in their order.
   */
  cells: () => GuideMatrixCell[]
};

export type GuideOutline = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  draft: JSON,
  draftUpdatedAt: DateTime,
  draftUpdatedById: String | null,
  published: JSON | null,
  publishedAt: DateTime | null,
  publishedById: String | null,
  /**
   * Get the conference related to this guideOutline
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the versions related to this guideOutline
   */
  versions: (p?: {
    where?: GuideOutlineVersionWhereInputArgument | null | undefined,
    orderBy?: GuideOutlineVersionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: GuideOutlineVersionSearchInputArgument | null | undefined
  }) => GuideOutlineVersion[]
};

/**
 * The sidebar draft after a change.
 */
export type GuideOutlineDraftChange = {
  /**
   * The whole draft (`#lib/guide/outline`).
   */
  draft: JSON,
  /**
   * Pass it as `expectedDraftUpdatedAt` with the next change.
   */
  draftUpdatedAt: DateTime,
  /**
   * The section a change created.
   */
  sectionId: String | null
};

export type GuideOutlineOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  draft?: SortingParameter | null | undefined,
  draftUpdatedAt?: SortingParameter | null | undefined,
  draftUpdatedById?: SortingParameter | null | undefined,
  published?: SortingParameter | null | undefined,
  publishedAt?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: GuideOutlineOrderInputArgument | null | undefined
};

/**
 * A column of guideOutline the search can look at
 */
export type GuideOutlineSearchFieldEnum = "id" | "conferenceId" | "draftUpdatedById" | "publishedById";

/**
 * Finds rows similar to `term`, closest first
 */
export type GuideOutlineSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: GuideOutlineSearchFieldEnum[] | null | undefined
};

export type GuideOutlineVersion = {
  id: ID,
  createdAt: DateTime,
  outlineId: ID,
  number: Int,
  outline: JSON,
  publishedById: String | null,
  /**
   * Get the guideOutline related to this guideOutlineVersion
   */
  guideOutline: (p?: {
    where?: GuideOutlineWhereInputArgument | null | undefined,
    orderBy?: GuideOutlineOrderInputArgument | null | undefined
  }) => GuideOutline
};

export type GuideOutlineVersionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  outlineId?: SortingParameter | null | undefined,
  number?: SortingParameter | null | undefined,
  outline?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: GuideOutlineVersionOrderInputArgument | null | undefined
};

/**
 * A column of guideOutlineVersion the search can look at
 */
export type GuideOutlineVersionSearchFieldEnum = "id" | "outlineId" | "publishedById";

/**
 * Finds rows similar to `term`, closest first
 */
export type GuideOutlineVersionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: GuideOutlineVersionSearchFieldEnum[] | null | undefined
};

export type GuideOutlineVersionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  outlineId?: IDWhereInputArgument | null | undefined,
  number?: IntWhereInputArgument | null | undefined,
  outline?: JSONWhereInputArgument | null | undefined,
  publishedById?: StringWhereInputArgument | null | undefined,
  guideOutline?: GuideOutlineWhereInputArgument | null | undefined,
  AND?: GuideOutlineVersionWhereInputArgument[] | null | undefined,
  OR?: GuideOutlineVersionWhereInputArgument[] | null | undefined,
  NOT?: GuideOutlineVersionWhereInputArgument | null | undefined
};

export type GuideOutlineWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  draft?: JSONWhereInputArgument | null | undefined,
  draftUpdatedAt?: DateTimeWhereInputArgument | null | undefined,
  draftUpdatedById?: StringWhereInputArgument | null | undefined,
  published?: JSONWhereInputArgument | null | undefined,
  publishedAt?: DateTimeWhereInputArgument | null | undefined,
  publishedById?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  versions?: GuideOutlineVersionWhereInputArgument | null | undefined,
  AND?: GuideOutlineWhereInputArgument[] | null | undefined,
  OR?: GuideOutlineWhereInputArgument[] | null | undefined,
  NOT?: GuideOutlineWhereInputArgument | null | undefined
};

export type GuidePage = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  kind: GuidePageKindEnum,
  seriesId: ID | null,
  year: Int | null,
  conferenceId: ID | null,
  committeeId: ID | null,
  agendaItemId: ID | null,
  title: String,
  content: JSON,
  draftUpdatedAt: DateTime,
  draftUpdatedById: String | null,
  publishedVersionId: ID | null,
  publishedSeriesId: ID | null,
  publishedYear: Int | null,
  publishedConferenceId: ID | null,
  /**
   * Get the series related to this guidePage
   */
  series: (p?: {
    where?: ConferenceSeriesWhereInputArgument | null | undefined,
    orderBy?: ConferenceSeriesOrderInputArgument | null | undefined
  }) => ConferenceSeries | null,
  /**
   * Get the conference related to this guidePage
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference | null,
  /**
   * Get the committee related to this guidePage
   */
  committee: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined
  }) => Committee | null,
  /**
   * Get the agendaItem related to this guidePage
   */
  agendaItem: (p?: {
    where?: CommitteeAgendaItemWhereInputArgument | null | undefined,
    orderBy?: CommitteeAgendaItemOrderInputArgument | null | undefined
  }) => CommitteeAgendaItem | null,
  /**
   * Get the publishedVersion related to this guidePage
   */
  publishedVersion: (p?: {
    where?: GuidePageVersionWhereInputArgument | null | undefined,
    orderBy?: GuidePageVersionOrderInputArgument | null | undefined
  }) => GuidePageVersion | null,
  /**
   * Get the publishedSeries related to this guidePage
   */
  publishedSeries: (p?: {
    where?: ConferenceSeriesWhereInputArgument | null | undefined,
    orderBy?: ConferenceSeriesOrderInputArgument | null | undefined
  }) => ConferenceSeries | null,
  /**
   * Get the publishedConference related to this guidePage
   */
  publishedConference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference | null,
  /**
   * Get the versions related to this guidePage
   */
  versions: (p?: {
    where?: GuidePageVersionWhereInputArgument | null | undefined,
    orderBy?: GuidePageVersionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: GuidePageVersionSearchInputArgument | null | undefined
  }) => GuidePageVersion[],
  /**
   * The draft's scope.
   */
  scope: GuideScopeKind,
  /**
   * The scope of what is published; null while nothing is.
   */
  publishedScope: GuideScopeKind | null,
  /**
   * The draft as Markdown.
   */
  draftMarkdown: () => GuideMarkdown,
  /**
   * The conferences (titles) whose published sidebar names the page.
   */
  usedInSidebars: String[]
};

export type GuidePageFile = {
  id: ID,
  createdAt: DateTime,
  pageId: ID,
  fileId: ID,
  /**
   * Get the page related to this guidePageFile
   */
  page: (p?: {
    where?: GuidePageWhereInputArgument | null | undefined,
    orderBy?: GuidePageOrderInputArgument | null | undefined
  }) => GuidePage,
  /**
   * Get the file related to this guidePageFile
   */
  file: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile
};

export type GuidePageFileOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  pageId?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: GuidePageFileOrderInputArgument | null | undefined
};

/**
 * A column of guidePageFile the search can look at
 */
export type GuidePageFileSearchFieldEnum = "id" | "pageId" | "fileId";

/**
 * Finds rows similar to `term`, closest first
 */
export type GuidePageFileSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: GuidePageFileSearchFieldEnum[] | null | undefined
};

export type GuidePageFileWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  pageId?: IDWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  page?: GuidePageWhereInputArgument | null | undefined,
  file?: StoredFileWhereInputArgument | null | undefined,
  AND?: GuidePageFileWhereInputArgument[] | null | undefined,
  OR?: GuidePageFileWhereInputArgument[] | null | undefined,
  NOT?: GuidePageFileWhereInputArgument | null | undefined
};

export type GuidePageKindEnum = "GENERAL" | "COMMITTEE" | "AGENDA_ITEM";

export type GuidePageKindEnumWhereInputArgument = {
  eq?: GuidePageKindEnum | null | undefined,
  ne?: GuidePageKindEnum | null | undefined,
  in?: GuidePageKindEnum[] | null | undefined,
  notIn?: GuidePageKindEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: GuidePageKindEnumWhereInputArgument[] | null | undefined,
  OR?: GuidePageKindEnumWhereInputArgument[] | null | undefined,
  NOT?: GuidePageKindEnumWhereInputArgument | null | undefined
};

export type GuidePageOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  seriesId?: SortingParameter | null | undefined,
  year?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  agendaItemId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  content?: SortingParameter | null | undefined,
  draftUpdatedAt?: SortingParameter | null | undefined,
  draftUpdatedById?: SortingParameter | null | undefined,
  publishedVersionId?: SortingParameter | null | undefined,
  publishedSeriesId?: SortingParameter | null | undefined,
  publishedYear?: SortingParameter | null | undefined,
  publishedConferenceId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: GuidePageOrderInputArgument | null | undefined
};

/**
 * What publishing a page would do.
 */
export type GuidePagePublishPreview = {
  scope: GuideScopeKind,
  /**
   * The conferences the page reaches once published.
   */
  reaches: () => GuideConferenceTitle[],
  /**
   * The conferences that read it now and would not any more.
   */
  stopsReaching: () => GuideConferenceTitle[],
  firstPublish: Boolean,
  titleChanges: Boolean,
  textChanges: Boolean,
  scopeChanges: Boolean
};

/**
 * A column of guidePage the search can look at
 */
export type GuidePageSearchFieldEnum = "title";

/**
 * Finds rows similar to `term`, closest first
 */
export type GuidePageSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: GuidePageSearchFieldEnum[] | null | undefined
};

/**
 * Never published, published as it stands, or changed since.
 */
export type GuidePageState = "DRAFT" | "PUBLISHED" | "CHANGED";

export type GuidePageVersion = {
  id: ID,
  createdAt: DateTime,
  pageId: ID,
  number: Int,
  title: String,
  content: JSON,
  seriesId: String | null,
  year: Int | null,
  conferenceId: String | null,
  publishedById: String | null,
  pdfFileId: ID | null,
  /**
   * Get the page related to this guidePageVersion
   */
  page: (p?: {
    where?: GuidePageWhereInputArgument | null | undefined,
    orderBy?: GuidePageOrderInputArgument | null | undefined
  }) => GuidePage,
  /**
   * Get the pdfFile related to this guidePageVersion
   */
  pdfFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * The version as Markdown.
   */
  markdown: () => GuideMarkdown,
  scope: GuideScopeKind,
  /**
   * The committee text rendered from this version (agenda item pages).
   */
  pdfUrl: String | null
};

export type GuidePageVersionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  pageId?: SortingParameter | null | undefined,
  number?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  content?: SortingParameter | null | undefined,
  seriesId?: SortingParameter | null | undefined,
  year?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  pdfFileId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: GuidePageVersionOrderInputArgument | null | undefined
};

/**
 * A column of guidePageVersion the search can look at
 */
export type GuidePageVersionSearchFieldEnum = "id" | "pageId" | "title" | "seriesId" | "conferenceId" | "publishedById" | "pdfFileId";

/**
 * Finds rows similar to `term`, closest first
 */
export type GuidePageVersionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: GuidePageVersionSearchFieldEnum[] | null | undefined
};

export type GuidePageVersionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  pageId?: IDWhereInputArgument | null | undefined,
  number?: IntWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  seriesId?: StringWhereInputArgument | null | undefined,
  year?: IntWhereInputArgument | null | undefined,
  conferenceId?: StringWhereInputArgument | null | undefined,
  publishedById?: StringWhereInputArgument | null | undefined,
  pdfFileId?: IDWhereInputArgument | null | undefined,
  page?: GuidePageWhereInputArgument | null | undefined,
  pdfFile?: StoredFileWhereInputArgument | null | undefined,
  AND?: GuidePageVersionWhereInputArgument[] | null | undefined,
  OR?: GuidePageVersionWhereInputArgument[] | null | undefined,
  NOT?: GuidePageVersionWhereInputArgument | null | undefined
};

export type GuidePageWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  kind?: GuidePageKindEnumWhereInputArgument | null | undefined,
  seriesId?: IDWhereInputArgument | null | undefined,
  year?: IntWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  agendaItemId?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  draftUpdatedAt?: DateTimeWhereInputArgument | null | undefined,
  draftUpdatedById?: StringWhereInputArgument | null | undefined,
  publishedVersionId?: IDWhereInputArgument | null | undefined,
  publishedSeriesId?: IDWhereInputArgument | null | undefined,
  publishedYear?: IntWhereInputArgument | null | undefined,
  publishedConferenceId?: IDWhereInputArgument | null | undefined,
  series?: ConferenceSeriesWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  agendaItem?: CommitteeAgendaItemWhereInputArgument | null | undefined,
  publishedVersion?: GuidePageVersionWhereInputArgument | null | undefined,
  publishedSeries?: ConferenceSeriesWhereInputArgument | null | undefined,
  publishedConference?: ConferenceWhereInputArgument | null | undefined,
  versions?: GuidePageVersionWhereInputArgument | null | undefined,
  AND?: GuidePageWhereInputArgument[] | null | undefined,
  OR?: GuidePageWhereInputArgument[] | null | undefined,
  NOT?: GuidePageWhereInputArgument | null | undefined
};

/**
 * What publishing the guide’s changes would publish.
 */
export type GuidePendingChanges = {
  /**
   * Pages the draft sidebar uses that are not published as they stand.
   */
  pages: () => GuidePendingPage[],
  /**
   * The sidebar draft differs from what is published.
   */
  sidebarChanged: Boolean,
  /**
   * A sidebar was ever published.
   */
  sidebarPublished: Boolean
};

export type GuidePendingPage = {
  id: ID,
  title: String,
  kind: String,
  state: GuidePageState
};

/**
 * Whose guide a preview shows.
 */
export type GuidePreviewAudience = "EVERYTHING" | "DELEGATE" | "NON_STATE_ACTOR" | "CUSTOM_ROLE" | "SUPERVISOR";

export type GuidePublishedChanges = {
  publishedPageIds: ID[],
  sidebarPublished: Boolean
};

export type GuideReaderGroupView = {
  /**
   * delegates, nonStateActors, customRole or supervisors.
   */
  type: String,
  roleId: ID | null,
  roleName: String | null
};

/**
 * A page of the guide as its reader reads it.
 */
export type GuideReaderPage = {
  pageId: ID,
  entryKey: String,
  title: String,
  sectionTitle: String,
  /**
   * The text (TipTap JSON), placeholders filled in, files as download URLs, links to pages outside the guide as plain text.
   */
  content: JSON,
  headings: () => GuideHeadingView[],
  previous: () => GuideEntryView | null,
  next: () => GuideEntryView | null,
  /**
   * The committee text (agenda items).
   */
  pdfUrl: String | null,
  updatedAt: DateTime
};

/**
 * Where a guide page is shared: EVERYWHERE (every conference of a series, every year), YEAR (every series, the year of the conference), SERIES (the series of the conference, every year) or CONFERENCE (only that one).
 */
export type GuideScopeKind = "EVERYWHERE" | "YEAR" | "SERIES" | "CONFERENCE";

export type GuideSectionView = {
  key: String,
  title: String,
  entries: () => GuideEntryView[]
};

export type GuideTemplateSlotInput = {
  type: GuideTemplateSlotType,
  /**
   * With `page`: the shared page.
   */
  pageId?: ID | null | undefined,
  /**
   * Instead of the page title.
   */
  label?: String | null | undefined
};

/**
 * A slot of the committee template: a page shared by all committees, the committee’s own page, or its agenda items’ pages.
 */
export type GuideTemplateSlotType = "page" | "committeePage" | "agendaItemPages";

/**
 * A reader's guide of a conference: their sidebar.
 */
export type GuideView = {
  /**
   * A team preview: drafts or another reader.
   */
  preview: Boolean,
  sections: () => GuideSectionView[]
};

/**
 * `all` of it, `some` (entries with their own audience are hidden), `own` (only the section of their own committee), `none`.
 */
export type GuideVisibility = "all" | "some" | "own" | "none";

export type GuideVisibilityRow = {
  /**
   * section, entry (with its own audience) or template.
   */
  kind: String,
  key: String,
  title: String,
  sectionId: String | null,
  /**
   * One per group, in their order.
   */
  cells: GuideVisibility[]
};

/**
 * Who sees what of a conference's guide sidebar.
 */
export type GuideVisibilityView = {
  groups: () => GuideReaderGroupView[],
  rows: () => GuideVisibilityRow[]
};

/**
 * Where a review's author is with the survey below it: OPEN, they may rate it now; RATED, they did, and ratings are final; NOT_ASKED, the conference switched the survey off, or the review gave no feedback.
 */
export type HelpfulnessFeedbackState = "OPEN" | "RATED" | "NOT_ASKED";

/**
 * A message participant care hid while the report was open, as the record keeps it: the text, who wrote it, who hid it and why.
 */
export type HiddenChatMessage = {
  id: ID,
  body: String,
  createdAt: DateTime,
  authorParticipantId: ID | null,
  /**
   * Who wrote it; null once their participation is gone.
   */
  authorName: String | null,
  hiddenAt: DateTime,
  hiddenReason: String,
  hiddenByName: String | null
};

export type IDWhereInputArgument = {
  eq?: ID | null | undefined,
  ne?: ID | null | undefined,
  in?: ID[] | null | undefined,
  notIn?: ID[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: IDWhereInputArgument[] | null | undefined,
  OR?: IDWhereInputArgument[] | null | undefined,
  NOT?: IDWhereInputArgument | null | undefined
};

export type ImpersonationStatus = {
  isImpersonating: Boolean,
  originalUser: () => ImpersonationUser | null,
  impersonatedUser: () => ImpersonationUser | null
};

export type ImpersonationUser = {
  sub: String,
  email: String,
  preferred_username: String | null,
  family_name: String | null,
  given_name: String | null
};

export type ImportedGuideFile = {
  /**
   * For `file:<id>` in a page text.
   */
  id: ID,
  fileName: String,
  mimeType: String,
  size: Int
};

export type InstanceLink = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  remoteUrl: String,
  lastEventAt: DateTime | null,
  lastReconcileAt: DateTime | null,
  lastError: String | null
};

export type InstanceLinkOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  remoteUrl?: SortingParameter | null | undefined,
  lastEventAt?: SortingParameter | null | undefined,
  lastReconcileAt?: SortingParameter | null | undefined,
  lastError?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: InstanceLinkOrderInputArgument | null | undefined
};

/**
 * A column of instanceLink the search can look at
 */
export type InstanceLinkSearchFieldEnum = "id" | "remoteUrl" | "lastError";

/**
 * Finds rows similar to `term`, closest first
 */
export type InstanceLinkSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: InstanceLinkSearchFieldEnum[] | null | undefined
};

export type InstanceLinkWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  remoteUrl?: StringWhereInputArgument | null | undefined,
  lastEventAt?: DateTimeWhereInputArgument | null | undefined,
  lastReconcileAt?: DateTimeWhereInputArgument | null | undefined,
  lastError?: StringWhereInputArgument | null | undefined,
  AND?: InstanceLinkWhereInputArgument[] | null | undefined,
  OR?: InstanceLinkWhereInputArgument[] | null | undefined,
  NOT?: InstanceLinkWhereInputArgument | null | undefined
};

export type IntArrayWhereInputArgument = {
  eq?: Int[] | null | undefined,
  ne?: Int[] | null | undefined,
  in?: Int[][] | null | undefined,
  notIn?: Int[][] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  arrayContains?: Int[] | null | undefined,
  arrayContained?: Int[] | null | undefined,
  arrayOverlaps?: Int[] | null | undefined,
  AND?: IntArrayWhereInputArgument[] | null | undefined,
  OR?: IntArrayWhereInputArgument[] | null | undefined,
  NOT?: IntArrayWhereInputArgument | null | undefined
};

export type IntWhereInputArgument = {
  eq?: Int | null | undefined,
  ne?: Int | null | undefined,
  in?: Int[] | null | undefined,
  notIn?: Int[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  gt?: Int | null | undefined,
  gte?: Int | null | undefined,
  lt?: Int | null | undefined,
  lte?: Int | null | undefined,
  AND?: IntWhereInputArgument[] | null | undefined,
  OR?: IntWhereInputArgument[] | null | undefined,
  NOT?: IntWhereInputArgument | null | undefined
};

export type InvitationError = {
  email: String,
  error: String
};

export type InvitationLetterAddress = {
  /**
   * The address as printed, the name first.
   */
  lines: String[],
  /**
   * Whether parts a letter needs are missing.
   */
  missing: Boolean
};

export type InvitationLetterAddressSource = "SCHOOL" | "PERSONAL" | "SCHOOL_HEAD" | "CUSTOM";

export type InvitationLetterOptions = {
  texts: () => InvitationLetterTexts[],
  defaultLocale: String,
  assignmentReleased: Boolean,
  defaultAddressSource: InvitationLetterAddressSource,
  schoolAddress: () => InvitationLetterAddress | null,
  personalAddress: () => InvitationLetterAddress,
  /**
   * Where an exemption request goes: the head of the person's school.
   */
  schoolHeadAddress: () => InvitationLetterAddress,
  people: () => InvitationLetterPerson[]
};

export type InvitationLetterPerson = {
  userId: ID,
  name: String,
  hasBirthday: Boolean,
  /**
   * What the letter states they do; null before the assignment is released.
   */
  role: String | null,
  /**
   * Whether a letter to this recipient usually names them.
   */
  ticked: Boolean
};

/**
 * The text after the people table of one kind of letter in one language, as the dialog starts from it.
 */
export type InvitationLetterTexts = {
  kind: LetterKind,
  locale: String,
  /**
   * The conference's own text with `{placeholders}`; null without one.
   */
  template: String | null,
  /**
   * The text generated from the conference data for the people ticked.
   */
  generated: String
};

/**
 * Any JSON value
 */
export type JSON = any;

export type JSONWhereInputArgument = {
  eq?: JSON | null | undefined,
  ne?: JSON | null | undefined,
  in?: JSON[] | null | undefined,
  notIn?: JSON[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: JSONWhereInputArgument[] | null | undefined,
  OR?: JSONWhereInputArgument[] | null | undefined,
  NOT?: JSONWhereInputArgument | null | undefined
};

/**
 * The public RSA key the certificates issued as JWTs were signed with, as a JSON Web Key.
 */
export type JWK = {
  /**
   * The key type, `RSA`.
   */
  kty: String | null,
  /**
   * The signing algorithm, `RS256`.
   */
  alg: String | null,
  /**
   * The modulus, base64url.
   */
  n: String | null,
  /**
   * The public exponent, base64url.
   */
  e: String | null,
  /**
   * What the key is for, if stated.
   */
  use: String | null
};

export type LayoutDocument = "certificate" | "contract" | "guardianConsent" | "mediaConsent";

/**
 * An invitation for a visa, a confirmation of the registration (scholarships), or a request to the school's head to excuse from class.
 */
export type LetterKind = "INVITATION" | "REGISTRATION_CONFIRMATION" | "EXEMPTION_REQUEST";

export type LetterKindEnum = "INVITATION" | "REGISTRATION_CONFIRMATION" | "EXEMPTION_REQUEST";

/**
 * Somebody's login at the identity provider, as the team sees it.
 */
export type ManagedAccount = {
  /**
   * Whether the deployment can reach the provider; everything else is null without.
   */
  configured: Boolean,
  username: String | null,
  /**
   * The address the login uses.
   */
  email: String | null,
  hasPassword: Boolean | null,
  /**
   * Whether a reset gives a temporary password (the provider can make it expire); a link to choose a new one is mailed otherwise.
   */
  temporaryPasswords: Boolean | null,
  isSuspended: Boolean | null,
  lastSignInAt: DateTime | null,
  createdAt: DateTime | null,
  factors: () => AccountFactor[] | null,
  /**
   * Linked social logins (google, …).
   */
  identities: String[] | null,
  /**
   * Linked single sign-on issuers.
   */
  ssoIdentities: String[] | null,
  signIns: () => AccountSignIn[] | null
};

export type McpAuditEntry = {
  id: ID,
  createdAt: DateTime,
  conferenceId: ID,
  userId: ID | null,
  clientId: String | null,
  tool: String,
  arguments: JSON,
  outcome: McpCallOutcomeEnum,
  message: String | null,
  durationMs: Int,
  /**
   * Get the conference related to this mcpAuditEntry
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the user related to this mcpAuditEntry
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null
};

export type McpAuditEntryOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  clientId?: SortingParameter | null | undefined,
  tool?: SortingParameter | null | undefined,
  arguments?: SortingParameter | null | undefined,
  outcome?: SortingParameter | null | undefined,
  message?: SortingParameter | null | undefined,
  durationMs?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: McpAuditEntryOrderInputArgument | null | undefined
};

/**
 * A column of mcpAuditEntry the search can look at
 */
export type McpAuditEntrySearchFieldEnum = "id" | "conferenceId" | "userId" | "clientId" | "tool" | "message";

/**
 * Finds rows similar to `term`, closest first
 */
export type McpAuditEntrySearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: McpAuditEntrySearchFieldEnum[] | null | undefined
};

export type McpAuditEntryWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  clientId?: StringWhereInputArgument | null | undefined,
  tool?: StringWhereInputArgument | null | undefined,
  arguments?: JSONWhereInputArgument | null | undefined,
  outcome?: McpCallOutcomeEnumWhereInputArgument | null | undefined,
  message?: StringWhereInputArgument | null | undefined,
  durationMs?: IntWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  AND?: McpAuditEntryWhereInputArgument[] | null | undefined,
  OR?: McpAuditEntryWhereInputArgument[] | null | undefined,
  NOT?: McpAuditEntryWhereInputArgument | null | undefined
};

export type McpCallOutcomeEnum = "OK" | "REFUSED" | "ERROR";

export type McpCallOutcomeEnumWhereInputArgument = {
  eq?: McpCallOutcomeEnum | null | undefined,
  ne?: McpCallOutcomeEnum | null | undefined,
  in?: McpCallOutcomeEnum[] | null | undefined,
  notIn?: McpCallOutcomeEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: McpCallOutcomeEnumWhereInputArgument[] | null | undefined,
  OR?: McpCallOutcomeEnumWhereInputArgument[] | null | undefined,
  NOT?: McpCallOutcomeEnumWhereInputArgument | null | undefined
};

export type MediaConsentStatusEnum = "NOT_SET" | "ALLOWED_ALL" | "PARTIALLY_ALLOWED" | "NOT_ALLOWED";

export type MediaConsentStatusEnumWhereInputArgument = {
  eq?: MediaConsentStatusEnum | null | undefined,
  ne?: MediaConsentStatusEnum | null | undefined,
  in?: MediaConsentStatusEnum[] | null | undefined,
  notIn?: MediaConsentStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: MediaConsentStatusEnumWhereInputArgument[] | null | undefined,
  OR?: MediaConsentStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: MediaConsentStatusEnumWhereInputArgument | null | undefined
};

/**
 * The message service's terms as they stand, in the reader's locale.
 */
export type MessagingTerms = {
  id: ID,
  version: Int,
  revision: Int,
  locale: String,
  /**
   * The hash of exactly this text, which `acceptMessagingTerms` names.
   */
  contentHash: String,
  intro: String,
  sections: () => MessagingTermsSection[],
  confirmations: () => MessagingTermsConfirmation[]
};

/**
 * A statement the reader ticks to agree to the terms.
 */
export type MessagingTermsConfirmation = {
  id: ID,
  /**
   * What `acceptMessagingTerms` names in `confirmationIds`.
   */
  key: String,
  text: String
};

/**
 * One section of the terms: a title, its gist and its full text.
 */
export type MessagingTermsSection = {
  id: ID,
  /**
   * The section's id in the terms file, the same in every locale.
   */
  key: String,
  /**
   * A Phosphor icon name.
   */
  icon: String,
  title: String,
  /**
   * The section in one sentence, shown before its full text.
   */
  summary: String,
  paragraphs: String[],
  /**
   * A warning shown apart from the paragraphs.
   */
  callout: String | null
};

export type Mutation = {
  /**
   * Takes in what the pages of a person's application documents say, as read off them (participant care): the details of what they agreed to, and the postal statuses those make. `confirm`: a person looked at it, so a choice may replace the stored one; otherwise nothing stored is taken back. A detail set by hand always stays. Answers whether a status changed. Somebody without a part in the conference answers NOT_FOUND.
   */
  recordPaperReadings: (p: {
    conferenceId: ID,
    userId: ID,
    readings: PaperReadingInput[],
    confirm: Boolean
  }) => Boolean,
  /**
   * Sets one detail of what a person agreed to on paper by hand (participant care); scans leave it alone from then on. `null` takes it back, so scans fill it in again. The postal statuses stay as they are.
   */
  setAgreementDetail: (p: {
    conferenceParticipantId: ID,
    field: AgreementFieldEnum,
    state?: AgreementStateEnum | null | undefined
  }) => Boolean,
  /**
   * Writes a new announcement as a draft (the conference's content roles: project management, participant care, content lead; FORBIDDEN otherwise). It needs at least one audience block; a committee, role or survey option of another conference is refused with INVALID_INPUT. Attachments are uploaded through `requestFileUpload` (`announcement`/`attachment`) first.
   */
  createAnnouncement: (p: {
    conferenceId: ID,
    /**
     * The headline.
     */
    title: String,
    /**
     * Markdown.
     */
    body: String,
    /**
     * The line under the text saying who speaks; blank for none.
     */
    signature?: String | null | undefined,
    importance?: AnnouncementImportanceEnum | null | undefined,
    pinned?: Boolean | null | undefined,
    /**
     * Whether its audience is told by mail once it is out.
     */
    notifyByMail?: Boolean | null | undefined,
    /**
     * Whether that mail carries the text, signature and file names (default); otherwise it names only the title and points to the dashboard.
     */
    mailIncludesText?: Boolean | null | undefined,
    visibleUntil?: DateTime | null | undefined,
    audiences: AnnouncementAudienceInput[],
    attachmentFileIds?: ID[] | null | undefined
  }) => Announcement,
  /**
   * Changes the given fields of an announcement; left out keeps a field, `null` clears `signature` and `visibleUntil`. `audiences` and `attachmentFileIds` each replace the whole list. Changing the title or text of an announcement that is out marks it as edited for its readers.
   */
  updateAnnouncement: (p: {
    id: ID,
    /**
     * The headline.
     */
    title?: String | null | undefined,
    /**
     * Markdown.
     */
    body?: String | null | undefined,
    /**
     * The line under the text saying who speaks; blank for none.
     */
    signature?: String | null | undefined,
    importance?: AnnouncementImportanceEnum | null | undefined,
    pinned?: Boolean | null | undefined,
    notifyByMail?: Boolean | null | undefined,
    mailIncludesText?: Boolean | null | undefined,
    visibleUntil?: DateTime | null | undefined,
    audiences?: AnnouncementAudienceInput[] | null | undefined,
    attachmentFileIds?: ID[] | null | undefined
  }) => Announcement,
  /**
   * Publishes an announcement to its audience: right away, or from `publishAt` on when that lies ahead (a scheduled one). With `notifyByMail` its audience is mailed once it is out. CONFLICT for one that is published already.
   */
  publishAnnouncement: (p: {
    id: ID,
    /**
     * Left out or past: now.
     */
    publishAt?: DateTime | null | undefined
  }) => Announcement,
  /**
   * Takes an announcement away from its audience: back to a draft, or with `archive` into the archive, which only its editors see.
   */
  withdrawAnnouncement: (p: {
    id: ID,
    archive?: Boolean | null | undefined
  }) => Announcement,
  /**
   * Copies an announcement, with its audience and attachments, as a new draft.
   */
  duplicateAnnouncement: (p: {
    id: ID
  }) => Announcement,
  /**
   * Mails an announcement that is out to its audience once more, as it reads now (after a correction). CONFLICT unless it is out and notifies by mail.
   */
  renotifyAnnouncement: (p: {
    id: ID
  }) => Boolean,
  /**
   * Sends the announcement's mail to the caller alone, as its audience would get it, whatever its state.
   */
  sendAnnouncementTestMail: (p: {
    id: ID
  }) => Boolean,
  /**
   * Deletes an announcement for good.
   */
  deleteAnnouncement: (p: {
    id: ID
  }) => Boolean,
  /**
   * Marks announcements of the conference as read by the caller: the given ones, or without `ids` every one in their feed. Answers the caller's feed.
   */
  markAnnouncementsRead: (p: {
    conferenceId: ID,
    ids?: ID[] | null | undefined
  }) => AnnouncementFeedItem[],
  /**
   * Changes the team's review of one application, creating it on the first change. Fields left out stay as they are; `null` clears the rating, the note or the prioritized role. The prioritized role has to be one of the application's wishes: the automatic distribution treats it as the first.
   */
  upsertAssignmentReview: (p?: {
    delegationId?: ID | null | undefined,
    singleParticipantId?: ID | null | undefined,
    evaluation?: Float | null | undefined,
    flagged?: Boolean | null | undefined,
    disqualified?: Boolean | null | undefined,
    required?: Boolean | null | undefined,
    prioritizedRoleId?: ID | null | undefined,
    note?: String | null | undefined
  }) => AssignmentReview,
  /**
   * Changes the given weights of the automatic assignment; the others stay as they are.
   */
  upsertAssignmentWeights: (p: {
    conferenceId: ID,
    nullRating?: Float | null | undefined,
    ratingFactor?: Float | null | undefined,
    markBonus?: Float | null | undefined,
    markEffect?: AssignmentMarkEffectEnum | null | undefined,
    experienceModifier?: Float | null | undefined,
    experienceEffect?: AssignmentExperienceEffectEnum | null | undefined
  }) => AssignmentWeight,
  /**
   * Plans a nation or non-state actor for a whole delegation; no `roleId` plans none.
   */
  assignDelegation: (p: {
    delegationId: ID,
    roleId?: ID | null | undefined
  }) => Boolean,
  /**
   * Plans a role for one part of a split delegation or a converted single participant.
   */
  assignAssignmentUnit: (p: {
    unitId: ID,
    roleId?: ID | null | undefined
  }) => Boolean,
  /**
   * Plans roles for several groups at once, each a whole delegation (`delegationId`) or a part of a split delegation or a converted single participant (`unitId`); no `roleId` plans none. All or nothing: two groups swap their roles without one role ever holding both.
   */
  assignGroups: (p: {
    moves: AssignmentMoveInput[]
  }) => Boolean,
  /**
   * Splits a delegation into parts that are assigned separately. Replaces an earlier split.
   */
  splitDelegation: (p: {
    delegationId: ID,
    parts: AssignmentSplitPartInput[]
  }) => Boolean,
  /**
   * Drops a planned split, so the delegation is planned as a whole again.
   */
  undoDelegationSplit: (p: {
    delegationId: ID
  }) => Boolean,
  /**
   * Plans to turn a single participant into a delegation of their own.
   */
  convertSingleParticipant: (p: {
    singleParticipantId: ID
  }) => Boolean,
  /**
   * Drops the plan to turn a single participant into a delegation, with any role planned for it.
   */
  revertSingleParticipantConversion: (p: {
    singleParticipantId: ID
  }) => Boolean,
  /**
   * Plans a custom role for a single participant; no `roleId` plans none.
   */
  assignSingleParticipantRole: (p: {
    singleParticipantId: ID,
    roleId?: ID | null | undefined
  }) => Boolean,
  /**
   * Plans roles for the unassigned delegations of `size` members, using only roles with exactly that many free seats. With `seats` larger than `size`, it uses only empty roles of exactly `seats` seats instead, one delegation each, leaving the other seats free (a delegation of three in a nation of four). Returns how many got one.
   */
  autoAssignDelegations: (p: {
    conferenceId: ID,
    size: Int,
    seats?: Int | null | undefined
  }) => Int,
  /**
   * Plans a custom role for each single participant without one, among the roles they applied for; roles planned by hand stay. Returns how many got one.
   */
  autoAssignSingleParticipants: (p: {
    conferenceId: ID
  }) => Int,
  /**
   * Unplans every role with `seats` seats, so they can be assigned anew.
   */
  resetAssignmentSize: (p: {
    conferenceId: ID,
    seats: Int
  }) => Boolean,
  /**
   * Deletes the draft. Ratings and weights stay.
   */
  discardAssignmentDraft: (p: {
    conferenceId: ID
  }) => Boolean,
  /**
   * Writes the draft into the registrations, or refuses while it has problems. Participants see the result only once it is released.
   */
  applyAssignment: (p: {
    conferenceId: ID
  }) => Boolean,
  /**
   * Shows participants their roles, or hides them again. Sends nothing: the result mails are sent from the e-mail page, or by the job where they are switched to automatic.
   */
  setAssignmentReleased: (p: {
    conferenceId: ID,
    released: Boolean
  }) => Boolean,
  /**
   * Starts a session; repeating it with the same id changes nothing, so a queue may retry. A name another session of the conference has (ignoring case) is refused with CONFLICT.
   */
  startAttendanceSession: (p: {
    id: ID,
    conferenceId: ID,
    occasion: String,
    mode: AttendanceSessionModeEnum,
    /**
     * Survey options of which a scanned person should have picked one; a person who picked none is shown that as an open point. A session that only records checks nothing, so it takes none.
     */
    surveyOptionIds?: ID[] | null | undefined
  }) => AttendanceSession,
  /**
   * Lists a session on the participation certificates, or takes it off them.
   */
  setAttendanceSessionOnCertificate: (p: {
    id: ID,
    show: Boolean
  }) => Boolean,
  /**
   * Gives a session another name; one another session of the conference has (ignoring case) is refused with CONFLICT.
   */
  renameAttendanceSession: (p: {
    id: ID,
    occasion: String
  }) => Boolean,
  /**
   * Ends a session for everybody working in it; ending it again changes nothing.
   */
  endAttendanceSession: (p: {
    id: ID
  }) => Boolean,
  /**
   * Opens an ended session again, keeping its scans; reopening a running one changes nothing.
   */
  reopenAttendanceSession: (p: {
    id: ID
  }) => Boolean,
  /**
   * Records a scan of the person in a scanner session. A second scan in the same session is refused with ALREADY_SCANNED. Whether the check passed is decided here, as things stand when the scan is written; a session that only records checks nothing. In a session that hands out access cards (`BADGE`) the scan stores the card with it; scanned again, the person gets the new card and keeps the first scan. Once ended, it refuses any scan with CONFLICT.
   */
  createAttendanceEntry: (p: {
    userId: ID,
    conferenceId: ID,
    sessionId: ID,
    /**
     * The card handed to the person: required in a session that hands out cards, refused (INVALID_INPUT) in any other. One another participant carries is refused with CONFLICT.
     */
    accessCardId?: String | null | undefined
  }) => AttendanceEntry,
  /**
   * Takes back a recorded scan.
   */
  deleteAttendanceEntry: (p: {
    id: ID
  }) => Boolean,
  /**
   * Adds an empty day to the conference's schedule.
   */
  createCalendarDay: (p: {
    conferenceId: ID,
    name: String,
    date: Date
  }) => CalendarDay,
  /**
   * Changes the given fields of a schedule day; the others stay as they are.
   */
  updateCalendarDay: (p: {
    id: ID,
    name?: String | null | undefined,
    date?: Date | null | undefined
  }) => CalendarDay,
  /**
   * Deletes a schedule day together with its entries. The tracks are the conference's and stay; they no longer run on it. NOT_FOUND for a day the caller may not manage.
   */
  deleteCalendarDay: (p: {
    id: ID
  }) => Boolean,
  /**
   * Adds an entry to a schedule day, on the given tracks of the day. An entry ending before it starts, without a track, or naming a track, place or survey option that is not the day's conference's is refused with INVALID_INPUT.
   */
  createCalendarEntry: (p: {
    calendarDayId: ID,
    name: String,
    startTime: DateTime,
    endTime: DateTime,
    description?: String | null | undefined,
    /**
     * A Phosphor icon name (such as `gavel`); empty shows none.
     */
    icon?: String | null | undefined,
    color?: CalendarEntryColorEnum | null | undefined,
    room?: String | null | undefined,
    /**
     * Tracks of the day; at least one.
     */
    calendarTrackIds: ID[],
    placeId?: ID | null | undefined,
    /**
     * Shows the entry only to those who picked one of these survey options of the conference (and to the team).
     */
    surveyOptionIds?: ID[] | null | undefined
  }) => CalendarEntry,
  /**
   * Changes the given fields of a schedule entry; left out keeps a field, `null` clears a nullable one. An entry ending before it starts as written, an empty track list, or a day, track, place or survey option that is not the entry's conference's is refused with INVALID_INPUT; moving to another day keeps the tracks only if that day has them too.
   */
  updateCalendarEntry: (p: {
    id: ID,
    name?: String | null | undefined,
    startTime?: DateTime | null | undefined,
    endTime?: DateTime | null | undefined,
    description?: String | null | undefined,
    /**
     * A Phosphor icon name (such as `gavel`); empty shows none.
     */
    icon?: String | null | undefined,
    color?: CalendarEntryColorEnum | null | undefined,
    room?: String | null | undefined,
    calendarDayId?: ID | null | undefined,
    /**
     * Replaces the tracks; left out keeps them.
     */
    calendarTrackIds?: ID[] | null | undefined,
    placeId?: ID | null | undefined,
    /**
     * Shows the entry only to those who picked one of these survey options of the conference (and to the team). Left out keeps them, an empty list shows the entry to everybody again.
     */
    surveyOptionIds?: ID[] | null | undefined
  }) => CalendarEntry,
  /**
   * Deletes a schedule entry.
   */
  deleteCalendarEntry: (p: {
    id: ID
  }) => Boolean,
  /**
   * Adds a track, a parallel strand of the programme, to the conference, running on the given days and meant for the given committees and roles. A name another track of the conference has is refused with CONFLICT; a day, committee or role of another conference with INVALID_INPUT.
   */
  createCalendarTrack: (p: {
    conferenceId: ID,
    name: String,
    description?: String | null | undefined,
    /**
     * Where the track goes among the others.
     */
    sortOrder: Int,
    /**
     * The days it runs on.
     */
    calendarDayIds?: ID[] | null | undefined,
    /**
     * The committees whose members the track is for.
     */
    committeeIds?: ID[] | null | undefined,
    /**
     * The roles (nations, non-state actors, custom roles) whose holders it is for.
     */
    conferenceRoleIds?: ID[] | null | undefined
  }) => CalendarTrack,
  /**
   * Changes the given fields of a track; left out or `null` keeps a field, `null` clears the description. Given `committeeIds` / `conferenceRoleIds` replace whom the track is for. A name another track of the conference has is refused with CONFLICT; a committee or role of another conference with INVALID_INPUT.
   */
  updateCalendarTrack: (p: {
    id: ID,
    name?: String | null | undefined,
    description?: String | null | undefined,
    sortOrder?: Int | null | undefined,
    /**
     * The committees whose members the track is for. Left out keeps them.
     */
    committeeIds?: ID[] | null | undefined,
    /**
     * The roles (nations, non-state actors, custom roles) whose holders it is for. Left out keeps them.
     */
    conferenceRoleIds?: ID[] | null | undefined
  }) => CalendarTrack,
  /**
   * Lets a track run on a day of its conference, or takes it off the day; the day's entries that ran on this track alone go with it. A day of another conference is refused with INVALID_INPUT.
   */
  setCalendarTrackOnDay: (p: {
    id: ID,
    calendarDayId: ID,
    runs: Boolean
  }) => Boolean,
  /**
   * Deletes a track from every day; entries that ran on this track alone go with it, entries on others stay.
   */
  deleteCalendarTrack: (p: {
    id: ID
  }) => Boolean,
  /**
   * The caller's subscription link to the conference's schedule (an iCalendar feed), made on first use. Calendar apps subscribe to it without signing in, so it is secret: whoever has it reads the schedule as the caller does. For the caller acting for themselves (FORBIDDEN while impersonating) in a conference whose schedule they read (NOT_FOUND otherwise).
   */
  calendarFeedUrl: (p: {
    conferenceId: ID
  }) => String,
  /**
   * Replaces the caller's subscription link to the conference's schedule with a new one; the old one stops working. Calendar apps subscribe to it without signing in, so it is secret: whoever has it reads the schedule as the caller does. For the caller acting for themselves (FORBIDDEN while impersonating) in a conference whose schedule they read (NOT_FOUND otherwise).
   */
  resetCalendarFeedUrl: (p: {
    conferenceId: ID
  }) => String,
  /**
   * Adds a committee to the conference.
   */
  createCommittee: (p: {
    conferenceId: ID,
    name: String,
    abbreviation: String,
    /**
     * How many seats each nation has in it; at least one.
     */
    numOfSeatsPerDelegation: Int
  }) => Committee,
  /**
   * Changes the given fields of a committee; left out or `null` keeps a field, `null` clears the resolution headline. Seats per delegation below the members of one delegation assigned to it are refused with CONFLICT; lowering them drops the applications for its nations that no longer fit.
   */
  updateCommittee: (p: {
    id: ID,
    name?: String | null | undefined,
    abbreviation?: String | null | undefined,
    resolutionHeadline?: String | null | undefined,
    numOfSeatsPerDelegation?: Int | null | undefined
  }) => Committee,
  /**
   * Deletes a committee with its agenda items; its resolutions stay without it, and nations it seated alone stop being offered. Refused with CONFLICT while somebody is assigned to it or one of its agenda items has papers.
   */
  deleteCommittee: (p: {
    id: ID
  }) => Boolean,
  /**
   * Sets (rather than toggles) whether a nation holds a seat in a committee, so that concurrent clicks of several people converge on the same state. The first seat makes the nation one of the conference's roles, the last one ends that unless a delegation holds it. Taking a seat away is refused with CONFLICT while members of the delegation holding the nation sit in the committee; an unknown nation is NOT_FOUND.
   */
  setCommitteeNationSeat: (p: {
    committeeId: ID,
    /**
     * Any case.
     */
    nationAlpha3Code: String,
    enabled: Boolean
  }) => Committee,
  /**
   * Sets what the regional distribution of the committee is compared to in the seat planning. Manual targets are kept when switching to a template, so switching back restores them.
   */
  setCommitteeRegionalBaseline: (p: {
    committeeId: ID,
    baseline: RegionalBaselineEnum,
    /**
     * One target per regional group; a manual baseline needs at least one above zero. Left out keeps the stored targets, which then have to suit the baseline.
     */
    targets?: Int[] | null | undefined
  }) => Committee,
  /**
   * Adds an agenda item (a topic) to a committee: `planSeats` (project management and content lead) in its conference. NOT_FOUND otherwise. `discussionPoints` are its points for discussion, one line each, in order.
   */
  createAgendaItem: (p: {
    committeeId: ID,
    title: String,
    teaserText?: String | null | undefined,
    discussionPoints?: String[] | null | undefined
  }) => CommitteeAgendaItem,
  /**
   * Changes the given fields of an agenda item; left out or `null` keeps a field. `discussionPoints` replaces the whole list of points for discussion (one line each, in order; `[]` clears it).
   */
  updateAgendaItem: (p: {
    id: ID,
    title?: String | null | undefined,
    teaserText?: String | null | undefined,
    discussionPoints?: String[] | null | undefined
  }) => CommitteeAgendaItem,
  /**
   * Replaces an agenda item's points for discussion (one line each, in order; `[]` clears them): `planSeats` or `editGuide` in its conference, so guide editors set them without otherwise editing the agenda item. Authors and reviewers see them at once; guide pages show them where `{{Diskussionspunkte}}` stands, else below the title.
   */
  setAgendaItemDiscussionPoints: (p: {
    agendaItemId: ID,
    discussionPoints: String[]
  }) => CommitteeAgendaItem,
  /**
   * Deletes an agenda item; its papers stay, without an agenda item.
   */
  deleteAgendaItem: (p: {
    id: ID
  }) => Boolean,
  /**
   * Marks whether an agenda item's papers need more reviewers. Paper reviewers may set it without being able to edit the agenda item otherwise.
   */
  setAgendaItemReviewHelpStatus: (p: {
    agendaItemId: ID,
    status: ReviewHelpStatusEnum
  }) => CommitteeAgendaItem,
  /**
   * The direct chat of the caller with another seated participant of the conference, opened when they have none yet. For delegation members and single participants (FORBIDDEN otherwise) once the roles are released (CONFLICT before, and while the conference keeps participants from writing each other, `messagingEnabled`); NOT_FOUND for a participant without a seat.
   */
  openDirectChat: (p: {
    conferenceId: ID,
    /**
     * From `chatContacts`.
     */
    participantId: ID
  }) => Chat,
  /**
   * The group chat of the caller's delegation in the conference, opened when it has none yet. For its members (FORBIDDEN otherwise), from the moment the delegation exists; CONFLICT for a delegation the released assignment gave no role and that has no group yet.
   */
  openDelegationChat: (p: {
    conferenceId: ID
  }) => Chat,
  /**
   * The chat of a participant with a team inbox, opened when there is none yet. Without `participantId` the caller's own, as a delegation member or single participant; with it a team member opens the chat of that participant with an inbox they answer (FORBIDDEN otherwise). `trustedPersonId` (from `chatInboxes`) makes it the chat with that one trusted person. CONFLICT for an inbox that does not reach the participant (`chatInboxes`).
   */
  openTeamChat: (p: {
    conferenceId: ID,
    inbox: ChatInboxEnum,
    /**
     * The committee of a chairs' or consultants' inbox.
     */
    committeeId?: ID | null | undefined,
    /**
     * The custom role of a `ROLE_SUPPORT` inbox.
     */
    roleId?: ID | null | undefined,
    /**
     * One trusted person, instead of all of them together.
     */
    trustedPersonId?: ID | null | undefined,
    participantId?: ID | null | undefined
  }) => Chat,
  /**
   * The group of a committee (`committeeId`) or custom role (`roleId`), opened when it has none yet. For whoever is in it (`chatGroups`; FORBIDDEN otherwise); INVALID_INPUT unless exactly one of the two is given.
   */
  openGroupChat: (p: {
    conferenceId: ID,
    committeeId?: ID | null | undefined,
    roleId?: ID | null | undefined
  }) => Chat,
  /**
   * Mutes a group for the caller, or unmutes it: muted, it counts nothing unread and sends them no mail; they stay in it. For somebody in the group (FORBIDDEN otherwise, and for every other chat).
   */
  setChatMuted: (p: {
    chatId: ID,
    muted: Boolean
  }) => Boolean,
  /**
   * Writes a message into a chat the caller takes part in: as a party, or from the inbox of a team chat they answer. NOT_FOUND for a chat they cannot read, FORBIDDEN for participant care reading a reported chat, TERMS_NOT_ACCEPTED for a participant who has not accepted the terms (`acceptMessagingTerms`), CONFLICT while they cannot write there (`chat.writeRefusal`). `paperId` attaches a paper of the participant of a team chat.
   */
  sendChatMessage: (p: {
    chatId: ID,
    body: String,
    paperId?: ID | null | undefined
  }) => ChatMessage,
  /**
   * Marks a chat as read up to now for the caller: their own chats and groups, the team in its groups too. A team inbox reads a chat only on purpose (`setChatTeamStatus`, an answer): there it answers false and changes nothing, as it does for participant care reading a reported chat.
   */
  markChatRead: (p: {
    chatId: ID
  }) => Boolean,
  /**
   * Marks a chat unread again for the caller, from `messageId` on or from the latest message they did not write. For a team inbox that is the inbox's, for everybody holding it, and clears its status. False when there is nothing to mark. NOT_FOUND for a chat they cannot read or a message not of the chat, FORBIDDEN for participant care reading a reported chat.
   */
  markChatUnread: (p: {
    chatId: ID,
    messageId?: ID | null | undefined
  }) => Boolean,
  /**
   * Marks every group the caller is in (their delegation's, a committee's or custom role's, the team's groups too) as read up to now, in one conference. Answers how many.
   */
  markGroupChatsRead: (p: {
    conferenceId: ID
  }) => Int,
  /**
   * Says where a team chat stands for its inbox, for everybody holding it: `SEEN` (an answer is still to come), `IN_PROGRESS` (being worked on), `DONE` (finished, no answer needed). Reads the chat up to now. The participant learns of `SEEN` and `IN_PROGRESS`, never who. For whoever answers the inbox (FORBIDDEN otherwise, NOT_FOUND for a chat they cannot read, INVALID_INPUT for a chat that is not a team chat).
   */
  setChatTeamStatus: (p: {
    chatId: ID,
    status: ChatHandSetTeamStatus
  }) => Boolean,
  /**
   * Puts a team chat away into the archive of its inbox, or takes it out again, for everybody holding the inbox. Archiving reads the chat and finishes it (`teamStatus` `DONE`, unless answered); the next message brings it back. For whoever answers the inbox (FORBIDDEN otherwise, NOT_FOUND for a chat they cannot read).
   */
  setChatArchived: (p: {
    chatId: ID,
    archived: Boolean
  }) => Boolean,
  /**
   * Blocks (or unblocks) the other party of a direct chat: neither can write the other while it lasts. For a party of the chat (FORBIDDEN otherwise).
   */
  setChatBlocked: (p: {
    chatId: ID,
    blocked: Boolean
  }) => Boolean,
  /**
   * Takes a person out of the chats between participants of their conference, or lets them back in; they keep reaching the team. Participant care only (FORBIDDEN otherwise).
   */
  setMessagingSuspended: (p: {
    participantId: ID,
    suspended: Boolean
  }) => Boolean,
  /**
   * Hides a message of a reported chat for everybody of it, with a reason for the team. Final: the parties read a placeholder from then on, participant care and system admins keep the text with the report. Participant care of the conference while a report of the chat is open (NOT_FOUND otherwise, FORBIDDEN for a team chat, CONFLICT for a message hidden already).
   */
  hideChatMessage: (p: {
    id: ID,
    reason: String
  }) => Boolean,
  /**
   * Hides everything a person wrote into a reported chat so far, for everybody of it, with a reason for the team, and answers how many messages it hid. What they write later stays visible (`setMessagingSuspended` keeps them from writing). Final, like `hideChatMessage`, and for the same people.
   */
  hideChatMessagesOf: (p: {
    chatId: ID,
    participantId: ID,
    reason: String
  }) => Int,
  /**
   * Whether the mail about unread messages also tells the caller about the groups of their committee or custom role.
   */
  setGroupMessageNotificationEmails: (p: {
    enabled: Boolean
  }) => Boolean,
  /**
   * Whether a mail tells the caller about chat messages they left unread for a while.
   */
  setMessageNotificationEmails: (p: {
    enabled: Boolean
  }) => Boolean,
  /**
   * Asks participant care to look at a direct chat or a delegation group the caller is a party of (FORBIDDEN otherwise): while the report is open, participant care reads the chat.
   */
  reportChat: (p: {
    chatId: ID,
    reason: String
  }) => Boolean,
  /**
   * Settles every open report of a chat at once, with an optional note for the team, and answers how many it settled; the chat is private again. Participant care of the chat's conference only (NOT_FOUND otherwise, and for a chat without an open report).
   */
  resolveChatReports: (p: {
    chatId: ID,
    note?: String | null | undefined
  }) => Int,
  /**
   * Settles a report. Once none of its reports is open the chat is private again. Participant care of its conference only (NOT_FOUND otherwise).
   */
  resolveChatReport: (p: {
    id: ID
  }) => ChatReport,
  /**
   * Makes the link worker read everything of the linked CHASE again now, as on a reconnect (system admins and the linked CHASE). False while no CHASE is linked.
   */
  requestLinkSync: Boolean,
  /**
   * Asks the linked CHASE to read everything of this instance again now, through CHASE's own requestLinkSync (system admins). False while no CHASE is linked; CONFLICT when CHASE cannot be reached.
   */
  requestRemoteLinkSync: Boolean,
  /**
   * Changes the given settings of a conference; left out keeps a setting, `null` clears a nullable one. Project management changes everything; the content roles (participant care, content lead) only the links, the announcement, the postal address, the templates, the status, the feature switches and which paper types delegates may start - any other argument is refused with FORBIDDEN. Uploaded files (logo, templates) are passed by the id `requestFileUpload` returned. Dates that end up out of order (the application deadline after the start, the start after the end) are refused with INVALID_INPUT.
   */
  updateConference: (p: {
    id: ID,
    title?: String | null | undefined,
    longTitle?: String | null | undefined,
    location?: String | null | undefined,
    /**
     * A conference language (`de`, `en`, …).
     */
    language?: String | null | undefined,
    website?: String | null | undefined,
    linkToPreparationGuide?: String | null | undefined,
    linkToTeamWiki?: String | null | undefined,
    linkToServicesPage?: String | null | undefined,
    linkToPaperInbox?: String | null | undefined,
    isOpenPaperSubmission?: Boolean | null | undefined,
    /**
     * Whether delegates of non-state actors may start introduction papers (across committees). Papers already written keep working when switched off.
     */
    nsaIntroductionPapers?: Boolean | null | undefined,
    /**
     * Whether delegates of non-state actors may start position papers.
     */
    nsaPositionPapers?: Boolean | null | undefined,
    /**
     * Whether delegates of non-state actors may start working papers.
     */
    nsaWorkingPapers?: Boolean | null | undefined,
    /**
     * Whether delegates of nations may start position papers.
     */
    nationPositionPapers?: Boolean | null | undefined,
    /**
     * Whether delegates of nations may start working papers.
     */
    nationWorkingPapers?: Boolean | null | undefined,
    /**
     * Whether the authors of papers are asked below each review how helpful it was (anonymous, `reviewFeedbackStatistics`).
     */
    reviewFeedbackSurvey?: Boolean | null | undefined,
    showCalendar?: Boolean | null | undefined,
    /**
     * Whether participants read the conference's preparation guide in the app, once their roles are released too; off, the dashboard links `linkToPreparationGuide`.
     */
    guidePublished?: Boolean | null | undefined,
    /**
     * The conference series it belongs to (`conferenceSeriesList`); shared guide pages reach it only with one. `null` takes it out of its series. Project management only.
     */
    seriesId?: ID | null | undefined,
    /**
     * Whether the people of the conference can write each other in the chats.
     */
    messagingEnabled?: Boolean | null | undefined,
    /**
     * Whether the groups of the committees and custom roles are open to the participants seated there, once their seat is released. The team in a group writes any time.
     */
    groupChatsEnabled?: Boolean | null | undefined,
    /**
     * Whether the QR codes the app shows and prints are in the corporate design (round blue modules, the emblem where there is room) or plain black squares. The application documents always carry plain ones.
     */
    qrCorporateDesign?: Boolean | null | undefined,
    /**
     * An IANA time zone, such as `Europe/Berlin`.
     */
    timezone?: String | null | undefined,
    /**
     * How many tables the nametags are handed out at.
     */
    nametagBinCount?: Int | null | undefined,
    /**
     * Up to how many applicants of one supervisor and school are decided on together (all get a seat or none), which the assignment warns about; `null` switches it off.
     */
    maxCollectiveGroupSize?: Int | null | undefined,
    /**
     * How many people of one Auslandsschule may be given a guaranteed seat before the assignment warns; `null` for no limit.
     */
    maxGuaranteedSeatsPerForeignSchool?: Int | null | undefined,
    /**
     * Which share (0 to 100 percent) of all seats the Auslandsschulen together may be given as guaranteed seats before the assignment warns; `null` for no limit.
     */
    maxForeignGuaranteedSeatsPercent?: Int | null | undefined,
    /**
     * How old participants are at least on the first conference day; `null` for no lower limit. Outside the range the entry flows warn and participants cannot send their application; participant care may send it anyway.
     */
    participantMinAge?: Int | null | undefined,
    /**
     * How old participants are at most on the first conference day; `null` for no upper limit.
     */
    participantMaxAge?: Int | null | undefined,
    /**
     * How old supervisors are at least on the first conference day; `null` for no limit.
     */
    supervisorMinAge?: Int | null | undefined,
    state?: ConferenceStateEnum | null | undefined,
    applicationDeadline?: DateTime | null | undefined,
    startConference?: DateTime | null | undefined,
    endConference?: DateTime | null | undefined,
    /**
     * How long after the application deadline applications are still taken.
     */
    registrationDeadlineGracePeriodMinutes?: Int | null | undefined,
    unlockPayments?: Boolean | null | undefined,
    unlockPostals?: Boolean | null | undefined,
    /**
     * Until when the postal documents are to arrive; shown on the postal registration page and the dashboards. `null` clears it.
     */
    postalDeadline?: DateTime | null | undefined,
    /**
     * After how many days documents said to be in the post that have not arrived count as possibly lost (1 to 120).
     */
    postalLostAfterDays?: Int | null | undefined,
    feeAmount?: Float | null | undefined,
    /**
     * Until when the fee is to be paid; shown on the payment page and reminded of by mail. `null` clears it.
     */
    paymentDeadline?: DateTime | null | undefined,
    bankAccountHolder?: String | null | undefined,
    /**
     * Any country's IBAN, spaces allowed.
     */
    iban?: String | null | undefined,
    /**
     * A BIC of 8 or 11 characters.
     */
    bic?: String | null | undefined,
    bankName?: String | null | undefined,
    /**
     * A three letter code, such as `EUR`.
     */
    currency?: String | null | undefined,
    postalName?: String | null | undefined,
    postalStreet?: String | null | undefined,
    postalApartment?: String | null | undefined,
    postalZip?: String | null | undefined,
    postalCity?: String | null | undefined,
    postalCountry?: String | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    imageFileId?: ID | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    emblemFileId?: ID | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    logoFileId?: ID | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    contractFileId?: ID | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    guardianConsentFileId?: ID | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    mediaConsentFileId?: ID | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    termsAndConditionsFileId?: ID | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.
     */
    certificateFileId?: ID | null | undefined
  }) => Conference,
  /**
   * Places a document's generated parts on the conference's template (the layout editor in the document settings); `null` returns that document to the default positions. A layout that does not fit the document is refused with INVALID_INPUT.
   */
  setDocumentLayout: (p: {
    conferenceId: ID,
    document: LayoutDocument,
    /**
     * Where each element goes, by the element names of `#lib/helpers/documentLayout`; elements left out keep their defaults.
     */
    layout?: JSON | null | undefined
  }) => Conference,
  /**
   * Creates a whole conference - committees, non-state actors and custom roles - from a seeding document (JSON, as string or parsed). System admins only. A malformed document, or one naming unknown nations, is refused with INVALID_INPUT.
   */
  seedNewConference: (p: {
    data: JSON
  }) => Conference,
  /**
   * Writes the given fields of a person's status in a conference (participant care); fields left out or `null` stay as they are. The row is addressed by id, or by conference plus user id or email: a person without a row gets one if they take part in the conference or are on its team. An unknown email answers NOT_FOUND, an access card another participant carries or a document number another one has CONFLICT.
   */
  upsertConferenceParticipant: (p: {
    id?: ID | null | undefined,
    conferenceId: ID,
    userId?: ID | null | undefined,
    userEmail?: EmailAddress | null | undefined,
    termsAndConditions?: AdministrativeStatusEnum | null | undefined,
    guardianConsent?: AdministrativeStatusEnum | null | undefined,
    mediaConsent?: AdministrativeStatusEnum | null | undefined,
    mediaConsentStatus?: MediaConsentStatusEnum | null | undefined,
    paymentStatus?: AdministrativeStatusEnum | null | undefined,
    didAttend?: Boolean | null | undefined,
    assignedDocumentNumber?: Int | null | undefined,
    /**
     * Gives the person the number after the highest one in the conference, instead of `assignedDocumentNumber`. A person who has a number keeps it.
     */
    assignNextDocumentNumber?: Boolean | null | undefined,
    accessCardId?: String | null | undefined
  }) => ConferenceParticipant,
  /**
   * Sets a person's school in a conference: the only school a person taking part has, which the seats and numbers per school count, and which the assignment never changes. Without `id` it is the caller's own (as a delegate, single participant or supervisor); with it, participant care correcting somebody's. Both school arguments null removes it, both left out keeps it.
   */
  setParticipantSchool: (p: {
    conferenceId: ID,
    /**
     * The participant row; left out for the caller's own.
     */
    id?: ID | null | undefined,
    /**
     * An existing school.
     */
    schoolId?: ID | null | undefined,
    /**
     * The name of a school to find (ignoring case and spacing) or create.
     */
    schoolName?: String | null | undefined
  }) => ConferenceParticipant,
  /**
   * How far the caller is in the steps of their own postal registration; fields left out or `null` stay as they are. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND without a part in the conference.
   */
  updatePostalProgress: (p: {
    conferenceId: ID,
    /**
     * They read what it is about.
     */
    infoRead?: Boolean | null | undefined,
    /**
     * The fingerprint of the details they confirmed; others than these are asked about again.
     */
    confirmedDetails?: String | null | undefined,
    /**
     * What they confirmed: that they are, or are not, of age at the conference.
     */
    confirmedOfAge?: Boolean | null | undefined
  }) => ConferenceParticipant,
  /**
   * Says the postal documents are in the post (`sent: true`, kept as `postalSentAt` with the reporter as `postalSentById`; an earlier report stays) or takes that back (`false`). Only their word: no status changes. Without `participantIds` for the caller themselves; a supervisor may name the people they supervise in the conference (FORBIDDEN otherwise). CONFLICT for documents that arrived (`postalArrivedAt`). FORBIDDEN for an AI assistant and while impersonating. Answers how many rows changed.
   */
  reportPostalSent: (p: {
    conferenceId: ID,
    /**
     * The participant rows whose documents went, the caller's own or their students'.
     */
    participantIds?: ID[] | null | undefined,
    sent: Boolean
  }) => Int,
  /**
   * How far the caller is on their own payment page; fields left out or `null` stay as they are. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND without a part in the conference.
   */
  updatePaymentProgress: (p: {
    conferenceId: ID,
    /**
     * They read what the payment is about.
     */
    infoRead?: Boolean | null | undefined
  }) => ConferenceParticipant,
  /**
   * Sets whether everybody registered in the conference attended (participant care), creating the participant rows that are missing.
   */
  updateAllConferenceParticipants: (p: {
    conferenceId: ID,
    didAttend?: Boolean | null | undefined
  }) => UpdateAllConferenceParticipantsResponse,
  /**
   * Adds a non-state actor to the conference, with how many seats it has. A name or abbreviation another role of the conference has is refused with CONFLICT.
   */
  createNonStateActor: (p: {
    conferenceId: ID,
    name: String,
    /**
     * A Phosphor icon name (such as `leaf`), see phosphoricons.com; empty or left out shows none.
     */
    icon?: String | null | undefined,
    /**
     * How many people the role seats.
     */
    seatAmount: Int,
    abbreviation: String,
    description: String
  }) => ConferenceRole,
  /**
   * Changes the given fields of a non-state actor; left out or `null` keeps a field, an empty `icon` clears the icon. Lowering its seats drops the applications that no longer fit; lowering them below the members of the delegation assigned to it is refused with CONFLICT. A name or abbreviation another role of the conference has is refused with CONFLICT.
   */
  updateNonStateActor: (p: {
    id: ID,
    name?: String | null | undefined,
    abbreviation?: String | null | undefined,
    description?: String | null | undefined,
    /**
     * A Phosphor icon name (such as `leaf`), see phosphoricons.com; empty or left out shows none.
     */
    icon?: String | null | undefined,
    seatAmount?: Int | null | undefined
  }) => ConferenceRole,
  /**
   * Deletes a non-state actor, together with the applications for it and its place in the assignment draft. Refused with CONFLICT while a delegation is assigned to it.
   */
  deleteNonStateActor: (p: {
    id: ID
  }) => Boolean,
  /**
   * Adds a custom role for single participants, such as the press, with how many it seats. A name another role of the conference has is refused with CONFLICT.
   */
  createCustomRole: (p: {
    conferenceId: ID,
    name: String,
    /**
     * A Phosphor icon name (such as `leaf`), see phosphoricons.com; empty or left out shows none.
     */
    icon?: String | null | undefined,
    /**
     * How many people the role seats.
     */
    seatAmount: Int,
    description?: String | null | undefined
  }) => ConferenceRole,
  /**
   * Changes the given fields of a custom role; left out keeps a field, `null` clears the description or icon, an empty name keeps the old one. Seats below the people already holding it are refused with CONFLICT, as is a name another role of the conference has.
   */
  updateCustomRole: (p: {
    id: ID,
    name?: String | null | undefined,
    description?: String | null | undefined,
    /**
     * A Phosphor icon name (such as `leaf`), see phosphoricons.com; empty or left out shows none.
     */
    icon?: String | null | undefined,
    seatAmount?: Int | null | undefined
  }) => ConferenceRole,
  /**
   * Deletes a custom role, together with the wishes for it and its place in the assignment draft. Refused with CONFLICT while somebody holds it.
   */
  deleteCustomRole: (p: {
    id: ID
  }) => Boolean,
  /**
   * Adds a conference series. System admins only (FORBIDDEN otherwise).
   */
  createConferenceSeries: (p: {
    name: String,
    abbreviation: String
  }) => ConferenceSeries,
  /**
   * Renames a conference series; left out keeps a field. System admins only (FORBIDDEN otherwise).
   */
  updateConferenceSeries: (p: {
    id: ID,
    name?: String | null | undefined,
    abbreviation?: String | null | undefined
  }) => ConferenceSeries,
  /**
   * Deletes a conference series no conference and no guide page belongs to (CONFLICT otherwise). System admins only (FORBIDDEN otherwise).
   */
  deleteConferenceSeries: (p: {
    id: ID
  }) => Boolean,
  /**
   * Registers the caller as a supervisor of the conference, or, with `userId`, participant care registers someone else (in any stage). CONFLICT for a sign-up of their own once the conference is over (any earlier stage takes one), for one of their own attending in person while the plausibility checks find something about them (`applicationBlockers`), or when the person takes part in the conference already or is on its team.
   */
  createConferenceSupervisor: (p: {
    conferenceId: ID,
    /**
     * Somebody else to register; left out registers the caller.
     */
    userId?: ID | null | undefined,
    /**
     * Whether they attend the conference themselves; true when left out.
     */
    plansOwnAttendenceAtConference?: Boolean | null | undefined,
    /**
     * An existing school as the supervisor's own; neither school argument for none.
     */
    schoolId?: ID | null | undefined,
    /**
     * The name of a school to find (ignoring case and spacing) or create.
     */
    schoolName?: String | null | undefined
  }) => ConferenceSupervisor,
  /**
   * Participant care turning a delegate into a supervisor, for someone too old to be a delegate: they leave their delegation (a new head delegate, an empty delegation deleted), keep their part in the conference, are no longer supervised, and supervise everyone left in the delegation. Attending in person.
   */
  makeDelegationMemberSupervisor: (p: {
    delegationMemberId: ID
  }) => ConferenceSupervisor,
  /**
   * Changes whether the supervisor plans to attend the conference themselves: the supervisor, or participant care. Switching it on is refused with CONFLICT while the plausibility checks find something about them (`applicationBlockers`), unless participant care does it, who may override them; switching it off never is.
   */
  updateConferenceSupervisor: (p: {
    id: ID,
    plansOwnAttendenceAtConference: Boolean
  }) => ConferenceSupervisor,
  /**
   * Puts a delegate or single participant into a supervisor's care by the supervisor's connection code: the caller themselves, or, with `userId`, participant care someone else. A wrong code answers NOT_FOUND (ten in ten minutes: TOO_MANY_ATTEMPTS); a supervisor or team member cannot be supervised (CONFLICT).
   */
  connectToConferenceSupervisor: (p: {
    conferenceId: ID,
    connectionCode: String,
    /**
     * Somebody else to connect; left out connects the caller.
     */
    userId?: ID | null | undefined
  }) => ConferenceSupervisor,
  /**
   * Ends a supervision, so the supervisor no longer looks after the person: the person, the supervisor, or participant care.
   */
  disconnectFromConferenceSupervisor: (p: {
    supervisorId: ID,
    /**
     * The supervised person.
     */
    userId: ID
  }) => Boolean,
  /**
   * Gives the supervisor a new connection code: the supervisor, or participant care. The old one stops working; people already connected stay so.
   */
  rotateSupervisorConnectionCode: (p: {
    id: ID
  }) => ConferenceSupervisor,
  /**
   * Creates a delegation with the caller as its head delegate, who names their own school. Refused with CONFLICT outside the registration window or when the caller already takes part in the conference.
   */
  createDelegation: (p: {
    conferenceId: ID,
    /**
     * An existing school as the applicant's own; leave out to name one by `schoolName`.
     */
    schoolId?: ID | null | undefined,
    /**
     * The name of a school to find (ignoring case and spacing) or create. Neither school argument means no school.
     */
    schoolName?: String | null | undefined,
    motivation?: String | null | undefined,
    experience?: String | null | undefined
  }) => Delegation,
  /**
   * Changes a delegation in one go; arguments left out stay as they are. Anything refused leaves the delegation as it was. Applying needs enough members, role applications, both texts and members the plausibility checks find nothing about (`applicationBlockers`; CONFLICT otherwise), which participant care may override; applicants withdraw only while the conference takes registrations, participant care at any stage.
   */
  updateDelegation: (p: {
    id: ID,
    /**
     * Sends the application (true) or takes it back (false).
     */
    applied?: Boolean | null | undefined,
    /**
     * Hands out a new entry code; the old one stops working.
     */
    resetEntryCode?: Boolean | null | undefined,
    /**
     * Makes this member the head delegate instead of the current one.
     */
    newHeadDelegateUserId?: ID | null | undefined,
    /**
     * `null` clears it.
     */
    experience?: String | null | undefined,
    /**
     * `null` clears it.
     */
    motivation?: String | null | undefined
  }) => Delegation,
  /**
   * Deletes a delegation together with its members, role applications and papers. The head delegate may until the delegation has applied, participant care at any time.
   */
  deleteDelegation: (p: {
    id: ID
  }) => Boolean,
  /**
   * Joins the caller to a delegation by its entry code, with the newcomer's own school. A wrong code answers NOT_FOUND (ten in ten minutes: TOO_MANY_ATTEMPTS); outside the registration window, an applied delegation or a caller already in the conference answer CONFLICT.
   */
  createDelegationMember: (p: {
    conferenceId: ID,
    entryCode: String,
    /**
     * An existing school as the newcomer's own; neither school argument keeps the one they have.
     */
    schoolId?: ID | null | undefined,
    /**
     * The name of a school to find (ignoring case and spacing) or create.
     */
    schoolName?: String | null | undefined
  }) => DelegationMember,
  /**
   * Removes a delegate: the member themselves or their head delegate until the delegation has applied, participant care at any time. If the head delegate leaves, another member is promoted; if nobody is left, the delegation itself goes.
   */
  deleteDelegationMember: (p: {
    id: ID
  }) => Boolean,
  /**
   * Participant care placing a user straight into the delegation holding a role, bypassing the application. The user's delegation membership or single registration in the conference is cleared first; a supervisor or team member is refused with CONFLICT, as is a role with no seat left or a committee that already seats as many of the delegation as it may. The delegation is created for the role if none holds it yet.
   */
  createAppliedDelegationMember: (p: {
    userId: ID,
    conferenceId: ID,
    /**
     * A nation or non-state actor of the conference.
     */
    assignedRoleId: ID,
    /**
     * A committee of the conference that seats the role; left out seats nowhere.
     */
    assignedCommitteeId?: ID | null | undefined
  }) => DelegationMember,
  /**
   * Moves a delegate into a committee that seats their delegation's role. When the committee is already full for the delegation, participant care displaces the longest-untouched occupant into the seat this member leaves; a head delegate is refused with CONFLICT.
   */
  updateDelegationMemberCommittee: (p: {
    id: ID,
    assignedCommitteeId: ID
  }) => DelegationMember,
  /**
   * Applies a committee assignment in one go: the head delegate's committee assignment page, or the delegation modal clearing its members' committees (a null committee). Every committee has to be the conference's and seat the member's delegation; one pairing refused, or a committee left with more of a delegation than it seats (CONFLICT), rolls the whole batch back. Answers with the members it seated.
   */
  assignCommitteesToDelegationMembers: (p: {
    conferenceId: ID,
    assignments: CommitteeAssignmentInput[]
  }) => DelegationMember[],
  /**
   * Swaps the seats (delegation and committee) of two delegates, or moves one into a free seat of a role. Head delegates stay with the seat unless `headDelegateMemberIds` chooses them; every delegation keeps exactly one. A taken seat or a concurrent switch answers CONFLICT. Answers with the members moved.
   */
  switchDelegationMemberSeats: (p: {
    conferenceId: ID,
    memberId: ID,
    /**
     * Swap with this member; leave out to move into a free seat instead.
     */
    otherMemberId?: ID | null | undefined,
    /**
     * Move into a free seat of this role, instead of swapping.
     */
    targetRoleId?: ID | null | undefined,
    /**
     * The committee of the free seat, for a nation's role.
     */
    targetCommitteeId?: ID | null | undefined,
    /**
     * The head delegates of the delegations involved after the switch; left out keeps the defaults.
     */
    headDelegateMemberIds?: ID[] | null | undefined
  }) => DelegationMember[],
  /**
   * Sends a person one mail they are owed right now, however often it went out before and whether or not its kind is switched on. Logged as sent by hand, by the caller. CONFLICT when they are not owed it (any more).
   */
  sendPersonEmail: (p: {
    conferenceId: ID,
    userId: ID,
    kind: EmailKindEnum,
    subjectKey: String
  }) => SendPersonEmailResult,
  /**
   * Tells the person of a participant row by mail that the badge they lost was handed in to participant care (BADGE_FOUND). Sent right away and logged as sent by hand, by the caller; every call sends it again. NOT_FOUND for a row the caller may not update.
   */
  notifyBadgeFound: (p: {
    /**
     * The person's participant row.
     */
    id: ID
  }) => SendPersonEmailResult,
  /**
   * Sends everything of `kinds` the conference owes right now and has not sent, switched to automatic or not, in the background. Answers how many mails that is.
   */
  sendOpenEmails: (p: {
    conferenceId: ID,
    kinds: EmailKindEnum[]
  }) => Int,
  /**
   * Marks everything of `kinds` the conference owes right now as skipped, so it is never sent. Answers how many mails that was.
   */
  skipOpenEmails: (p: {
    conferenceId: ID,
    kinds: EmailKindEnum[]
  }) => Int,
  /**
   * Changes a conference's own text for one kind and language. A field left out stays as it is; an empty one or `null` goes back to the default. Once all three are back, the row goes. A subject or heading over 200 characters, or a body over 10,000, is refused with INVALID_INPUT.
   */
  upsertConferenceEmailText: (p: {
    conferenceId: ID,
    kind: EmailKindEnum,
    locale: String,
    subject?: String | null | undefined,
    heading?: String | null | undefined,
    body?: String | null | undefined
  }) => Boolean,
  /**
   * Writes the footer under every mail the conference sends, for one language. An empty one removes it: mails in that language go out without. Over 10,000 characters is refused with INVALID_INPUT.
   */
  setConferenceEmailFooter: (p: {
    conferenceId: ID,
    locale: String,
    text: String
  }) => Boolean,
  /**
   * Sets how many mails per second the sweeps of a conference (the team's "send now" and the `send-emails` job) send at most; `null` lifts the limit. A whole number from 1 to 1000, else INVALID_INPUT.
   */
  setConferenceEmailsPerSecond: (p: {
    conferenceId: ID,
    emailsPerSecond?: Int | null | undefined
  }) => Boolean,
  /**
   * Switches the automatic sending of one kind on or off for a conference: the `send-emails` job sends what is owed of the kinds switched on. The kinds always sent where they happen (the team invitation, the found badge) cannot be switched (INVALID_INPUT).
   */
  setConferenceEmailEnabled: (p: {
    conferenceId: ID,
    kind: EmailKindEnum,
    enabled: Boolean,
    /**
     * Switching on with `false` marks everybody the kind would reach right now as skipped, so only what happens from now on is sent.
     */
    notifyExisting?: Boolean | null | undefined
  }) => Boolean,
  /**
   * Resets the password. Where the provider's password expiration policy is on, the login gets a new temporary password, which the provider asks to change at the next sign-in; the mail to the person carries it and it is answered once. Otherwise nothing changes at the provider and the person is mailed a link to choose a new password themselves (resetLinkSent). byLink names the method the caller confirmed (ManagedAccount.temporaryPasswords): CONFLICT when the policy changed since. Logged with the reason; a mail to the person (ACCOUNT_CHANGED) is attempted every time, mailSent and mailError say whether it went out (a failed mail does not undo the change). FORBIDDEN for an AI assistant and while impersonating; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation). FORBIDDEN too where the deployment has no Management API credentials; CONFLICT when the provider refuses before anything changed (complete: false where it stops halfway).
   */
  resetAccountPassword: (p: {
    conferenceId: ID,
    userId: ID,
    /**
     * How the caller made sure it is the person asking, and what they asked for.
     */
    reason: String,
    /**
     * The method the caller confirmed: true for the link, false for a temporary password.
     */
    byLink?: Boolean | null | undefined
  }) => AccountActionResult,
  /**
   * Removes a second factor (a passkey, the authenticator app, the backup codes); removing the last passkey or app removes the backup codes too. Logged with the reason; a mail to the person (ACCOUNT_CHANGED) is attempted every time, mailSent and mailError say whether it went out (a failed mail does not undo the change). FORBIDDEN for an AI assistant and while impersonating; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation). FORBIDDEN too where the deployment has no Management API credentials; CONFLICT when the provider refuses before anything changed (complete: false where it stops halfway).
   */
  removeAccountFactor: (p: {
    conferenceId: ID,
    userId: ID,
    /**
     * How the caller made sure it is the person asking, and what they asked for.
     */
    reason: String,
    factorId: ID
  }) => AccountActionResult,
  /**
   * Unlinks a social login (google, apple, …) from the account. Logged with the reason; a mail to the person (ACCOUNT_CHANGED) is attempted every time, mailSent and mailError say whether it went out (a failed mail does not undo the change). FORBIDDEN for an AI assistant and while impersonating; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation). FORBIDDEN too where the deployment has no Management API credentials; CONFLICT when the provider refuses before anything changed (complete: false where it stops halfway).
   */
  unlinkAccountIdentity: (p: {
    conferenceId: ID,
    userId: ID,
    /**
     * How the caller made sure it is the person asking, and what they asked for.
     */
    reason: String,
    target: String
  }) => AccountActionResult,
  /**
   * Suspends the account (no sign-in anywhere, every session ended) or lifts the suspension. Logged with the reason; a mail to the person (ACCOUNT_CHANGED) is attempted every time, mailSent and mailError say whether it went out (a failed mail does not undo the change). FORBIDDEN for an AI assistant and while impersonating; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation). FORBIDDEN too where the deployment has no Management API credentials; CONFLICT when the provider refuses before anything changed (complete: false where it stops halfway).
   */
  setAccountSuspended: (p: {
    conferenceId: ID,
    userId: ID,
    /**
     * How the caller made sure it is the person asking, and what they asked for.
     */
    reason: String,
    suspended: Boolean
  }) => AccountActionResult,
  /**
   * Ends every session of the account at the provider and revokes every app's grants; access tokens apps already hold run out on their own. Logged with the reason; a mail to the person (ACCOUNT_CHANGED) is attempted every time, mailSent and mailError say whether it went out (a failed mail does not undo the change). FORBIDDEN for an AI assistant and while impersonating; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation). FORBIDDEN too where the deployment has no Management API credentials; CONFLICT when the provider refuses before anything changed (complete: false where it stops halfway).
   */
  signOutAccountEverywhere: (p: {
    conferenceId: ID,
    userId: ID,
    /**
     * How the caller made sure it is the person asking, and what they asked for.
     */
    reason: String
  }) => AccountActionResult,
  /**
   * Creates a guide page (a draft; nobody reads it before it is published and a sidebar names it), shared as `scope` says, seen from the conference: EVERYWHERE, YEAR or SERIES need the conference to belong to a series (INVALID_INPUT otherwise). `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).
   */
  createGuidePage: (p: {
    conferenceId: ID,
    scope: GuideScopeKind,
    title: String,
    /**
     * The text as a TipTap document: paragraph, heading (level 2–4), bulletList, orderedList, listItem, blockquote, horizontalRule, hardBreak, image (`src: "file:<id>"`, `alt`, `title` as caption), callout (`icon`: a Phosphor icon name such as `info`, `question`, `map-pin`; `color`: info|success|warning|error|neutral; block content), toggle (`summary`; block content), button (`href`, `label`), embed (`url`, YouTube); marks bold, italic, underline, strike, code, link (`href`: http(s), mailto, `guide:<pageId>` or `file:<fileId>`). Either this or `markdown`.
     */
    content?: JSON | null | undefined,
    /**
     * The text as Markdown (preferred): `##`–`####` headings, paragraphs, **bold**, *italic*, ~~strike~~, `code`, lists, `>` quotes, `---`, links (`[text](https://…)`, `[text](guide:<pageId>)` to another page, `[label](file:<fileId>)` to a download), images (`![caption](file:<fileId>)`), placeholders `{{Konferenz}}`, `{{Gremium}}`, `{{Themen}}`. Either this or `content`.
     */
    markdown?: String | null | undefined
  }) => GuidePage,
  /**
   * The guide page of a committee (`committeeId`) or of an agenda item (`agendaItemId`), created empty and titled after it when there is none yet. These pages fill the sidebar's committee template and stay in their conference. `editGuide` in its conference (NOT_FOUND otherwise).
   */
  ensureGuidePageOf: (p?: {
    committeeId?: ID | null | undefined,
    agendaItemId?: ID | null | undefined
  }) => GuidePage,
  /**
   * Writes a page's draft: its title and/or text (as Markdown or TipTap JSON); left out keeps them. Participants read it only once it is published. Markdown over a draft with callouts, toggles, buttons or embeds would drop them: CONFLICT unless `replaceRichBlocks`. CONFLICT as well when the draft changed since `expectedDraftUpdatedAt`. For whoever holds `editGuide` in a conference the page reaches (NOT_FOUND otherwise).
   */
  updateGuidePageDraft: (p: {
    id: ID,
    title?: String | null | undefined,
    /**
     * The text as a TipTap document: paragraph, heading (level 2–4), bulletList, orderedList, listItem, blockquote, horizontalRule, hardBreak, image (`src: "file:<id>"`, `alt`, `title` as caption), callout (`icon`: a Phosphor icon name such as `info`, `question`, `map-pin`; `color`: info|success|warning|error|neutral; block content), toggle (`summary`; block content), button (`href`, `label`), embed (`url`, YouTube); marks bold, italic, underline, strike, code, link (`href`: http(s), mailto, `guide:<pageId>` or `file:<fileId>`). Either this or `markdown`.
     */
    content?: JSON | null | undefined,
    /**
     * The text as Markdown (preferred): `##`–`####` headings, paragraphs, **bold**, *italic*, ~~strike~~, `code`, lists, `>` quotes, `---`, links (`[text](https://…)`, `[text](guide:<pageId>)` to another page, `[label](file:<fileId>)` to a download), images (`![caption](file:<fileId>)`), placeholders `{{Konferenz}}`, `{{Gremium}}`, `{{Themen}}`. Either this or `content`.
     */
    markdown?: String | null | undefined,
    replaceRichBlocks?: Boolean | null | undefined,
    /**
     * The `draftUpdatedAt` the editor last saw.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined
  }) => GuidePage,
  /**
   * Sets where a general page's draft is shared, seen from the conference (`scope` reaching it); takes effect with the next publish. Committee and agenda item pages stay in their conference (INVALID_INPUT). `editGuide` in the conference, and the page reaching one of the caller's (NOT_FOUND / FORBIDDEN otherwise).
   */
  setGuidePageScope: (p: {
    id: ID,
    conferenceId: ID,
    scope: GuideScopeKind
  }) => GuidePage,
  /**
   * Publishes a page's draft as a new version: participants of every conference its scope reaches read it from now on, where a sidebar names it. Read `guidePagePublishPreview` first and show it. An agenda item page renders its committee text (PDF) on publish; a failed render fails the publish. For whoever may change the page (NOT_FOUND otherwise).
   */
  publishGuidePage: (p: {
    id: ID
  }) => GuidePage,
  /**
   * Copies a published version's title, text and scope into the page's draft; publish to make it current again. For whoever may change the page (NOT_FOUND otherwise).
   */
  restoreGuidePageVersion: (p: {
    id: ID,
    versionId: ID
  }) => GuidePage,
  /**
   * Downloads a file (image or PDF, up to 20 MB) from an allowed host (the old guide: guide.dmun.de, cdn.dmun.de) and stores it as a guide file; answers its id for `file:<id>` in a page. Other hosts, types and sizes are refused (INVALID_INPUT). `editGuide` in the conference (FORBIDDEN otherwise).
   */
  importGuideFile: (p: {
    conferenceId: ID,
    url: String
  }) => ImportedGuideFile,
  /**
   * Deletes a general page with its versions. CONFLICT while a published sidebar names it; committee and agenda item pages go with their committee or agenda item (INVALID_INPUT). For whoever may change the page (NOT_FOUND otherwise).
   */
  deleteGuidePage: (p: {
    id: ID
  }) => Boolean,
  /**
   * Issues a signed letter of `kind` (an invitation for a visa when left out) to the recipient naming `userIds`, signed by the caller, and answers the PDF as base64. It goes to `customAddress` when `addressSource` is `CUSTOM`; otherwise an exemption request goes to the head of the recipient's school, whatever `addressSource` says. Nothing is stored: its QR code carries what it states. FORBIDDEN without `manageParticipants`, NOT_FOUND when somebody named takes no part in the conference.
   */
  invitationLetterPdf: (p: {
    conferenceId: ID,
    recipientUserId: ID,
    userIds: ID[],
    locale: String,
    addressSource: InvitationLetterAddressSource,
    /**
     * The address lines typed when `addressSource` is `CUSTOM`.
     */
    customAddress?: String[] | null | undefined,
    kind?: LetterKind | null | undefined,
    /**
     * What this letter says after the people table, with `{placeholders}`; left out, the conference template or the generated text.
     */
    body?: String | null | undefined
  }) => String,
  /**
   * Stores the conference's own text after the people table of its letters of `kind` in `locale` (paragraphs by blank lines, `{placeholders}`); `null` or empty goes back to the generated text. FORBIDDEN without `manageParticipants`.
   */
  setInvitationLetterTemplate: (p: {
    conferenceId: ID,
    kind: LetterKind,
    locale: String,
    body?: String | null | undefined
  }) => Boolean,
  /**
   * Publishes a conference's sidebar draft: its participants see these sections from now on (once the conference published its guide). Every page it names has to be published in the conference (CONFLICT, naming them, otherwise). `editGuide` in the conference (FORBIDDEN otherwise).
   */
  publishGuideOutline: (p: {
    conferenceId: ID
  }) => Boolean,
  /**
   * Copies a published version of a conference's sidebar into its draft. `editGuide` in the conference (FORBIDDEN otherwise).
   */
  restoreGuideOutlineVersion: (p: {
    conferenceId: ID,
    versionId: ID
  }) => Boolean,
  /**
   * Writes a conference's sidebar draft, replacing it whole; participants see it once published. For small changes prefer the single ones (addGuideSection, addGuideEntry, moveGuideEntry, …), which keep the rest as it is. `editGuide` in the conference (FORBIDDEN otherwise), INVALID_INPUT for an outline that does not fit; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT). The whole sidebar as JSON: `{ sections: [{ id, title, audience, entries: [{ pageId, label?, audience? }] }], committeeTemplate?: { position, titleFormat: "COMMITTEE_NAME", slots: [{ type: "page", pageId, label? } | { type: "committeePage", label? } | { type: "agendaItemPages" }] } }`. An audience is `{ type: "everyone" | "delegates" | "nonStateActors" | "supervisors" }` or `{ type: "customRoles", roleIds: [...] }`; supervisors and the team see everything. The template makes one section per committee, for its delegates, at `position` among the sections. Every page has to reach the conference, every role be one of its custom roles.
   */
  updateGuideOutlineDraft: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    outline: JSON
  }) => GuideOutlineDraftChange,
  /**
   * Adds a section to the sidebar, last or at `position` among the blocks (the sections and the committee template, in the sidebar's order); answers its `sectionId`. Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  addGuideSection: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    title: String,
    /**
     * Who it is for (default: everyone).
     */
    audience?: GuideAudienceInput | null | undefined,
    position?: Int | null | undefined
  }) => GuideOutlineDraftChange,
  /**
   * Renames a section or changes who it is for; what is left out stays. Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  updateGuideSection: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID,
    title?: String | null | undefined,
    /**
     * Who it is for.
     */
    audience?: GuideAudienceInput | null | undefined
  }) => GuideOutlineDraftChange,
  /**
   * Removes a section with its entries (the pages stay). Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  removeGuideSection: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID
  }) => GuideOutlineDraftChange,
  /**
   * Moves a section (`sectionId`), the committee template (`template: true`) or the topic overview (`topicOverview: true`) to `position` among the blocks (the sections, the template and the overview, in the sidebar's order; past the end: last). Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  moveGuideSection: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId?: ID | null | undefined,
    template?: Boolean | null | undefined,
    topicOverview?: Boolean | null | undefined,
    position: Int
  }) => GuideOutlineDraftChange,
  /**
   * Lists a page in a section, last or before the entry at `position`. The page has to reach the conference (`guideLibrary`). Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  addGuideEntry: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID,
    pageId: ID,
    position?: Int | null | undefined,
    label?: String | null | undefined,
    /**
     * Only for these readers of the section (default: all of them).
     */
    audience?: GuideAudienceInput | null | undefined
  }) => GuideOutlineDraftChange,
  /**
   * Changes the entry of a page in a section (its first, should the section list the page twice): its label or its own audience. Left out stays, `null` clears (the page title; the section's audience). Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  updateGuideEntry: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID,
    pageId: ID,
    label?: String | null | undefined,
    /**
     * Only for these readers of the section; null: all of them.
     */
    audience?: GuideAudienceInput | null | undefined
  }) => GuideOutlineDraftChange,
  /**
   * Moves the entry of a page (`sectionId`, `pageId`) within its section, into another (`toSectionId`) or into the committee template as a page shared by all committees (`toTemplate: true`), before what stands at `position` once it left (left out or past the end: last). Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  moveGuideEntry: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID,
    pageId: ID,
    toSectionId?: ID | null | undefined,
    toTemplate?: Boolean | null | undefined,
    position?: Int | null | undefined
  }) => GuideOutlineDraftChange,
  /**
   * Takes a page out of a section (its first entry there); the page stays. Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  removeGuideEntry: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID,
    pageId: ID
  }) => GuideOutlineDraftChange,
  /**
   * Switches the committee template on or off. It makes one section per committee, for its delegates. Switched on it starts with the committee's page and its agenda items' pages after the first section, or takes `slots` (which replace the slots it has). Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  setGuideTemplate: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    enabled: Boolean,
    slots?: GuideTemplateSlotInput[] | null | undefined
  }) => GuideOutlineDraftChange,
  /**
   * Switches the topic overview on or off: one section listing every committee's page (labelled with the committee's name) with its agenda items' pages beneath, so readers without a committee of their own can prepare all topics. Delegates never see it (they have their committee section); it is for non-state actors, supervisors (besides their committee sections) and the custom roles in `roleIds`. A new one stands last (move it with moveGuideSection, `topicOverview: true`) and is for non-state actors and supervisors; what is left out stays. Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  setGuideTopicOverview: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    enabled: Boolean,
    title?: String | null | undefined,
    nonStateActors?: Boolean | null | undefined,
    supervisors?: Boolean | null | undefined,
    /**
     * Custom roles of the conference that read it (replaces the list).
     */
    roleIds?: ID[] | null | undefined
  }) => GuideOutlineDraftChange,
  /**
   * Moves a slot of the committee template from index `from` to index `to` (past the end: last). Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.
   */
  moveGuideTemplateSlot: (p: {
    conferenceId: ID,
    /**
     * The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.
     */
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    from: Int,
    to: Int
  }) => GuideOutlineDraftChange,
  /**
   * Publishes the guide's changes like the workspace's "publish changes": first the pages waiting to be published (`guidePendingChanges`; `pageIds` picks some of them), then the sidebar draft. Participants of every conference a published page reaches read it from now on. Read `guidePendingChanges` (and `guidePagePublishPreview` for shared pages) and show it first. Pages already published stay so when the sidebar fails (CONFLICT, naming pages it uses that are still unpublished). `editGuide` in the conference (FORBIDDEN otherwise).
   */
  publishGuideChanges: (p: {
    conferenceId: ID,
    pageIds?: ID[] | null | undefined
  }) => GuidePublishedChanges,
  /**
   * Switches one of the caller's notifications on or off: a topic of `myNotificationSettings` in a conference, by mail or Slack, or in the summary. NOT_FOUND when they are not on that team, INVALID_INPUT for a topic that is not theirs, for `TEAM_MAILS` in the summary, and for switching off the last channel of `TEAM_MAILS`.
   */
  setNotificationPreference: (p: {
    conferenceId: ID,
    topic: NotificationTopicEnum,
    /**
     * For `COMMITTEE_INBOX`: the function.
     */
    teamFunctionId?: ID | null | undefined,
    /**
     * `DIGEST`: whether the topic is in the summary.
     */
    channel: NotificationChannelEnum,
    enabled: Boolean
  }) => Boolean,
  /**
   * Switches all of the caller's notifications on or off, by mail, Slack and in the summary: those of one conference, or without `conferenceId` those of every conference `myNotificationSettings` lists. The agenda items they follow are switched alike (mail, Slack, summary); they keep following them, and their webhooks stay. Without `conferenceId`, the changes on papers they reviewed (`myReviewedPaperSetting`) are switched alike too; that choice is the same in every conference, so one conference leaves it. The mails to the team (`TEAM_MAILS`) keep coming by mail. NOT_FOUND when they are not on that conference's team.
   */
  setAllNotificationPreferences: (p: {
    conferenceId?: ID | null | undefined,
    enabled: Boolean
  }) => Boolean,
  /**
   * Changes when the caller is told (`myNotificationSchedule`); what is left out stays. `digestIntervalDays: null` switches the summary off. Only the options the settings page offers: delay 0-240 minutes, pause 0-24 hours, a summary every 1-3 days at a full hour. INVALID_INPUT for anything else, and when the summary would come neither by mail nor on Slack.
   */
  updateNotificationSchedule: (p?: {
    delayMinutes?: Int | null | undefined,
    cooldownMinutes?: Int | null | undefined,
    digestIntervalDays?: Int | null | undefined,
    digestHour?: Int | null | undefined,
    digestEmail?: Boolean | null | undefined,
    digestSlack?: Boolean | null | undefined
  }) => Boolean,
  /**
   * Sends the caller their summary right now, marked as a test, on the channels they chose, whatever the schedule says; the next one still comes on time. FORBIDDEN for an AI assistant.
   */
  sendDigestPreview: DigestPreviewResult,
  /**
   * Sends the caller a direct message in the conference's Slack workspace and answers how it went. NOT_FOUND when they are not on that team, CONFLICT while the conference has no workspace.
   */
  sendSlackTestMessage: (p: {
    conferenceId: ID
  }) => SlackConnection,
  /**
   * Sends the caller a test of one of their notifications (a topic of `myNotificationSettings`) by mail or Slack, as the real one reads, marked as a test and whatever its switch says. NOT_FOUND when they are not on that team, INVALID_INPUT for a topic that is not theirs, CONFLICT for Slack while the conference has no workspace.
   */
  sendNotificationTest: (p: {
    conferenceId: ID,
    topic: NotificationTopicEnum,
    /**
     * For a committee's inbox or papers: the function.
     */
    teamFunctionId?: ID | null | undefined,
    channel: NotificationChannelEnum
  }) => NotificationTestResult,
  /**
   * Adds a Slack workspace by its bot's token (`xoxb-…`, with the scopes `chat:write`, `users:read` and `users:read.email`), once Slack vouched for it. System admins only. INVALID_INPUT for a token Slack refuses, CONFLICT for a workspace already added.
   */
  createSlackWorkspace: (p: {
    name: String,
    botToken: String
  }) => ID,
  /**
   * Renames a Slack workspace or replaces its bot token; what is left out stays. System admins only. INVALID_INPUT for a token of another workspace.
   */
  updateSlackWorkspace: (p: {
    id: ID,
    name?: String | null | undefined,
    botToken?: String | null | undefined
  }) => Boolean,
  /**
   * Removes a Slack workspace; the conferences that picked it have none afterwards. System admins only.
   */
  deleteSlackWorkspace: (p: {
    id: ID
  }) => Boolean,
  /**
   * Picks the Slack workspace a conference's team is told in, or none (`null`). Project management only (FORBIDDEN otherwise); NOT_FOUND for an unknown workspace.
   */
  setConferenceSlackWorkspace: (p: {
    conferenceId: ID,
    slackWorkspaceId?: ID | null | undefined
  }) => Boolean,
  /**
   * Saves a webhook of the caller. `CLAUDE_ROUTINE`: the fire URL of a Claude Code routine's API trigger (`https://api.anthropic.com/v1/claude_code/routines/trig_…/fire`) and its token (`sk-ant-oat01-…`). `GENERIC`: any https address outside a private network, called with the token as bearer. INVALID_INPUT for an address or token that does not fit, CONFLICT for a name already taken. FORBIDDEN for an AI assistant.
   */
  createNotificationWebhook: (p: {
    name: String,
    kind: NotificationWebhookKindEnum,
    url: String,
    token: String
  }) => ID,
  /**
   * Changes one of the caller's webhooks; what is left out stays. `enabled: true` switches it back on (and forgets a wait), `false` off. INVALID_INPUT for an address or token that does not fit its kind, CONFLICT for a name already taken, NOT_FOUND for anybody else's.
   */
  updateNotificationWebhook: (p: {
    id: ID,
    name?: String | null | undefined,
    url?: String | null | undefined,
    token?: String | null | undefined,
    enabled?: Boolean | null | undefined
  }) => Boolean,
  /**
   * Removes one of the caller's webhooks; the agenda items using it keep their other channels. NOT_FOUND for anybody else's.
   */
  deleteNotificationWebhook: (p: {
    id: ID
  }) => Boolean,
  /**
   * Calls one of the caller's webhooks with a test naming no papers, and answers how it went; a failing test does not switch it off. A Claude Code routine starts a session for it. NOT_FOUND for anybody else's.
   */
  testNotificationWebhook: (p: {
    id: ID
  }) => WebhookTestResult,
  /**
   * The caller follows an agenda item: its papers reach them right away by mail and in the summary, until they choose otherwise (`updateAgendaItemSubscription`). FORBIDDEN without `reviewPapers` in its conference, NOT_FOUND for an unknown agenda item.
   */
  followAgendaItem: (p: {
    agendaItemId: ID
  }) => Boolean,
  /**
   * The caller no longer follows an agenda item. NOT_FOUND for an unknown agenda item.
   */
  unfollowAgendaItem: (p: {
    agendaItemId: ID
  }) => Boolean,
  /**
   * How a followed agenda item reaches the caller; what is left out stays, `webhookId: null` removes the webhook. Follows it first when they did not yet. FORBIDDEN without `reviewPapers`, NOT_FOUND for an unknown agenda item or a webhook that is not the caller's.
   */
  updateAgendaItemSubscription: (p: {
    agendaItemId: ID,
    email?: Boolean | null | undefined,
    slack?: Boolean | null | undefined,
    digest?: Boolean | null | undefined,
    webhookId?: ID | null | undefined
  }) => Boolean,
  /**
   * Sends the caller what a paper handed in on the agenda item would tell them, by mail or on Slack, marked as a test. FORBIDDEN without `reviewPapers`, CONFLICT for Slack while the conference has no workspace, INVALID_INPUT for the summary.
   */
  sendAgendaItemNotificationTest: (p: {
    agendaItemId: ID,
    channel: NotificationChannelEnum
  }) => NotificationTestResult,
  /**
   * How changes on the papers the caller reviewed reach them; what is left out stays, `webhookId: null` removes the webhook. FORBIDDEN for an AI assistant, NOT_FOUND for a webhook that is not the caller's.
   */
  updateReviewedPaperSetting: (p?: {
    email?: Boolean | null | undefined,
    slack?: Boolean | null | undefined,
    digest?: Boolean | null | undefined,
    webhookId?: ID | null | undefined
  }) => Boolean,
  /**
   * Writes a new paper with its first version, in the caller's name, for a delegation they are a member of, in that delegation's conference. Refused with FORBIDDEN when the delegation's role does not allow the paper type or agenda item, or the conference takes no new papers of that type from the role (`nsa…Papers` / `nation…Papers` on the conference), and with CONFLICT while the conference takes no papers.
   */
  createPaper: (p: {
    delegationId: ID,
    /**
     * The agenda item it is on; left out for an introduction paper.
     */
    agendaItemId?: ID | null | undefined,
    type: PaperTypeEnum,
    content: JSON,
    /**
     * DRAFT to keep working on it, SUBMITTED to hand it in.
     */
    status: PaperStatusEnum
  }) => Paper,
  /**
   * Saves the paper as a new version rather than editing the previous one. Its author and the paper team edit it; CONFLICT while the conference takes no papers.
   */
  updatePaper: (p: {
    paperId: ID,
    content: JSON,
    /**
     * The author's DRAFT or SUBMITTED (a resubmission answering a review becomes REVISED; one after a NOT_REVIEWED verdict, the newest review even with drafts saved since, stays SUBMITTED); left out keeps the paper's. Only the author sets it (FORBIDDEN for the paper team, whose verdicts go through reviews).
     */
    status?: PaperStatusEnum | null | undefined
  }) => Paper,
  /**
   * Deletes a paper with all its versions and reviews: its author while it is a draft, the paper team (`reviewPapers`) any time.
   */
  deletePaper: (p: {
    id: ID
  }) => Boolean,
  /**
   * Notes that the caller just opened their digital nametag through the QR code at participant care's counter, so the team's search suggests them for a few minutes. Only ever for the caller themselves. Answers false, writing nothing, for whoever has no part in the conference as a participant, impersonates somebody or is an AI assistant.
   */
  recordNametagOpening: (p: {
    conferenceId: ID
  }) => Boolean,
  /**
   * Rates how helpful a review of the caller's own paper was, 1 (not helpful) to 5 (very helpful). Stored anonymously, without the review, the paper or the author; final. Answers the rating's id, for `addReviewFeedbackTags`. NOT_FOUND unless the caller wrote the paper, FORBIDDEN while impersonating or for an AI assistant, CONFLICT when rated before, switched off or the review gave no feedback.
   */
  rateReview: (p: {
    reviewId: ID,
    rating: Int
  }) => ID,
  /**
   * Adds why the review helped or not to a rating just given (`rateReview` answered its id): once, like the rating. CONFLICT when it has tags already.
   */
  addReviewFeedbackTags: (p: {
    reviewId: ID,
    feedbackId: ID,
    tags: ReviewFeedbackTag[]
  }) => Boolean,
  /**
   * Records a reviewer's verdict on a paper's latest version: ACCEPTED, CHANGES_REQUESTED, or NOT_REVIEWED (sent back without feedback, with a reason; the paper is then hidden from other delegations until handed in again). Besides writing the review it gives the paper and version that status, has the author told (the `PAPER_REVIEWED` mail, `PAPER_NOT_REVIEWED` for NOT_REVIEWED, where the conference sends it) and the paper's earlier reviewers (their notices about reviewed papers) and reports the "piece" of the flag collection - the gamified progress display - that the review found, counted exactly as `flagCollection` counts it: a nation has one piece per agenda item of its committees, found once a non-draft paper on it is reviewed; a non-state actor has its introduction paper and the first two other papers to be reviewed. Reviews of the same flag are counted one after the other. NOT_FOUND for anyone but the conference's paper team, CONFLICT for a draft.
   */
  createPaperReview: (p: {
    paperId: ID,
    comments: JSON,
    /**
     * The verdict: ACCEPTED, CHANGES_REQUESTED, or NOT_REVIEWED to send the paper back without feedback (with `noReviewReason`).
     */
    newStatus: PaperStatusEnum,
    /**
     * Why the paper gets no feedback, with `newStatus: NOT_REVIEWED` and only with it. The authors read a standard text for it above the comments.
     */
    noReviewReason?: PaperNoReviewReasonEnum | null | undefined,
    /**
     * For `noReviewReason: DUPLICATE` (and only then): the paper of the same delegation that counts instead.
     */
    duplicateOfPaperId?: ID | null | undefined,
    /**
     * Publishes the review under this name: its author reads it instead of the reviewer's. CUSTOM takes the name from `anonymousName`. Left out, the review carries the reviewer's name.
     */
    anonymousAs?: PaperReviewAnonymousAsEnum | null | undefined,
    /**
     * The name to publish under, with `anonymousAs: CUSTOM` and only with it.
     */
    anonymousName?: String | null | undefined
  }) => CreatePaperReviewResult,
  /**
   * Writes the caller's review draft of a paper, replacing the one there is: a review prepared for the reviewer, who reads it in the review editor, changes it and sends it there. A draft is the reviewer's alone. It does not reach the paper's authors, sends no mail, changes no status and counts as no review; it can only be sent in the app. `content` is Markdown: paragraphs, **bold**, *italic*, lists, `##` headings and `> quotes`. A quote is taken literally, one paragraph each, and should be the paper's exact words so that "Find in paper" finds it; the answer lists those it would not find. For whoever may review the paper (NOT_FOUND otherwise), CONFLICT for a paper that is still a draft.
   */
  upsertPaperReviewDraft: (p: {
    paperId: ID,
    /**
     * The review as Markdown.
     */
    content: String,
    /**
     * The verdict to propose: ACCEPTED, CHANGES_REQUESTED, or NOT_REVIEWED to send the paper back without feedback (with `noReviewReason`; only for a paper that cannot be reviewed as it is, never for a weak one).
     */
    statusAfter: PaperStatusEnum,
    /**
     * With `statusAfter: NOT_REVIEWED` only: why the paper should get no feedback. DUPLICATE (handed in twice; name the copy that counts in `duplicateOfPaperId`), WRONG_AGENDA_ITEM, WRONG_PAPER_TYPE, NOT_REVIEWABLE (empty, unfinished, a placeholder), DIPLOMATIC_CODE (breaks the diplomatic code of conduct); OTHER only when none fits. The comment says what exactly was wrong.
     */
    noReviewReason?: PaperNoReviewReasonEnum | null | undefined,
    /**
     * With `noReviewReason: DUPLICATE` only: the paper of the same delegation that counts instead.
     */
    duplicateOfPaperId?: ID | null | undefined,
    /**
     * For an assistant only: once the reviewer edited the draft in the app, replacing or deleting it answers CONFLICT unless this is true. The server does not ask the reviewer, so set it only after they agreed. After a replacement the draft is the assistant's again, and later changes need no flag until the reviewer edits it in the app.
     */
    overwriteAppEdits?: Boolean | null | undefined,
    /**
     * When another reviewer is already working on a review of the paper (a draft of its current version) and the caller has no draft of it yet, the call answers CONFLICT and writes nothing, so that two people do not review the same paper. Tell the user and set this to true only once they want a draft all the same.
     */
    alongsideOtherDrafts?: Boolean | null | undefined
  }) => SavedPaperReviewDraft,
  /**
   * Saves the caller's review draft of a paper as the review editor holds it, creating it on the first change; a draft written by an assistant keeps the version it was written for. CONFLICT when the draft changed since the editor saw it (`expectedUpdatedAt`) or the paper is still a draft. For whoever may review the paper (NOT_FOUND otherwise).
   */
  savePaperReviewDraft: (p: {
    paperId: ID,
    comments: JSON,
    statusAfter: PaperStatusEnum,
    /**
     * With `statusAfter: NOT_REVIEWED` only: why the paper should get no feedback. DUPLICATE (handed in twice; name the copy that counts in `duplicateOfPaperId`), WRONG_AGENDA_ITEM, WRONG_PAPER_TYPE, NOT_REVIEWABLE (empty, unfinished, a placeholder), DIPLOMATIC_CODE (breaks the diplomatic code of conduct); OTHER only when none fits. The comment says what exactly was wrong.
     */
    noReviewReason?: PaperNoReviewReasonEnum | null | undefined,
    /**
     * With `noReviewReason: DUPLICATE` only: the paper of the same delegation that counts instead.
     */
    duplicateOfPaperId?: ID | null | undefined,
    /**
     * The `updatedAt` of the draft as the editor last loaded or saved it; null when it saw none.
     */
    expectedUpdatedAt?: DateTime | null | undefined,
    /**
     * The paper version the editor's text was written for; the draft is stored for it. The latest when null.
     */
    paperVersion?: Int | null | undefined
  }) => PaperReviewDraftSave,
  /**
   * Deletes the caller's review draft of a paper; false when there was none. An assistant deleting a draft the reviewer edited in the app needs `overwriteAppEdits` (CONFLICT otherwise). For whoever may review the paper (NOT_FOUND otherwise).
   */
  deletePaperReviewDraft: (p: {
    paperId: ID,
    /**
     * For an assistant only: once the reviewer edited the draft in the app, replacing or deleting it answers CONFLICT unless this is true. The server does not ask the reviewer, so set it only after they agreed. After a replacement the draft is the assistant's again, and later changes need no flag until the reviewer edits it in the app.
     */
    overwriteAppEdits?: Boolean | null | undefined
  }) => Boolean,
  /**
   * Creates a payment reference paid by `userId` for the participants it covers, at the conference's fee per participant, or answers the one the payer already has for exactly these participants and this amount while its money has not arrived. Participant care makes one for anybody; everybody else only in their own name (FORBIDDEN otherwise) and for people they know in the conference: themselves, their delegation, the participants they supervise and the supervisors they share a student with. INVALID_INPUT when somebody named takes no part in the conference or the conference has no fee, CONFLICT when one of them has paid already.
   */
  createPaymentTransaction: (p: {
    conferenceId: ID,
    /**
     * The payer: the user transferring the money.
     */
    userId: ID,
    /**
     * The users this payment covers, at least one; the amount is the fee times their number.
     */
    paymentFor: ID[]
  }) => PaymentTransaction,
  /**
   * Sets a payment's status and carries it over to everybody the payment covers. Participant care only; NOT_FOUND for a payment the caller may not update.
   */
  updatePaymentTransaction: (p: {
    id: ID,
    /**
     * The status everybody the payment covers gets.
     */
    assignedStatus: AdministrativeStatusEnum,
    /**
     * When the money arrived, stored with `DONE` only; left out keeps what is stored.
     */
    recievedAt?: DateTime | null | undefined
  }) => PaymentTransaction,
  /**
   * Marks only some of the people a payment covers paid, as when a transfer brought less than the payment's amount: `paidFor` become DONE, everybody else the payment covers PENDING, to pay with a new reference. Naming everybody is `updatePaymentTransaction` with DONE. Participant care only; NOT_FOUND for a payment the caller may not update, INVALID_INPUT for an empty selection or somebody the payment does not cover.
   */
  receivePaymentFor: (p: {
    id: ID,
    /**
     * The participant rows (`conferenceParticipant` ids) whose fee arrived.
     */
    paidFor: ID[],
    /**
     * When the money arrived, stored only when `paidFor` is everybody; left out keeps what is stored.
     */
    recievedAt?: DateTime | null | undefined
  }) => PaymentTransaction,
  /**
   * The payer says they transferred the money (`reported: true`, kept as `transferReportedAt`) or takes that back (`false`). Only their word: nobody's payment status changes. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND for a payment the caller did not make, CONFLICT once its money arrived or it was discarded.
   */
  reportPaymentTransfer: (p: {
    id: ID,
    reported: Boolean
  }) => PaymentTransaction,
  /**
   * The payer gives a reference up to start over with another selection (`discardedAt`). It is kept, so participant care can still match a transfer made with it, but `createPaymentTransaction` no longer answers it. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND for a payment the caller did not make, CONFLICT once its money arrived or it was discarded already.
   */
  discardPaymentTransaction: (p: {
    id: ID
  }) => PaymentTransaction,
  /**
   * Starts an export of everything stored about the person, its readable report in `locale`, and answers its id; it is built in the background (`personalDataExports`). FORBIDDEN unless the caller is a system admin acting as themselves, NOT_FOUND for an unknown account, CONFLICT while one of theirs is being built.
   */
  requestPersonalDataExport: (p: {
    userId: ID,
    locale: String
  }) => ID,
  /**
   * A short-lived download URL of a ready export, recording that it was handed out. FORBIDDEN unless the caller is a system admin acting as themselves, CONFLICT once it expired.
   */
  personalDataExportDownloadUrl: (p: {
    id: ID
  }) => String,
  /**
   * Adds a place (a venue) the conference's schedule entries can name. A name another place of the conference has is refused with CONFLICT.
   */
  createPlace: (p: {
    conferenceId: ID,
    name: String,
    address?: String | null | undefined,
    /**
     * Degrees, -90 to 90.
     */
    latitude?: Float | null | undefined,
    /**
     * Degrees, -180 to 180.
     */
    longitude?: Float | null | undefined,
    directions?: String | null | undefined,
    info?: String | null | undefined,
    /**
     * An http(s) address.
     */
    websiteUrl?: String | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for the site plan of a place of this conference.
     */
    sitePlanFileId?: ID | null | undefined
  }) => Place,
  /**
   * Changes the given fields of a place; left out keeps a field, `null` clears all but the name. A name another place of the conference has is refused with CONFLICT.
   */
  updatePlace: (p: {
    id: ID,
    name?: String | null | undefined,
    address?: String | null | undefined,
    /**
     * Degrees, -90 to 90.
     */
    latitude?: Float | null | undefined,
    /**
     * Degrees, -180 to 180.
     */
    longitude?: Float | null | undefined,
    directions?: String | null | undefined,
    info?: String | null | undefined,
    /**
     * An http(s) address.
     */
    websiteUrl?: String | null | undefined,
    /**
     * A file uploaded through `requestFileUpload` for the site plan of a place of this conference.
     */
    sitePlanFileId?: ID | null | undefined
  }) => Place,
  /**
   * Deletes a place; schedule entries at it stay, without a place.
   */
  deletePlace: (p: {
    id: ID
  }) => Boolean,
  /**
   * Compares everyone taking part in the conference with the accounts of earlier conferences and those with a care note, and stores the pairs found: new ones open, known ones with a fresh score but their decision kept. Answers how many pairs the scan found.
   */
  scanPossibleDuplicates: (p: {
    conferenceId: ID
  }) => Int,
  /**
   * Settles a pair: `CONFIRMED` (one person), `DISMISSED` (two people), or back to `OPEN`, which forgets who decided. A dismissed pair no longer lets the care team read the other account's notes. NOT_FOUND for a pair the caller may not decide.
   */
  decidePossibleDuplicate: (p: {
    id: ID,
    status: PossibleDuplicateStatusEnum
  }) => PossibleDuplicate,
  /**
   * Keeps an uploaded file (`postalScan`/`scan`) as the scan of one page of a person's application documents (participant care) and takes in what was read off it, unattended (`recordPaperReadings` without `confirm`). `code` is the code printed on the page, which says which page it is: the same paper scanned again is kept only if it says more. It has to be one of this person's documents in this conference (INVALID_INPUT otherwise); without one the page is named by its file (`contentKey`, the file's SHA-256 and the page's number). `readings` is null when the fields were not readable; `source` is UPLOAD, FOLDER or CAMERA. Asked without `fileId` first, so nothing is uploaded in vain: null then means that the file is needed, and nothing was changed. Somebody without a part in the conference answers NOT_FOUND.
   */
  importPostalScan: (p: {
    conferenceId: ID,
    userId: ID,
    fileId?: ID | null | undefined,
    source: PostalScanSourceEnum,
    code?: String | null | undefined,
    contentKey: String,
    readings?: PaperReadingInput[] | null | undefined
  }) => PostalScanOutcome | null,
  /**
   * Deletes a scan of somebody’s application documents (participant care).
   */
  deletePostalScan: (p: {
    id: ID
  }) => Boolean,
  /**
   * Adds an adopted resolution, a PDF participants download after the conference, optionally tagged with one of its committees (INVALID_INPUT for another conference's). The PDF has to be uploaded by the caller through `requestFileUpload` (`resolution`/`content`) and have arrived in full (CONFLICT otherwise).
   */
  createResolution: (p: {
    conferenceId: ID,
    committeeId?: ID | null | undefined,
    /**
     * Left out or blank: the name the file was uploaded with.
     */
    title?: String | null | undefined,
    /**
     * The PDF, uploaded through `requestFileUpload`.
     */
    fileId: ID
  }) => Resolution,
  /**
   * Changes a resolution's title or committee tag (INVALID_INPUT for a committee of another conference).
   */
  updateResolution: (p: {
    id: ID,
    /**
     * Left out or blank keeps the old title.
     */
    title?: String | null | undefined,
    /**
     * Left out keeps the committee tag, `null` removes it.
     */
    committeeId?: ID | null | undefined
  }) => Resolution,
  /**
   * Deletes a resolution; its PDF is removed by the file cleanup once nothing holds it.
   */
  deleteResolution: (p: {
    id: ID
  }) => Boolean,
  /**
   * Saves a text block the caller reuses in paper reviews, given as `content` or `markdown`: for whoever reviews papers in some conference (`reviewPapers`), FORBIDDEN for anybody else. A name the caller already uses is refused with CONFLICT. `aiReadable` lets AI assistants read it (off by default).
   */
  createReviewerSnippet: (p: {
    name: String,
    content?: JSON | null | undefined,
    /**
     * The text as Markdown (paragraphs, **bold**, *italic*, lists, `> quotes`; two spaces before a newline keep a line break, as in a closing). Instead of `content`.
     */
    markdown?: String | null | undefined,
    /**
     * Whether AI assistants may read the snippet; off for a new one when left out.
     */
    aiReadable?: Boolean | null | undefined
  }) => ReviewerSnippet,
  /**
   * Changes the given fields of one of the caller's snippets; the others stay as they are, and `null` leaves one alone too. The text comes as `content` or `markdown`, not both. A name the caller already uses is refused with CONFLICT, another's snippet with NOT_FOUND.
   */
  updateReviewerSnippet: (p: {
    id: ID,
    name?: String | null | undefined,
    content?: JSON | null | undefined,
    /**
     * The text as Markdown (paragraphs, **bold**, *italic*, lists, `> quotes`; two spaces before a newline keep a line break, as in a closing). Instead of `content`.
     */
    markdown?: String | null | undefined,
    /**
     * Whether AI assistants may read the snippet; off for a new one when left out.
     */
    aiReadable?: Boolean | null | undefined
  }) => ReviewerSnippet,
  /**
   * Deletes one of the caller's snippets; another's answers NOT_FOUND.
   */
  deleteReviewerSnippet: (p: {
    id: ID
  }) => Boolean,
  /**
   * Records a result the caller picked in the search. Picking the same result again moves it to the top instead of listing it twice, and only the newest entries are kept. Every team member records their own searches; FORBIDDEN for anyone else.
   */
  recordSearch: (p: {
    conferenceId: ID,
    /**
     * The browser tab the search was made in. The caller's other devices offer the newest pick as a handoff, but not to the tab that made it.
     */
    originId: String,
    /**
     * The id of the picked result.
     */
    resultId: String,
    /**
     * What the search shows for it; cut to 200 characters.
     */
    label: String
  }) => Boolean,
  /**
   * Adds a role at the end of the delegation's wishes: the head delegate until the delegation has applied, or participant care. A role the delegation already wishes for answers CONFLICT, one with fewer seats than the delegation has members INVALID_INPUT.
   */
  createRoleApplication: (p: {
    delegationId: ID,
    /**
     * A nation or non-state actor of the delegation's conference.
     */
    roleId: ID
  }) => RoleApplication,
  /**
   * Removes a wish from the delegation's ranking and closes the gap it leaves.
   */
  deleteRoleApplication: (p: {
    id: ID
  }) => Boolean,
  /**
   * Swaps the ranks of two wishes of the same delegation, answering with both.
   */
  swapRoleApplicationRanks: (p: {
    firstRoleApplicationId: ID,
    secondRoleApplicationId: ID
  }) => RoleApplication[],
  /**
   * Changes the given fields of a school (participant care of a conference where someone names it as their own); the others stay as they are, `null` clears all but the name.
   */
  updateSchool: (p: {
    id: ID,
    name?: String | null | undefined,
    street?: String | null | undefined,
    apartment?: String | null | undefined,
    zip?: String | null | undefined,
    city?: String | null | undefined,
    region?: String | null | undefined,
    /**
     * ISO 3166-1 alpha-3
     */
    country?: String | null | undefined,
    /**
     * An Auslandsschule, whose guaranteed seats are limited by `conference.maxGuaranteedSeatsPerForeignSchool`.
     */
    isForeignSchool?: Boolean | null | undefined,
    /**
     * An http(s) address.
     */
    website?: String | null | undefined,
    contactName?: PersonName | null | undefined,
    contactEmail?: EmailAddress | null | undefined,
    contactPhone?: PhoneNumber | null | undefined,
    notes?: String | null | undefined
  }) => School,
  /**
   * Folds duplicates into one school: everything naming one of `sourceIds` names `targetId` afterwards, across every conference, and the sources are deleted. NOT_FOUND unless the caller may update every one of them.
   */
  mergeSchools: (p: {
    targetId: ID,
    sourceIds: ID[],
    /**
     * A new name for the merged school; left out keeps the target's.
     */
    name?: String | null | undefined
  }) => School,
  /**
   * Deletes a school, for a name typed wrongly: everybody naming it is left without a school. Participant care deletes the schools of its people that nobody outside its conferences names; NOT_FOUND otherwise.
   */
  deleteSchool: (p: {
    id: ID
  }) => Boolean,
  /**
   * Looks for groups of similar school names among the people of the conference's applications (participant care) and brings the suggestions in line with them: a group found again keeps its decision, groups no longer found are removed.
   */
  analyzeSchoolSuggestions: (p: {
    conferenceId: ID
  }) => Boolean,
  /**
   * Marks a suggested group of similar school names as no duplicates (participant care), so it is not suggested again.
   */
  dismissSchoolSuggestion: (p: {
    id: ID
  }) => Boolean,
  /**
   * Switches AI assistants' access to a conference (the MCP server at `/mcp`) on or off. While it is off, no assistant sees anything of the conference, whoever connects. Project management only; FORBIDDEN for anyone else.
   */
  setConferenceMcpEnabled: (p: {
    conferenceId: ID,
    enabled: Boolean
  }) => Boolean,
  /**
   * The caller agrees to the message service's terms, which a participant has to before they write. It names what it was shown (`messagingTerms`: `version`, `revision`, `contentHash`) and every confirmation's `key`; INVALID_INPUT when that is not the terms as they stand, so nobody accepts a text they have not seen. FORBIDDEN for an AI assistant.
   */
  acceptMessagingTerms: (p: {
    version: Int,
    revision: Int,
    contentHash: String,
    confirmationIds: String[]
  }) => Boolean,
  /**
   * Makes a scanner login of the caller, with a password answered this once. What a scanner delivers with it counts as theirs, and they are told when it cannot be matched. FORBIDDEN unless they manage the participants of some conference; CONFLICT once they have too many.
   */
  createScannerAccess: (p: {
    name: String
  }) => NewScannerAccess,
  /**
   * Lets one of the caller's scanner logins work for another half year.
   */
  renewScannerAccess: (p: {
    id: ID
  }) => Boolean,
  /**
   * Removes one of the caller's scanner logins: the scanner delivers nothing more.
   */
  deleteScannerAccess: (p: {
    id: ID
  }) => Boolean,
  /**
   * Removes a page from the caller's queue of pages that came to nobody. NOT_FOUND unless it is in it.
   */
  dismissUnassignedScan: (p: {
    id: ID
  }) => Boolean,
  /**
   * Empties the caller's queue of pages that came to nobody; answers how many went.
   */
  dismissAllUnassignedScans: Int,
  /**
   * A fresh code for the caller's digital nametag in the conference, good for ten minutes, to show as a QR code for the team to scan. A mutation so no client cache can hand back an old, expired one; it writes nothing, so it publishes nothing. Only ever the caller's own id is signed.
   */
  issueNametagCode: (p: {
    conferenceId: ID
  }) => SignedCode,
  /**
   * The codes printed on the pages of a person's application documents in the conference, one per page in the order given, for the holder themselves, their supervisors and participant care (FORBIDDEN for anybody else). Each carries where its page's alignment marks and fields are. `layouts` stand in for the stored ones in a test print of a layout being edited, for those who may edit it (FORBIDDEN otherwise). It writes nothing, so it publishes nothing.
   */
  issueDocumentCodes: (p: {
    conferenceId: ID,
    /**
     * The holder's user id.
     */
    userId: ID,
    pages: PrintedPageInput[],
    /**
     * A test print: the layouts being edited.
     */
    layouts?: JSON | null | undefined
  }) => SignedCode[],
  /**
   * The printable cards of the conference's NSA delegates, all of them or those of the given participant rows (participant care). A mutation so no cache hands back old codes; signing writes nothing, so a card comes out the same until its number is raised.
   */
  issueNsaCards: (p: {
    conferenceId: ID,
    conferenceParticipantIds?: ID[] | null | undefined
  }) => NsaCard[],
  /**
   * A new card for a lost one: raises the person's card number, so the earlier cards stop scanning, and answers the new card (participant care).
   */
  reprintNsaCard: (p: {
    conferenceParticipantId: ID
  }) => NsaCard,
  /**
   * Registers the caller as a single participant applying for a custom role, with their own school. An existing registration in the conference that is not sent in yet is updated instead. CONFLICT outside the registration window (for a new one), when already sent in, or when the caller takes part in the conference otherwise.
   */
  createSingleParticipant: (p: {
    conferenceId: ID,
    /**
     * A custom role of the conference to apply for.
     */
    roleId: ID,
    /**
     * An existing school as the applicant's own; leave out to name one by `schoolName`.
     */
    schoolId?: ID | null | undefined,
    /**
     * The name of a school to find (ignoring case and spacing) or create. Neither school argument means no school.
     */
    schoolName?: String | null | undefined,
    motivation?: String | null | undefined,
    experience?: String | null | undefined
  }) => SingleParticipant,
  /**
   * Changes a single participant's application in one go: the texts, the roles applied for and whether it is sent in; arguments left out stay as they are. Sending it in is refused with CONFLICT unless it has enough roles and both texts after this update, within the registration window, and the plausibility checks find nothing about the person (`applicationBlockers`) - which participant care may override.
   */
  updateSingleParticipant: (p: {
    id: ID,
    /**
     * `null` clears it.
     */
    experience?: String | null | undefined,
    /**
     * `null` clears it.
     */
    motivation?: String | null | undefined,
    /**
     * Custom roles of the conference to add to the roles applied for.
     */
    applyForRolesIdList?: ID[] | null | undefined,
    /**
     * Roles to take off the roles applied for.
     */
    unApplyForRolesIdList?: ID[] | null | undefined,
    /**
     * Sends the application (true) or takes it back (false).
     */
    applied?: Boolean | null | undefined
  }) => SingleParticipant,
  /**
   * Withdraws a single participant's registration: the participant until it is sent in, participant care at any time.
   */
  deleteSingleParticipant: (p: {
    id: ID
  }) => Boolean,
  /**
   * Participant care placing a user straight into a custom role as a single participant, bypassing the application. A registration of the user without a role (a rejected application, e.g. of someone seated from the waiting list) is cleared first; a user whose registration holds a role, a supervisor or a team member is refused with CONFLICT.
   */
  createAppliedSingleParticipant: (p: {
    userId: ID,
    conferenceId: ID,
    /**
     * A custom role of the conference.
     */
    roleId: ID
  }) => SingleParticipant,
  /**
   * Records an upload of one file for the field `field` of a `kind` row of the conference (`conference`/`logo`, `place`/`sitePlan`, `resolution`/`content`, …) and answers with the file: its `id` goes into the mutation saving the row (`logoFileId`, …), its `uploadUrl` is where the bytes go. Only who may set that field may upload (FORBIDDEN otherwise), and only an allowed type and size (INVALID_INPUT otherwise, as for a field that takes no file).
   */
  requestFileUpload: (p: {
    conferenceId: ID,
    kind: String,
    field: String,
    /**
     * The name downloads get; blank for none.
     */
    fileName: String,
    mimeType: String,
    /**
     * In bytes; the upload has to match.
     */
    size: Int
  }) => StoredFile,
  /**
   * Picks the option as the answer to its question, replacing an earlier answer. Participants answer for themselves only (FORBIDDEN otherwise) and are refused a full option and an answer past the deadline (CONFLICT); participant care answers for anybody in its conference, past both. NOT_FOUND for an option the caller cannot read, e.g. of a hidden question.
   */
  upsertSurveyAnswer: (p: {
    optionId: ID,
    /**
     * Whose answer it is; left out, the caller’s own.
     */
    userId?: ID | null | undefined
  }) => SurveyAnswer,
  /**
   * Takes back the answer to the question, leaving it unanswered: participants their own until the deadline, participant care anybody’s. NOT_FOUND when there is none the caller may take back.
   */
  deleteSurveyAnswer: (p: {
    questionId: ID,
    /**
     * Whose answer it is; left out, the caller’s own.
     */
    userId?: ID | null | undefined
  }) => Boolean,
  /**
   * Answers the question for everybody holding a seat who has not answered it yet, with an option that still has room, so the options fill up evenly. Returns how many answers it gave; whoever found no room is left out. Participant care only (NOT_FOUND otherwise).
   */
  distributeUnansweredSurvey: (p: {
    questionId: ID
  }) => Int,
  /**
   * Adds an option to a survey question, with how many may pick it. A title the question already has is refused with CONFLICT.
   */
  createSurveyOption: (p: {
    questionId: ID,
    title: String,
    description: String,
    /**
     * How many may pick it; 0 for no limit.
     */
    upperLimit: Int
  }) => SurveyOption,
  /**
   * Changes the given fields of a survey option; the others stay as they are, and `null` leaves one alone too. A lower limit keeps the answers already given. A title the question already has is refused with CONFLICT.
   */
  updateSurveyOption: (p: {
    id: ID,
    title?: String | null | undefined,
    description?: String | null | undefined,
    /**
     * How many may pick it; 0 for no limit.
     */
    upperLimit?: Int | null | undefined
  }) => SurveyOption,
  /**
   * Deletes a survey option. Refused with CONFLICT while somebody has picked it or a schedule entry is limited to it; scanner sessions expecting it simply stop expecting it.
   */
  deleteSurveyOption: (p: {
    id: ID
  }) => Boolean,
  /**
   * Adds a survey question to the conference, by default as a draft participants do not see yet. A title the conference already has is refused with CONFLICT.
   */
  createSurveyQuestion: (p: {
    conferenceId: ID,
    title: String,
    description: String,
    /**
     * Until when participants answer and change their answer.
     */
    deadline: DateTime,
    /**
     * Hidden from participants until published; default.
     */
    draft?: Boolean | null | undefined,
    /**
     * Kept from participants even once published.
     */
    hidden?: Boolean | null | undefined,
    /**
     * Shows a participant's choice on their dashboard.
     */
    showSelectionOnDashboard?: Boolean | null | undefined
  }) => SurveyQuestion,
  /**
   * Changes the given fields of a survey question; the others stay as they are, and `null` leaves one alone too. A title the conference already has is refused with CONFLICT.
   */
  updateSurveyQuestion: (p: {
    id: ID,
    title?: String | null | undefined,
    description?: String | null | undefined,
    deadline?: DateTime | null | undefined,
    draft?: Boolean | null | undefined,
    hidden?: Boolean | null | undefined,
    showSelectionOnDashboard?: Boolean | null | undefined
  }) => SurveyQuestion,
  /**
   * Deletes a survey question. Refused with CONFLICT while it still has options: delete those first.
   */
  deleteSurveyQuestion: (p: {
    id: ID
  }) => Boolean,
  /**
   * Saves a view of a team table (`#lib/dataGrid`): personal (only the caller's), or shared with everyone who opens the table. A view is the conference's, or with `global` offered in every conference. Needs the table's permission in the conference; shared views `manageTableViews` there, global shared ones a system admin (FORBIDDEN otherwise). A shared view with `isDefault` becomes the table's default in place of the old one.
   */
  createTableView: (p: {
    tableKey: String,
    /**
     * The conference the table is opened in, even for a global view.
     */
    conferenceId: ID,
    name: String,
    state: JSON,
    shared: Boolean,
    /**
     * Offered in every conference; false when left out.
     */
    global?: Boolean | null | undefined,
    /**
     * Shared views only.
     */
    isDefault?: Boolean | null | undefined
  }) => TableView,
  /**
   * Changes the name and/or the state of a view; a field left out stays. Personal views are their owner's to change, shared ones `manageTableViews`'s of their conference, global shared ones system admins' (NOT_FOUND otherwise).
   */
  updateTableView: (p: {
    id: ID,
    name?: String | null | undefined,
    state?: JSON | null | undefined
  }) => TableView,
  /**
   * Deletes a view, for everyone who sees it; whoever opened the table with it as their own default opens it with the shared default again. Who may is as for `updateTableView`.
   */
  deleteTableView: (p: {
    id: ID
  }) => Boolean,
  /**
   * Makes a shared view the default its table opens with in its conference (or, for a global view, in every conference without one of its own), or takes that from it. Who may is as for `updateTableView`; a personal view is refused with INVALID_INPUT (pick it with `setMyTableViewDefault`).
   */
  setTableViewDefault: (p: {
    id: ID,
    isDefault: Boolean
  }) => TableView,
  /**
   * Picks the view the caller opens a table with in a conference - one of their own or a shared one, of that table and conference or global - or, with `viewId` null, none (the conference's shared default applies again). Needs the table's permission in the conference.
   */
  setMyTableViewDefault: (p: {
    tableKey: String,
    conferenceId: ID,
    viewId?: ID | null | undefined
  }) => Boolean,
  /**
   * Saves a copy of a view the caller reads under a new name: a shared view as a personal one anyone may make, or a personal view as a shared one (publishing it). Creating the copy needs what `createTableView` needs for its scope; the original stays.
   */
  copyTableView: (p: {
    id: ID,
    /**
     * The conference the table is opened in.
     */
    conferenceId: ID,
    name: String,
    shared: Boolean,
    /**
     * Offered in every conference; false when left out.
     */
    global?: Boolean | null | undefined,
    /**
     * A shared copy becomes the default; shared copies only.
     */
    isDefault?: Boolean | null | undefined
  }) => TableView,
  /**
   * Gives a team member a function: `CHAIR` or `CONSULTANT` in a committee of their conference, `ROLE_SUPPORT` for one of its custom roles (`roleId`), or `TRUSTED_PERSON` for the whole conference (without either). Whoever holds a function answers its inbox in the chats: a committee's chairs or consultants theirs, whoever looks after a custom role its own, the trusted persons their shared one and each their own; chairs, consultants and whoever looks after a role are in the group of their committee or role. A new function sends its holder the kickoff mail (and Slack message) about their notifications. Project management and team coordinators only (FORBIDDEN otherwise); INVALID_INPUT for a committee or role of another conference, a role that is not a custom one, a committee function without a committee, a role function without a role and a trusted person with either.
   */
  giveTeamFunction: (p: {
    teamMemberId: ID,
    committeeId?: ID | null | undefined,
    /**
     * The custom role of a `ROLE_SUPPORT`.
     */
    roleId?: ID | null | undefined,
    kind: TeamFunctionKindEnum
  }) => TeamFunction,
  /**
   * Takes a function away from a team member. Project management and team coordinators only (NOT_FOUND otherwise).
   */
  removeTeamFunction: (p: {
    id: ID
  }) => Boolean,
  /**
   * Gives a team member another role. Project management changes anybody on its team; team coordinators anybody but project management, and never to project management. NOT_FOUND for a member the caller may not change, FORBIDDEN for a role they may not hand out, CONFLICT for demoting the last project management (only a system admin may).
   */
  updateTeamMemberRole: (p: {
    id: ID,
    role: TeamRoleEnum
  }) => TeamMember,
  /**
   * Sends team members the kickoff: by mail, and on Slack where the conference's workspace knows them, what DELEGATOR notifies them about, how it reaches them right now (their own settings), when, whether Slack finds them and where they change it. Sent on its own when somebody gets a function; this sends it again by hand. Project management and team coordinators only (FORBIDDEN otherwise); NOT_FOUND for a member not on the conference's team; INVALID_INPUT for none or more than 200.
   */
  sendTeamKickoff: (p: {
    conferenceId: ID,
    teamMemberIds: ID[]
  }) => TeamKickoffCounts,
  /**
   * Removes someone from the conference's team: project management anybody, team coordinators anybody but project management. NOT_FOUND otherwise; CONFLICT for the last project management (only a system admin may remove them).
   */
  deleteTeamMember: (p: {
    id: ID
  }) => Boolean,
  /**
   * Invites several people at once: an address with an account joins the team right away, any other gets a mailed link. Each address is handled independently: one failure (no valid address, already on the team or invited, taking part in the conference, a role the caller may not hand out) is reported in `errors` and the rest still go through, which is why this returns a result object rather than throwing. Project management invites to any role, team coordinators to any but project management.
   */
  createTeamMemberInvitations: (p: {
    conferenceId: ID,
    invitations: CreateInvitationInput[]
  }) => CreateInvitationsResult,
  /**
   * Makes an invitation unusable. CONFLICT when it was revoked or used already, NOT_FOUND for one the caller may not manage.
   */
  revokeTeamMemberInvitation: (p: {
    invitationId: ID
  }) => Boolean,
  /**
   * Issues a fresh link for an invitation, with a new expiry; this also undoes a revocation. CONFLICT when it was used already, or the address has been invited again since it was revoked.
   */
  regenerateTeamMemberInvitation: (p: {
    invitationId: ID,
    /**
     * Mails the new link to the invitee.
     */
    sendEmail?: Boolean | null | undefined
  }) => RegeneratedInvitation,
  /**
   * Removes every trace of a user's participation in one conference - delegation membership, single participant entry, supervisor entry and participant status - while leaving the user account itself alone. Each delete carries its own ability filter, so a caller who may remove one kind of participation but not another removes only what they are allowed to. NOT_FOUND when the user takes no part in the conference.
   */
  unregisterParticipant: (p: {
    userId: ID,
    conferenceId: ID
  }) => User,
  /**
   * Changes the given fields of a profile; the others stay as they are. `null` clears the apartment or the pronouns, and leaves every field a profile always has as it is. The fields are judged by the rules the profile forms use (INVALID_INPUT). Everybody changes their own profile, a system admin anybody's; NOT_FOUND otherwise. Once registered for a conference, a person no longer gives themselves another name or birthday (FORBIDDEN): the team does (`updateUsersIdentityInfo`).
   */
  updateUser: (p: {
    id: ID,
    givenName?: PersonName | null | undefined,
    familyName?: PersonName | null | undefined,
    birthday?: Date | null | undefined,
    phone?: PhoneNumber | null | undefined,
    address?: AddressInput | null | undefined,
    apartment?: String | null | undefined,
    gender?: GenderEnum | null | undefined,
    pronouns?: String | null | undefined,
    foodPreference?: FoodPreferenceEnum | null | undefined,
    emergencyContacts?: String | null | undefined,
    wantsToReceiveGeneralInformation?: Boolean | null | undefined,
    wantsJoinTeamInformation?: Boolean | null | undefined
  }) => User,
  /**
   * Newsletter opt-ins, addressed by email rather than id. Opting out works without a session, because this backs the unsubscribe link in outgoing mail; opting in is consent, so only the account itself may give it. Answers `true` whether or not the address exists, so the unsubscribe page cannot be used to find out who has an account.
   */
  updateUsersNewsletterPreferences: (p: {
    email: EmailAddress,
    wantsToReceiveGeneralInformation?: Boolean | null | undefined,
    wantsJoinTeamInformation?: Boolean | null | undefined
  }) => Boolean,
  /**
   * Replaces the care team's notes about a participant, kept separate so they are never part of a self-service update. For participant care of a conference the person takes part in or waits for; NOT_FOUND otherwise.
   */
  updateUsersGlobalNotes: (p: {
    id: ID,
    globalNotes: String
  }) => User,
  /**
   * Name and birthday corrections by participant care of a conference the person takes part in or waits for (NOT_FOUND otherwise); each field is optional and left as it is when absent or null.
   */
  updateUsersIdentityInfo: (p: {
    id: ID,
    givenName?: PersonName | null | undefined,
    familyName?: PersonName | null | undefined,
    birthday?: Date | null | undefined
  }) => User,
  /**
   * The caller watched the guide to sending their postal documents to its end, so they may skip it from now on (`User.postalGuideCompletedAt`, which keeps the first time). FORBIDDEN for an AI assistant and while impersonating.
   */
  completePostalGuide: () => User,
  /**
   * The caller watched the guide to transferring the fee to its end, so they may skip it from now on (`User.paymentGuideCompletedAt`, which keeps the first time). FORBIDDEN for an AI assistant and while impersonating.
   */
  completePaymentGuide: () => User,
  /**
   * Acts as `targetUserId` from the next request on, until `stopImpersonation`, the session ends or the impersonation token expires. The provider issues the target's tokens through a token exchange that names the caller as their actor (`act`), and the OIDC library keeps them next to the caller's own session and checks them against it on every request. Whether the caller may still impersonate the target is checked on every request too (`impersonationHandle` in `userPermissions.ts`). `returnTo` is the page the caller starts from (path, query and hash on this site), which `stopImpersonation` answers again. Answers the conference whose overview to open as the target: the one `returnTo` is inside of, when the target takes part in it or waits on its waiting list; null for the target's dashboard. FORBIDDEN when the caller may not or already impersonates somebody, or the deployment is not set up for it; CONFLICT when the provider refuses the exchange.
   */
  startImpersonation: (p: {
    targetUserId: ID,
    returnTo?: String | null | undefined
  }) => ID | null,
  /**
   * Puts the caller back in their own session; outside an impersonation nothing changes. Answers the page the impersonation was started from (`startImpersonation`'s `returnTo`, a path on this site), or null for the dashboard: when none was given, or the impersonation ended otherwise before (expired, revoked, signed out).
   */
  stopImpersonation: String | null,
  /**
   * Puts the caller on the conference's waiting list. CONFLICT unless the conference is in preparation, the caller is not on it yet, and, having applied, the assignment is released and gave them no role.
   */
  createWaitingListEntry: (p: {
    conferenceId: ID,
    /**
     * An existing school as the entrant's own; neither school argument for none.
     */
    schoolId?: ID | null | undefined,
    /**
     * The name of a school to find (ignoring case and spacing) or create.
     */
    schoolName?: String | null | undefined,
    motivation: String,
    experience: String,
    requests?: String | null | undefined
  }) => WaitingListEntry,
  /**
   * Changes the given fields of a waiting list entry; the others stay as they are. The entrant may until they are given a seat, participant care at any time; hiding the entry is participant care's alone.
   */
  updateWaitingListEntry: (p: {
    id: ID,
    /**
     * Both school arguments null removes the school; both left out keeps it.
     */
    schoolId?: ID | null | undefined,
    /**
     * The name of a school to find (ignoring case and spacing) or create.
     */
    schoolName?: String | null | undefined,
    motivation?: String | null | undefined,
    experience?: String | null | undefined,
    requests?: String | null | undefined,
    /**
     * Hides the entry from the waiting list the team works through.
     */
    hidden?: Boolean | null | undefined
  }) => WaitingListEntry,
  /**
   * Takes an entry off the waiting list: the entrant until they are given a seat, participant care at any time.
   */
  deleteWaitingListEntry: (p: {
    id: ID
  }) => Boolean
};

export type MyReviewStats = {
  firstReviews: Int,
  followUpReviews: Int,
  totalReviews: Int
};

/**
 * The caller's scanners.
 */
export type MyScanners = {
  /**
   * Whether they manage the participants of some conference (project management and participant care), so a scanner of theirs could deliver.
   */
  allowed: Boolean,
  accesses: () => ScannerAccess[]
};

/**
 * The pages the caller's scanners delivered that came to nobody.
 */
export type MyUnassignedScans = {
  /**
   * How many wait, also beyond those listed.
   */
  total: Int,
  /**
   * The latest first.
   */
  scans: () => UnassignedScan[]
};

/**
 * One table of the nametag handout: a run of consecutive letters of the nation names. Bins nobody is sent to have no range.
 */
export type NametagBin = {
  index: Int,
  letters: String[],
  fromLetter: String | null,
  toLetter: String | null,
  nationParticipants: Int,
  otherParticipants: Int,
  participants: Int
};

export type NametagBinGroup = {
  nationAlpha3Code: String | null,
  roleName: String | null,
  sortName: String,
  nationAlpha2Code: String | null,
  icon: String | null,
  participants: Int
};

export type NametagOpening = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceParticipantId: ID,
  openedAt: DateTime,
  /**
   * Get the conferenceParticipant related to this nametagOpening
   */
  conferenceParticipant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant
};

export type NametagOpeningOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  openedAt?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: NametagOpeningOrderInputArgument | null | undefined
};

/**
 * A column of nametagOpening the search can look at
 */
export type NametagOpeningSearchFieldEnum = "id" | "conferenceParticipantId";

/**
 * Finds rows similar to `term`, closest first
 */
export type NametagOpeningSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: NametagOpeningSearchFieldEnum[] | null | undefined
};

export type NametagOpeningWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  openedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceParticipant?: ConferenceParticipantWhereInputArgument | null | undefined,
  AND?: NametagOpeningWhereInputArgument[] | null | undefined,
  OR?: NametagOpeningWhereInputArgument[] | null | undefined,
  NOT?: NametagOpeningWhereInputArgument | null | undefined
};

export type Nation = {
  alpha3Code: ID,
  alpha2Code: String,
  createdAt: DateTime,
  updatedAt: DateTime,
  /**
   * Get the conferenceRoles related to this nation
   */
  conferenceRoles: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceRoleSearchInputArgument | null | undefined
  }) => ConferenceRole[]
};

export type NationOrderInputArgument = {
  alpha3Code?: SortingParameter | null | undefined,
  alpha2Code?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: NationOrderInputArgument | null | undefined
};

/**
 * A column of nation the search can look at
 */
export type NationSearchFieldEnum = "alpha3Code" | "alpha2Code";

/**
 * Finds rows similar to `term`, closest first
 */
export type NationSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: NationSearchFieldEnum[] | null | undefined
};

export type NationWhereInputArgument = {
  alpha3Code?: IDWhereInputArgument | null | undefined,
  alpha2Code?: StringWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceRoles?: ConferenceRoleWhereInputArgument | null | undefined,
  AND?: NationWhereInputArgument[] | null | undefined,
  OR?: NationWhereInputArgument[] | null | undefined,
  NOT?: NationWhereInputArgument | null | undefined
};

/**
 * A login just made, with its password, which is shown this once.
 */
export type NewScannerAccess = {
  id: ID,
  name: String,
  username: String,
  password: String
};

export type NotificationChannelEnum = "EMAIL" | "SLACK" | "DIGEST";

/**
 * When the caller is told, in every conference they are on the team of: how long a message or a submitted paper waits first, the least time between two notifications about the same inbox, group or committee's papers, and the summary of what waits (German time). The defaults while they changed nothing.
 */
export type NotificationSchedule = {
  /**
   * The caller's user id.
   */
  id: ID,
  delayMinutes: Int,
  cooldownMinutes: Int,
  /**
   * Days between two summaries; null for none.
   */
  digestIntervalDays: Int | null,
  digestHour: Int,
  digestEmail: Boolean,
  digestSlack: Boolean,
  /**
   * When the last summary was due.
   */
  lastDigestAt: DateTime | null
};

/**
 * One thing a team member can be told about, and whether mail and Slack tell them: their choice, or the default (both on).
 */
export type NotificationSetting = {
  id: ID,
  topic: NotificationTopicEnum,
  /**
   * `COMMITTEE_INBOX`: the caller's function whose inbox this is, to pass to `setNotificationPreference`.
   */
  teamFunctionId: ID | null,
  /**
   * `COMMITTEE_INBOX`: `CHAIR` or `CONSULTANT`.
   */
  functionKind: String | null,
  committeeAbbreviation: String | null,
  committeeName: String | null,
  roleName: String | null,
  /**
   * Whether mail tells right away; null for a committee's papers, which are only in the summary (papers reach the caller right away through the agenda items they follow).
   */
  email: Boolean | null,
  /**
   * Whether Slack tells right away; null as for `email`.
   */
  slack: Boolean | null,
  /**
   * Whether the topic is in the summary; null for `TEAM_MAILS`, which is not in it.
   */
  digest: Boolean | null
};

/**
 * How a test notification went: `SENT`, `NOT_FOUND` when Slack knows nobody by the account's address, `UNAVAILABLE` when the mail service or Slack refused it.
 */
export type NotificationTestResult = "SENT" | "NOT_FOUND" | "UNAVAILABLE";

export type NotificationTopicEnum = "PARTICIPANT_CARE" | "COMMITTEE_INBOX" | "TRUSTED_SHARED" | "TRUSTED_PERSONAL" | "CHAT_REPORT" | "COMMITTEE_PAPERS" | "SCAN_PROBLEM" | "ROLE_INBOX" | "CHAT_GROUP" | "TEAM_MAILS";

/**
 * One of the caller's webhooks. Its token is never answered; it is replaced by entering a new one.
 */
export type NotificationWebhook = {
  id: ID,
  name: String,
  kind: NotificationWebhookKindEnum,
  url: String,
  /**
   * When it was switched off (by its owner, or because the target refused it).
   */
  disabledAt: DateTime | null,
  /**
   * What the target answered when it switched off; null when its owner did.
   */
  disabledReason: String | null,
  /**
   * Until when the target asked to wait (429).
   */
  retryAfter: DateTime | null,
  lastFiredAt: DateTime | null,
  /**
   * The HTTP status of the last call; 0 when nobody answered.
   */
  lastStatus: Int | null
};

export type NotificationWebhookKindEnum = "CLAUDE_ROUTINE" | "GENERIC";

/**
 * A printed NSA card's contents: whose it is, and its signed code for the QR.
 */
export type NsaCard = {
  conferenceParticipantId: ID,
  givenName: String,
  familyName: String,
  nsaName: String | null,
  nsaIcon: String | null,
  cardNumber: Int,
  /**
   * The signed card code (kind `nsaCard`); `signedCodeLink` makes it the link the QR code holds.
   */
  code: String
};

export type OIDCRolesEnum = "admin" | "member" | "service_user" | "chase";

export type OfflineUser = {
  sub: String,
  email: String,
  preferred_username: String | null,
  family_name: String | null,
  given_name: String | null,
  locale: String | null,
  phone: String | null,
  hasPassword: Boolean | null,
  mfaVerificationFactors: String[] | null,
  ssoIdentities: () => OfflineUserSsoIdentity[] | null,
  socialIdentities: String[] | null
};

export type OfflineUserRefresh = {
  /**
   * The signed-in person; null when signed out.
   */
  user: () => OfflineUser | null
};

export type OfflineUserSsoIdentity = {
  issuer: String,
  identityId: String
};

/**
 * How many mails of one kind a conference owes and has not sent.
 */
export type OpenEmailCount = {
  kind: EmailKindEnum,
  open: Int
};

/**
 * The table the caller fetches their nametag at.
 */
export type OwnNametagTable = {
  index: Int,
  fromLetter: String | null,
  toLetter: String | null,
  others: Boolean
};

export type Paper = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  authorParticipantId: ID,
  delegationId: ID,
  status: PaperStatusEnum,
  agendaItemId: ID | null,
  type: PaperTypeEnum,
  firstSubmittedAt: DateTime | null,
  /**
   * Get the authorParticipant related to this paper
   */
  authorParticipant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the agendaItem related to this paper
   */
  agendaItem: (p?: {
    where?: CommitteeAgendaItemWhereInputArgument | null | undefined,
    orderBy?: CommitteeAgendaItemOrderInputArgument | null | undefined
  }) => CommitteeAgendaItem | null,
  /**
   * Get the author related to this paper
   */
  author: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the conference related to this paper
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the delegation related to this paper
   */
  delegation: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined
  }) => Delegation,
  /**
   * Get the versions related to this paper
   */
  versions: (p?: {
    where?: PaperVersionWhereInputArgument | null | undefined,
    orderBy?: PaperVersionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperVersionSearchInputArgument | null | undefined
  }) => PaperVersion[],
  /**
   * Which of its author's conferences this paper's conference is: 1 for their first, 3 for their third. Earlier conferences count where the author held a seat. Null without an author, and unless the caller reviews papers in this conference (`reviewPapers`).
   */
  authorConferenceNumber: Int | null
};

export type PaperNoReviewReasonEnum = "DUPLICATE" | "WRONG_AGENDA_ITEM" | "WRONG_PAPER_TYPE" | "NOT_REVIEWABLE" | "DIPLOMATIC_CODE" | "OTHER";

export type PaperNoReviewReasonEnumWhereInputArgument = {
  eq?: PaperNoReviewReasonEnum | null | undefined,
  ne?: PaperNoReviewReasonEnum | null | undefined,
  in?: PaperNoReviewReasonEnum[] | null | undefined,
  notIn?: PaperNoReviewReasonEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: PaperNoReviewReasonEnumWhereInputArgument[] | null | undefined,
  OR?: PaperNoReviewReasonEnumWhereInputArgument[] | null | undefined,
  NOT?: PaperNoReviewReasonEnumWhereInputArgument | null | undefined
};

export type PaperOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  authorParticipantId?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  agendaItemId?: SortingParameter | null | undefined,
  type?: SortingParameter | null | undefined,
  firstSubmittedAt?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PaperOrderInputArgument | null | undefined
};

export type PaperReadingInput = {
  field: String,
  state: AgreementStateEnum
};

export type PaperReview = {
  id: ID,
  createdAt: DateTime,
  comments: JSON,
  reviewerId: ID,
  paperVersionId: ID,
  statusAfter: PaperStatusEnum | null,
  statusBefore: PaperStatusEnum | null,
  anonymousAs: PaperReviewAnonymousAsEnum | null,
  anonymousName: String | null,
  noReviewReason: PaperNoReviewReasonEnum | null,
  duplicateOfPaperId: ID | null,
  /**
   * Get the paperVersion related to this paperReview
   */
  paperVersion: (p?: {
    where?: PaperVersionWhereInputArgument | null | undefined,
    orderBy?: PaperVersionOrderInputArgument | null | undefined
  }) => PaperVersion,
  /**
   * Get the reviewer related to this paperReview
   */
  reviewer: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null,
  /**
   * Get the duplicateOf related to this paperReview
   */
  duplicateOf: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined
  }) => Paper | null,
  /**
   * The review's text (`comments`, a TipTap document) with the names its reviewer greets or signs with replaced by "[redacted]": their profile name (also typos, umlaut spellings, initials and middle names next to it) and the name the review was published under. Best effort: other names in the text (the delegates', colleagues') stay. "[redacted]" as a whole when the text cannot be masked with confidence. For AI assistants, which read `comments` redacted.
   */
  maskedComments: JSON,
  /**
   * For the paper's author, in person: whether they are asked how helpful the review was (`rateReview`) or rated it already. Null for everybody else. Never the rating: that is stored without the review.
   */
  helpfulnessFeedback: HelpfulnessFeedbackState | null
};

export type PaperReviewAnonymousAsEnum = "SECRETARIAT" | "RESEARCH_SERVICE" | "CUSTOM";

export type PaperReviewAnonymousAsEnumWhereInputArgument = {
  eq?: PaperReviewAnonymousAsEnum | null | undefined,
  ne?: PaperReviewAnonymousAsEnum | null | undefined,
  in?: PaperReviewAnonymousAsEnum[] | null | undefined,
  notIn?: PaperReviewAnonymousAsEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: PaperReviewAnonymousAsEnumWhereInputArgument[] | null | undefined,
  OR?: PaperReviewAnonymousAsEnumWhereInputArgument[] | null | undefined,
  NOT?: PaperReviewAnonymousAsEnumWhereInputArgument | null | undefined
};

export type PaperReviewDraft = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  paperId: ID,
  reviewerId: String,
  paperVersionId: ID,
  comments: JSON,
  statusAfter: PaperStatusEnum,
  noReviewReason: PaperNoReviewReasonEnum | null,
  duplicateOfPaperId: ID | null,
  origin: PaperReviewDraftOriginEnum,
  lastEditedVia: PaperReviewDraftOriginEnum,
  startedAt: DateTime,
  /**
   * Get the paper related to this paperReviewDraft
   */
  paper: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined
  }) => Paper,
  /**
   * Get the duplicateOf related to this paperReviewDraft
   */
  duplicateOf: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined
  }) => Paper | null,
  /**
   * Get the paperVersion related to this paperReviewDraft
   */
  paperVersion: (p?: {
    where?: PaperVersionWhereInputArgument | null | undefined,
    orderBy?: PaperVersionOrderInputArgument | null | undefined
  }) => PaperVersion
};

export type PaperReviewDraftOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  paperId?: SortingParameter | null | undefined,
  reviewerId?: SortingParameter | null | undefined,
  paperVersionId?: SortingParameter | null | undefined,
  comments?: SortingParameter | null | undefined,
  statusAfter?: SortingParameter | null | undefined,
  noReviewReason?: SortingParameter | null | undefined,
  duplicateOfPaperId?: SortingParameter | null | undefined,
  origin?: SortingParameter | null | undefined,
  lastEditedVia?: SortingParameter | null | undefined,
  startedAt?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PaperReviewDraftOrderInputArgument | null | undefined
};

export type PaperReviewDraftOriginEnum = "MCP" | "UI";

export type PaperReviewDraftOriginEnumWhereInputArgument = {
  eq?: PaperReviewDraftOriginEnum | null | undefined,
  ne?: PaperReviewDraftOriginEnum | null | undefined,
  in?: PaperReviewDraftOriginEnum[] | null | undefined,
  notIn?: PaperReviewDraftOriginEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: PaperReviewDraftOriginEnumWhereInputArgument[] | null | undefined,
  OR?: PaperReviewDraftOriginEnumWhereInputArgument[] | null | undefined,
  NOT?: PaperReviewDraftOriginEnumWhereInputArgument | null | undefined
};

export type PaperReviewDraftSave = {
  /**
   * The revision this save wrote, for the next save to name as `expectedUpdatedAt`.
   */
  updatedAt: DateTime,
  /**
   * The version of the paper the draft was written for.
   */
  paperVersion: Int
};

/**
 * A column of paperReviewDraft the search can look at
 */
export type PaperReviewDraftSearchFieldEnum = "id" | "paperId" | "reviewerId" | "paperVersionId" | "duplicateOfPaperId";

/**
 * Finds rows similar to `term`, closest first
 */
export type PaperReviewDraftSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PaperReviewDraftSearchFieldEnum[] | null | undefined
};

export type PaperReviewDraftWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  paperId?: IDWhereInputArgument | null | undefined,
  reviewerId?: StringWhereInputArgument | null | undefined,
  paperVersionId?: IDWhereInputArgument | null | undefined,
  comments?: JSONWhereInputArgument | null | undefined,
  statusAfter?: PaperStatusEnumWhereInputArgument | null | undefined,
  noReviewReason?: PaperNoReviewReasonEnumWhereInputArgument | null | undefined,
  duplicateOfPaperId?: IDWhereInputArgument | null | undefined,
  origin?: PaperReviewDraftOriginEnumWhereInputArgument | null | undefined,
  lastEditedVia?: PaperReviewDraftOriginEnumWhereInputArgument | null | undefined,
  startedAt?: DateTimeWhereInputArgument | null | undefined,
  paper?: PaperWhereInputArgument | null | undefined,
  duplicateOf?: PaperWhereInputArgument | null | undefined,
  paperVersion?: PaperVersionWhereInputArgument | null | undefined,
  AND?: PaperReviewDraftWhereInputArgument[] | null | undefined,
  OR?: PaperReviewDraftWhereInputArgument[] | null | undefined,
  NOT?: PaperReviewDraftWhereInputArgument | null | undefined
};

export type PaperReviewOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  comments?: SortingParameter | null | undefined,
  reviewerId?: SortingParameter | null | undefined,
  paperVersionId?: SortingParameter | null | undefined,
  statusAfter?: SortingParameter | null | undefined,
  statusBefore?: SortingParameter | null | undefined,
  anonymousAs?: SortingParameter | null | undefined,
  anonymousName?: SortingParameter | null | undefined,
  noReviewReason?: SortingParameter | null | undefined,
  duplicateOfPaperId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PaperReviewOrderInputArgument | null | undefined
};

/**
 * A column of paperReview the search can look at
 */
export type PaperReviewSearchFieldEnum = "id" | "reviewerId" | "paperVersionId" | "anonymousName" | "duplicateOfPaperId";

/**
 * Finds rows similar to `term`, closest first
 */
export type PaperReviewSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PaperReviewSearchFieldEnum[] | null | undefined
};

export type PaperReviewWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  comments?: JSONWhereInputArgument | null | undefined,
  reviewerId?: IDWhereInputArgument | null | undefined,
  paperVersionId?: IDWhereInputArgument | null | undefined,
  statusAfter?: PaperStatusEnumWhereInputArgument | null | undefined,
  statusBefore?: PaperStatusEnumWhereInputArgument | null | undefined,
  anonymousAs?: PaperReviewAnonymousAsEnumWhereInputArgument | null | undefined,
  anonymousName?: StringWhereInputArgument | null | undefined,
  noReviewReason?: PaperNoReviewReasonEnumWhereInputArgument | null | undefined,
  duplicateOfPaperId?: IDWhereInputArgument | null | undefined,
  paperVersion?: PaperVersionWhereInputArgument | null | undefined,
  reviewer?: UserWhereInputArgument | null | undefined,
  duplicateOf?: PaperWhereInputArgument | null | undefined,
  AND?: PaperReviewWhereInputArgument[] | null | undefined,
  OR?: PaperReviewWhereInputArgument[] | null | undefined,
  NOT?: PaperReviewWhereInputArgument | null | undefined
};

/**
 * A column of paper the search can look at
 */
export type PaperSearchFieldEnum = "id" | "authorParticipantId" | "delegationId" | "agendaItemId";

/**
 * Finds rows similar to `term`, closest first
 */
export type PaperSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PaperSearchFieldEnum[] | null | undefined
};

export type PaperStatusEnum = "SUBMITTED" | "CHANGES_REQUESTED" | "ACCEPTED" | "DRAFT" | "REVISED" | "NOT_REVIEWED";

export type PaperStatusEnumWhereInputArgument = {
  eq?: PaperStatusEnum | null | undefined,
  ne?: PaperStatusEnum | null | undefined,
  in?: PaperStatusEnum[] | null | undefined,
  notIn?: PaperStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: PaperStatusEnumWhereInputArgument[] | null | undefined,
  OR?: PaperStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: PaperStatusEnumWhereInputArgument | null | undefined
};

export type PaperTypeEnum = "POSITION_PAPER" | "WORKING_PAPER" | "INTRODUCTION_PAPER";

export type PaperTypeEnumWhereInputArgument = {
  eq?: PaperTypeEnum | null | undefined,
  ne?: PaperTypeEnum | null | undefined,
  in?: PaperTypeEnum[] | null | undefined,
  notIn?: PaperTypeEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: PaperTypeEnumWhereInputArgument[] | null | undefined,
  OR?: PaperTypeEnumWhereInputArgument[] | null | undefined,
  NOT?: PaperTypeEnumWhereInputArgument | null | undefined
};

export type PaperVersion = {
  id: ID,
  createdAt: DateTime,
  version: Int,
  content: JSON,
  paperId: ID,
  status: PaperStatusEnum,
  editedByTeam: Boolean,
  editedByUserId: ID | null,
  /**
   * Get the paper related to this paperVersion
   */
  paper: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined
  }) => Paper,
  /**
   * Get the editedBy related to this paperVersion
   */
  editedBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null,
  /**
   * Get the reviews related to this paperVersion
   */
  reviews: (p?: {
    where?: PaperReviewWhereInputArgument | null | undefined,
    orderBy?: PaperReviewOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperReviewSearchInputArgument | null | undefined
  }) => PaperReview[],
  /**
   * Lets the editor tell whether the version it holds still matches the stored one: the hash of the content as JSON with sorted keys (`jsonb` reorders them), which the editor computes over its own content the same way (`hashEditorContent`). Empty for a version without content.
   */
  contentHash: String
};

export type PaperVersionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  version?: SortingParameter | null | undefined,
  content?: SortingParameter | null | undefined,
  paperId?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  editedByTeam?: SortingParameter | null | undefined,
  editedByUserId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PaperVersionOrderInputArgument | null | undefined
};

/**
 * A column of paperVersion the search can look at
 */
export type PaperVersionSearchFieldEnum = "id" | "paperId" | "editedByUserId";

/**
 * Finds rows similar to `term`, closest first
 */
export type PaperVersionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PaperVersionSearchFieldEnum[] | null | undefined
};

export type PaperVersionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  version?: IntWhereInputArgument | null | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  paperId?: IDWhereInputArgument | null | undefined,
  status?: PaperStatusEnumWhereInputArgument | null | undefined,
  editedByTeam?: BooleanWhereInputArgument | null | undefined,
  editedByUserId?: IDWhereInputArgument | null | undefined,
  paper?: PaperWhereInputArgument | null | undefined,
  editedBy?: UserWhereInputArgument | null | undefined,
  reviews?: PaperReviewWhereInputArgument | null | undefined,
  AND?: PaperVersionWhereInputArgument[] | null | undefined,
  OR?: PaperVersionWhereInputArgument[] | null | undefined,
  NOT?: PaperVersionWhereInputArgument | null | undefined
};

export type PaperWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  authorParticipantId?: IDWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  status?: PaperStatusEnumWhereInputArgument | null | undefined,
  agendaItemId?: IDWhereInputArgument | null | undefined,
  type?: PaperTypeEnumWhereInputArgument | null | undefined,
  firstSubmittedAt?: DateTimeWhereInputArgument | null | undefined,
  authorParticipant?: ConferenceParticipantWhereInputArgument | null | undefined,
  agendaItem?: CommitteeAgendaItemWhereInputArgument | null | undefined,
  author?: UserWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  versions?: PaperVersionWhereInputArgument | null | undefined,
  AND?: PaperWhereInputArgument[] | null | undefined,
  OR?: PaperWhereInputArgument[] | null | undefined,
  NOT?: PaperWhereInputArgument | null | undefined
};

export type PaymentTransaction = {
  id: ID,
  amount: Float,
  createdAt: DateTime,
  updatedAt: DateTime,
  recievedAt: DateTime | null,
  transferReportedAt: DateTime | null,
  discardedAt: DateTime | null,
  payerParticipantId: ID,
  /**
   * Get the payer related to this paymentTransaction
   */
  payer: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the conference related to this paymentTransaction
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the user related to this paymentTransaction
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the paymentFor related to this paymentTransaction
   */
  paymentFor: (p?: {
    where?: UserReferenceInPaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: UserReferenceInPaymentTransactionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: UserReferenceInPaymentTransactionSearchInputArgument | null | undefined
  }) => UserReferenceInPaymentTransaction[],
  /**
   * Get the bankTransfers related to this paymentTransaction
   */
  bankTransfers: (p?: {
    where?: BankTransferWhereInputArgument | null | undefined,
    orderBy?: BankTransferOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: BankTransferSearchInputArgument | null | undefined
  }) => BankTransfer[]
};

export type PaymentTransactionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  amount?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  recievedAt?: SortingParameter | null | undefined,
  transferReportedAt?: SortingParameter | null | undefined,
  discardedAt?: SortingParameter | null | undefined,
  payerParticipantId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PaymentTransactionOrderInputArgument | null | undefined
};

/**
 * A column of paymentTransaction the search can look at
 */
export type PaymentTransactionSearchFieldEnum = "id";

/**
 * Finds rows similar to `term`, closest first
 */
export type PaymentTransactionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PaymentTransactionSearchFieldEnum[] | null | undefined
};

export type PaymentTransactionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  amount?: FloatWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  recievedAt?: DateTimeWhereInputArgument | null | undefined,
  transferReportedAt?: DateTimeWhereInputArgument | null | undefined,
  discardedAt?: DateTimeWhereInputArgument | null | undefined,
  payerParticipantId?: IDWhereInputArgument | null | undefined,
  payer?: ConferenceParticipantWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  paymentFor?: UserReferenceInPaymentTransactionWhereInputArgument | null | undefined,
  bankTransfers?: BankTransferWhereInputArgument | null | undefined,
  AND?: PaymentTransactionWhereInputArgument[] | null | undefined,
  OR?: PaymentTransactionWhereInputArgument[] | null | undefined,
  NOT?: PaymentTransactionWhereInputArgument | null | undefined
};

/**
 * A mail one person is owed right now, which the team can send them by hand.
 */
export type PersonEmail = {
  kind: EmailKindEnum,
  /**
   * With kind and person, which mail it is.
   */
  subjectKey: String,
  /**
   * What tells it apart from the person's other mails of its kind.
   */
  detail: String | null,
  /**
   * The conference sends it on its own.
   */
  automatic: Boolean,
  /**
   * How the last try went; none if it was never sent.
   */
  lastStatus: EmailStatusEnum | null,
  lastAt: Date | null
};

/**
 * A person's name. Unicode letters from any script, with space, apostrophe, hyphen and period between name parts. NFC normalized, invisible characters stripped, whitespace collapsed, typographic apostrophes and dashes corrected.
 */
export type PersonName = string;

/**
 * An export of everything stored about a person (GDPR Art. 15): a ZIP of their data as JSON, their files and a readable PDF, built in the background and downloadable for a few days.
 */
export type PersonalDataExport = {
  id: ID,
  createdAt: DateTime,
  /**
   * The language of the readable report.
   */
  locale: String,
  status: PersonalDataExportStatusEnum,
  finishedAt: DateTime | null,
  /**
   * From then on the archive is gone.
   */
  expiresAt: DateTime | null,
  /**
   * When a download link was last handed out.
   */
  downloadedAt: DateTime | null,
  /**
   * The admin who asked for it; null once their account is gone.
   */
  requestedByName: String | null
};

export type PersonalDataExportStatusEnum = "QUEUED" | "RUNNING" | "READY" | "FAILED" | "EXPIRED";

/**
 * A phone number, validated with real per-country rules and sent as E.164 (https://en.wikipedia.org/wiki/E.164), e.g. +4915123456789. The country calling code is required.
 */
export type PhoneNumber = string;

export type Place = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  name: String,
  address: String | null,
  latitude: Float | null,
  longitude: Float | null,
  directions: String | null,
  info: String | null,
  websiteUrl: String | null,
  sitePlanFileId: ID | null,
  conferenceId: ID,
  /**
   * Get the sitePlanFile related to this place
   */
  sitePlanFile: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile | null,
  /**
   * Get the conference related to this place
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the calendarEntries related to this place
   */
  calendarEntries: (p?: {
    where?: CalendarEntryWhereInputArgument | null | undefined,
    orderBy?: CalendarEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarEntrySearchInputArgument | null | undefined
  }) => CalendarEntry[]
};

export type PlaceOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  address?: SortingParameter | null | undefined,
  latitude?: SortingParameter | null | undefined,
  longitude?: SortingParameter | null | undefined,
  directions?: SortingParameter | null | undefined,
  info?: SortingParameter | null | undefined,
  websiteUrl?: SortingParameter | null | undefined,
  sitePlanFileId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PlaceOrderInputArgument | null | undefined
};

/**
 * A column of place the search can look at
 */
export type PlaceSearchFieldEnum = "id" | "name" | "address" | "directions" | "info" | "websiteUrl" | "sitePlanFileId" | "conferenceId";

/**
 * Finds rows similar to `term`, closest first
 */
export type PlaceSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PlaceSearchFieldEnum[] | null | undefined
};

export type PlaceWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  address?: StringWhereInputArgument | null | undefined,
  latitude?: FloatWhereInputArgument | null | undefined,
  longitude?: FloatWhereInputArgument | null | undefined,
  directions?: StringWhereInputArgument | null | undefined,
  info?: StringWhereInputArgument | null | undefined,
  websiteUrl?: StringWhereInputArgument | null | undefined,
  sitePlanFileId?: IDWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  sitePlanFile?: StoredFileWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  calendarEntries?: CalendarEntryWhereInputArgument | null | undefined,
  AND?: PlaceWhereInputArgument[] | null | undefined,
  OR?: PlaceWhereInputArgument[] | null | undefined,
  NOT?: PlaceWhereInputArgument | null | undefined
};

export type PlausibilityResult = {
  tooYoungUsers: ID[],
  tooOldUsers: ID[],
  shouldBeSupervisor: ID[],
  shouldNotBeSupervisor: ID[],
  dataMissing: ID[]
};

export type PossibleDuplicate = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  userId: ID,
  candidateId: ID,
  score: Float,
  reasons: String[],
  status: PossibleDuplicateStatusEnum,
  inferred: Boolean,
  decidedById: ID | null,
  decidedAt: DateTime | null,
  /**
   * Get the user related to this possibleDuplicate
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the candidate related to this possibleDuplicate
   */
  candidate: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the decidedBy related to this possibleDuplicate
   */
  decidedBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null,
  /**
   * The conferences the pair's first account took part in, latest first, of every organizer.
   */
  userAttendances: () => PossibleDuplicateAttendance[],
  /**
   * The conferences the pair's second account took part in, latest first, of every organizer.
   */
  candidateAttendances: () => PossibleDuplicateAttendance[]
};

/**
 * A conference an account of a possible duplicate took part in, and as what.
 */
export type PossibleDuplicateAttendance = {
  /**
   * The conference's id.
   */
  conferenceId: ID,
  /**
   * The conference's title.
   */
  title: String,
  /**
   * When the conference started.
   */
  startConference: DateTime,
  /**
   * How the account took part: DELEGATION_MEMBER, SINGLE_PARTICIPANT or SUPERVISOR.
   */
  role: String
};

export type PossibleDuplicateOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  candidateId?: SortingParameter | null | undefined,
  score?: SortingParameter | null | undefined,
  reasons?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  inferred?: SortingParameter | null | undefined,
  decidedById?: SortingParameter | null | undefined,
  decidedAt?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PossibleDuplicateOrderInputArgument | null | undefined
};

/**
 * A column of possibleDuplicate the search can look at
 */
export type PossibleDuplicateSearchFieldEnum = "id" | "userId" | "candidateId" | "decidedById";

/**
 * Finds rows similar to `term`, closest first
 */
export type PossibleDuplicateSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PossibleDuplicateSearchFieldEnum[] | null | undefined
};

export type PossibleDuplicateStatusEnum = "OPEN" | "DISMISSED" | "CONFIRMED";

export type PossibleDuplicateStatusEnumWhereInputArgument = {
  eq?: PossibleDuplicateStatusEnum | null | undefined,
  ne?: PossibleDuplicateStatusEnum | null | undefined,
  in?: PossibleDuplicateStatusEnum[] | null | undefined,
  notIn?: PossibleDuplicateStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: PossibleDuplicateStatusEnumWhereInputArgument[] | null | undefined,
  OR?: PossibleDuplicateStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: PossibleDuplicateStatusEnumWhereInputArgument | null | undefined
};

export type PossibleDuplicateWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  candidateId?: IDWhereInputArgument | null | undefined,
  score?: FloatWhereInputArgument | null | undefined,
  reasons?: StringArrayWhereInputArgument | null | undefined,
  status?: PossibleDuplicateStatusEnumWhereInputArgument | null | undefined,
  inferred?: BooleanWhereInputArgument | null | undefined,
  decidedById?: IDWhereInputArgument | null | undefined,
  decidedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  candidate?: UserWhereInputArgument | null | undefined,
  decidedBy?: UserWhereInputArgument | null | undefined,
  AND?: PossibleDuplicateWhereInputArgument[] | null | undefined,
  OR?: PossibleDuplicateWhereInputArgument[] | null | undefined,
  NOT?: PossibleDuplicateWhereInputArgument | null | undefined
};

export type PostalDocument = "contract" | "guardianConsent" | "mediaConsent";

export type PostalScan = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceParticipantId: ID,
  fileId: ID,
  source: PostalScanSourceEnum,
  pageKey: String,
  fields: String[],
  readings: JSON | null,
  uploadedById: String | null,
  /**
   * Get the participant related to this postalScan
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the file related to this postalScan
   */
  file: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile
};

export type PostalScanOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  source?: SortingParameter | null | undefined,
  pageKey?: SortingParameter | null | undefined,
  fields?: SortingParameter | null | undefined,
  readings?: SortingParameter | null | undefined,
  uploadedById?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: PostalScanOrderInputArgument | null | undefined
};

/**
 * `stored`: kept. `replaced`: kept in place of an earlier scan of the page, which said less. `known`: that one says as much already. `differs`: something there before is missing now; the earlier scan stays.
 */
export type PostalScanOutcome = "stored" | "replaced" | "known" | "differs";

/**
 * A column of postalScan the search can look at
 */
export type PostalScanSearchFieldEnum = "id" | "conferenceParticipantId" | "fileId" | "pageKey" | "uploadedById";

/**
 * Finds rows similar to `term`, closest first
 */
export type PostalScanSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: PostalScanSearchFieldEnum[] | null | undefined
};

export type PostalScanSourceEnum = "UPLOAD" | "FOLDER" | "WEBDAV" | "CAMERA";

export type PostalScanSourceEnumWhereInputArgument = {
  eq?: PostalScanSourceEnum | null | undefined,
  ne?: PostalScanSourceEnum | null | undefined,
  in?: PostalScanSourceEnum[] | null | undefined,
  notIn?: PostalScanSourceEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: PostalScanSourceEnumWhereInputArgument[] | null | undefined,
  OR?: PostalScanSourceEnumWhereInputArgument[] | null | undefined,
  NOT?: PostalScanSourceEnumWhereInputArgument | null | undefined
};

export type PostalScanWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  source?: PostalScanSourceEnumWhereInputArgument | null | undefined,
  pageKey?: StringWhereInputArgument | null | undefined,
  fields?: StringArrayWhereInputArgument | null | undefined,
  readings?: JSONWhereInputArgument | null | undefined,
  uploadedById?: StringWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  file?: StoredFileWhereInputArgument | null | undefined,
  AND?: PostalScanWhereInputArgument[] | null | undefined,
  OR?: PostalScanWhereInputArgument[] | null | undefined,
  NOT?: PostalScanWhereInputArgument | null | undefined
};

/**
 * What the connect form shows about the supervisor a connection code names.
 */
export type PreviewConferenceSupervisor = {
  given_name: String | null,
  family_name: String | null,
  /**
   * The supervisor's own school.
   */
  school_name: String | null,
  school_city: String | null,
  /**
   * Whether the supervisor's school is another than the caller's own; false while either is unknown.
   */
  different_school: Boolean
};

/**
 * What a page prints in one of its fields itself, as shares of the field.
 */
export type PrintedInkInput = {
  field: String,
  ink: Float,
  /**
   * The share of its middle.
   */
  core: Float,
  /**
   * The part of a line's field between the template's own lines.
   */
  clear?: ClearSpanInput | null | undefined
};

/**
 * A page of the application documents.
 */
export type PrintedPageInput = {
  document: PostalDocument,
  /**
   * Which page of the document's template, from 0.
   */
  page: Int,
  /**
   * The page size in points.
   */
  width: Float,
  height: Float,
  /**
   * The fields the page prints something in before anybody fills them in. Null when nobody measured it: a person looks at all fields of the page then.
   */
  printedInk?: PrintedInkInput[] | null | undefined
};

/**
 * A field of the account form (`userFormSchema`), named as the form names it.
 */
export type ProfileField = "given_name" | "family_name" | "birthday" | "phone" | "street" | "apartment" | "zip" | "city" | "region" | "country" | "gender" | "pronouns" | "foodPreference" | "emergencyContacts" | "wantsToReceiveGeneralInformation" | "wantsJoinTeamInformation";

export type Query = {
  /**
   * List all agreementDetails
   */
  agreementDetails: (p?: {
    where?: AgreementDetailWhereInputArgument | null | undefined,
    orderBy?: AgreementDetailOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AgreementDetailSearchInputArgument | null | undefined
  }) => AgreementDetail[],
  /**
   * Get a single agreementDetail by its id
   */
  agreementDetail: (p: {
    id: ID
  }) => AgreementDetail,
  /**
   * List all announcements
   */
  announcements: (p?: {
    where?: AnnouncementWhereInputArgument | null | undefined,
    orderBy?: AnnouncementOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AnnouncementSearchInputArgument | null | undefined
  }) => Announcement[],
  /**
   * Get a single announcement by its id
   */
  announcement: (p: {
    id: ID
  }) => Announcement,
  /**
   * List all assignmentReviews
   */
  assignmentReviews: (p?: {
    where?: AssignmentReviewWhereInputArgument | null | undefined,
    orderBy?: AssignmentReviewOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentReviewSearchInputArgument | null | undefined
  }) => AssignmentReview[],
  /**
   * Get a single assignmentReview by its id
   */
  assignmentReview: (p: {
    id: ID
  }) => AssignmentReview,
  /**
   * List all assignmentUnits
   */
  assignmentUnits: (p?: {
    where?: AssignmentUnitWhereInputArgument | null | undefined,
    orderBy?: AssignmentUnitOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentUnitSearchInputArgument | null | undefined
  }) => AssignmentUnit[],
  /**
   * Get a single assignmentUnit by its id
   */
  assignmentUnit: (p: {
    id: ID
  }) => AssignmentUnit,
  /**
   * List all assignmentSingleRoles
   */
  assignmentSingleRoles: (p?: {
    where?: AssignmentSingleRoleWhereInputArgument | null | undefined,
    orderBy?: AssignmentSingleRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentSingleRoleSearchInputArgument | null | undefined
  }) => AssignmentSingleRole[],
  /**
   * Get a single assignmentSingleRole by its id
   */
  assignmentSingleRole: (p: {
    id: ID
  }) => AssignmentSingleRole,
  /**
   * List all assignmentWeights
   */
  assignmentWeights: (p?: {
    where?: AssignmentWeightWhereInputArgument | null | undefined,
    orderBy?: AssignmentWeightOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentWeightSearchInputArgument | null | undefined
  }) => AssignmentWeight[],
  /**
   * Get a single assignmentWeight by its id
   */
  assignmentWeight: (p: {
    id: ID
  }) => AssignmentWeight,
  /**
   * List all attendanceEntries
   */
  attendanceEntries: (p?: {
    where?: AttendanceEntryWhereInputArgument | null | undefined,
    orderBy?: AttendanceEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceEntrySearchInputArgument | null | undefined
  }) => AttendanceEntry[],
  /**
   * Get a single attendanceEntry by its id
   */
  attendanceEntry: (p: {
    id: ID
  }) => AttendanceEntry,
  /**
   * List all attendanceSessions
   */
  attendanceSessions: (p?: {
    where?: AttendanceSessionWhereInputArgument | null | undefined,
    orderBy?: AttendanceSessionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceSessionSearchInputArgument | null | undefined
  }) => AttendanceSession[],
  /**
   * Get a single attendanceSession by its id
   */
  attendanceSession: (p: {
    id: ID
  }) => AttendanceSession,
  /**
   * List all bankTransfers
   */
  bankTransfers: (p?: {
    where?: BankTransferWhereInputArgument | null | undefined,
    orderBy?: BankTransferOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: BankTransferSearchInputArgument | null | undefined
  }) => BankTransfer[],
  /**
   * Get a single bankTransfer by its id
   */
  bankTransfer: (p: {
    id: ID
  }) => BankTransfer,
  /**
   * List all calendarDays
   */
  calendarDays: (p?: {
    where?: CalendarDayWhereInputArgument | null | undefined,
    orderBy?: CalendarDayOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarDaySearchInputArgument | null | undefined
  }) => CalendarDay[],
  /**
   * Get a single calendarDay by its id
   */
  calendarDay: (p: {
    id: ID
  }) => CalendarDay,
  /**
   * List all calendarEntries
   */
  calendarEntries: (p?: {
    where?: CalendarEntryWhereInputArgument | null | undefined,
    orderBy?: CalendarEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarEntrySearchInputArgument | null | undefined
  }) => CalendarEntry[],
  /**
   * Get a single calendarEntry by its id
   */
  calendarEntry: (p: {
    id: ID
  }) => CalendarEntry,
  /**
   * List all calendarTracks
   */
  calendarTracks: (p?: {
    where?: CalendarTrackWhereInputArgument | null | undefined,
    orderBy?: CalendarTrackOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarTrackSearchInputArgument | null | undefined
  }) => CalendarTrack[],
  /**
   * Get a single calendarTrack by its id
   */
  calendarTrack: (p: {
    id: ID
  }) => CalendarTrack,
  /**
   * List all committees
   */
  committees: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined
  }) => Committee[],
  /**
   * Get a single committee by its id
   */
  committee: (p: {
    id: ID
  }) => Committee,
  /**
   * List all committeeAgendaItems
   */
  committeeAgendaItems: (p?: {
    where?: CommitteeAgendaItemWhereInputArgument | null | undefined,
    orderBy?: CommitteeAgendaItemOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeAgendaItemSearchInputArgument | null | undefined
  }) => CommitteeAgendaItem[],
  /**
   * Get a single committeeAgendaItem by its id
   */
  committeeAgendaItem: (p: {
    id: ID
  }) => CommitteeAgendaItem,
  /**
   * List all chats
   */
  chats: (p?: {
    where?: ChatWhereInputArgument | null | undefined,
    orderBy?: ChatOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatSearchInputArgument | null | undefined
  }) => Chat[],
  /**
   * Get a single chat by its id
   */
  chat: (p: {
    id: ID
  }) => Chat,
  /**
   * List all chatMessages
   */
  chatMessages: (p?: {
    where?: ChatMessageWhereInputArgument | null | undefined,
    orderBy?: ChatMessageOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatMessageSearchInputArgument | null | undefined
  }) => ChatMessage[],
  /**
   * Get a single chatMessage by its id
   */
  chatMessage: (p: {
    id: ID
  }) => ChatMessage,
  /**
   * List all chatReports
   */
  chatReports: (p?: {
    where?: ChatReportWhereInputArgument | null | undefined,
    orderBy?: ChatReportOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatReportSearchInputArgument | null | undefined
  }) => ChatReport[],
  /**
   * Get a single chatReport by its id
   */
  chatReport: (p: {
    id: ID
  }) => ChatReport,
  /**
   * List all instanceLinks
   */
  instanceLinks: (p?: {
    where?: InstanceLinkWhereInputArgument | null | undefined,
    orderBy?: InstanceLinkOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: InstanceLinkSearchInputArgument | null | undefined
  }) => InstanceLink[],
  /**
   * Get a single instanceLink by its id
   */
  instanceLink: (p: {
    id: ID
  }) => InstanceLink,
  /**
   * List all nations
   */
  nations: (p?: {
    where?: NationWhereInputArgument | null | undefined,
    orderBy?: NationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: NationSearchInputArgument | null | undefined
  }) => Nation[],
  /**
   * Get a single nation by its id
   */
  nation: (p: {
    alpha3Code: ID
  }) => Nation,
  /**
   * List all conferences
   */
  conferences: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get a single conference by its id
   */
  conference: (p: {
    id: ID
  }) => Conference,
  /**
   * List all conferenceParticipants
   */
  conferenceParticipants: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceParticipantSearchInputArgument | null | undefined
  }) => ConferenceParticipant[],
  /**
   * Get a single conferenceParticipant by its id
   */
  conferenceParticipant: (p: {
    id: ID
  }) => ConferenceParticipant,
  /**
   * List all conferenceRoles
   */
  conferenceRoles: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceRoleSearchInputArgument | null | undefined
  }) => ConferenceRole[],
  /**
   * Get a single conferenceRole by its id
   */
  conferenceRole: (p: {
    id: ID
  }) => ConferenceRole,
  /**
   * List all conferenceSupervisors
   */
  conferenceSupervisors: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSupervisorSearchInputArgument | null | undefined
  }) => ConferenceSupervisor[],
  /**
   * Get a single conferenceSupervisor by its id
   */
  conferenceSupervisor: (p: {
    id: ID
  }) => ConferenceSupervisor,
  /**
   * List all delegations
   */
  delegations: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined
  }) => Delegation[],
  /**
   * Get a single delegation by its id
   */
  delegation: (p: {
    id: ID
  }) => Delegation,
  /**
   * List all delegationMembers
   */
  delegationMembers: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationMemberSearchInputArgument | null | undefined
  }) => DelegationMember[],
  /**
   * Get a single delegationMember by its id
   */
  delegationMember: (p: {
    id: ID
  }) => DelegationMember,
  /**
   * List all conferenceEmailSettings
   */
  conferenceEmailSettings: (p?: {
    where?: ConferenceEmailSettingWhereInputArgument | null | undefined,
    orderBy?: ConferenceEmailSettingOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceEmailSettingSearchInputArgument | null | undefined
  }) => ConferenceEmailSetting[],
  /**
   * Get a single conferenceEmailSetting by its id
   */
  conferenceEmailSetting: (p: {
    id: ID
  }) => ConferenceEmailSetting,
  /**
   * List all conferenceEmailTexts
   */
  conferenceEmailTexts: (p?: {
    where?: ConferenceEmailTextWhereInputArgument | null | undefined,
    orderBy?: ConferenceEmailTextOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceEmailTextSearchInputArgument | null | undefined
  }) => ConferenceEmailText[],
  /**
   * Get a single conferenceEmailText by its id
   */
  conferenceEmailText: (p: {
    id: ID
  }) => ConferenceEmailText,
  /**
   * List all conferenceEmailFooters
   */
  conferenceEmailFooters: (p?: {
    where?: ConferenceEmailFooterWhereInputArgument | null | undefined,
    orderBy?: ConferenceEmailFooterOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceEmailFooterSearchInputArgument | null | undefined
  }) => ConferenceEmailFooter[],
  /**
   * Get a single conferenceEmailFooter by its id
   */
  conferenceEmailFooter: (p: {
    id: ID
  }) => ConferenceEmailFooter,
  /**
   * List all emailLogs
   */
  emailLogs: (p?: {
    where?: EmailLogWhereInputArgument | null | undefined,
    orderBy?: EmailLogOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: EmailLogSearchInputArgument | null | undefined
  }) => EmailLog[],
  /**
   * Get a single emailLog by its id
   */
  emailLog: (p: {
    id: ID
  }) => EmailLog,
  /**
   * List all accountActions
   */
  accountActions: (p?: {
    where?: AccountActionWhereInputArgument | null | undefined,
    orderBy?: AccountActionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AccountActionSearchInputArgument | null | undefined
  }) => AccountAction[],
  /**
   * Get a single accountAction by its id
   */
  accountAction: (p: {
    id: ID
  }) => AccountAction,
  /**
   * List all guidePages
   */
  guidePages: (p?: {
    where?: GuidePageWhereInputArgument | null | undefined,
    orderBy?: GuidePageOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: GuidePageSearchInputArgument | null | undefined
  }) => GuidePage[],
  /**
   * Get a single guidePage by its id
   */
  guidePage: (p: {
    id: ID
  }) => GuidePage,
  /**
   * List all papers
   */
  papers: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperSearchInputArgument | null | undefined
  }) => Paper[],
  /**
   * Get a single paper by its id
   */
  paper: (p: {
    id: ID
  }) => Paper,
  /**
   * List all nametagOpenings
   */
  nametagOpenings: (p?: {
    where?: NametagOpeningWhereInputArgument | null | undefined,
    orderBy?: NametagOpeningOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: NametagOpeningSearchInputArgument | null | undefined
  }) => NametagOpening[],
  /**
   * Get a single nametagOpening by its id
   */
  nametagOpening: (p: {
    id: ID
  }) => NametagOpening,
  /**
   * List all paymentTransactions
   */
  paymentTransactions: (p?: {
    where?: PaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: PaymentTransactionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaymentTransactionSearchInputArgument | null | undefined
  }) => PaymentTransaction[],
  /**
   * Get a single paymentTransaction by its id
   */
  paymentTransaction: (p: {
    id: ID
  }) => PaymentTransaction,
  /**
   * List all places
   */
  places: (p?: {
    where?: PlaceWhereInputArgument | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined
  }) => Place[],
  /**
   * Get a single place by its id
   */
  place: (p: {
    id: ID
  }) => Place,
  /**
   * List all possibleDuplicates
   */
  possibleDuplicates: (p?: {
    where?: PossibleDuplicateWhereInputArgument | null | undefined,
    orderBy?: PossibleDuplicateOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PossibleDuplicateSearchInputArgument | null | undefined
  }) => PossibleDuplicate[],
  /**
   * Get a single possibleDuplicate by its id
   */
  possibleDuplicate: (p: {
    id: ID
  }) => PossibleDuplicate,
  /**
   * List all postalScans
   */
  postalScans: (p?: {
    where?: PostalScanWhereInputArgument | null | undefined,
    orderBy?: PostalScanOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PostalScanSearchInputArgument | null | undefined
  }) => PostalScan[],
  /**
   * Get a single postalScan by its id
   */
  postalScan: (p: {
    id: ID
  }) => PostalScan,
  /**
   * List all resolutions
   */
  resolutions: (p?: {
    where?: ResolutionWhereInputArgument | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined
  }) => Resolution[],
  /**
   * Get a single resolution by its id
   */
  resolution: (p: {
    id: ID
  }) => Resolution,
  /**
   * List all reviewerSnippets
   */
  reviewerSnippets: (p?: {
    where?: ReviewerSnippetWhereInputArgument | null | undefined,
    orderBy?: ReviewerSnippetOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ReviewerSnippetSearchInputArgument | null | undefined
  }) => ReviewerSnippet[],
  /**
   * Get a single reviewerSnippet by its id
   */
  reviewerSnippet: (p: {
    id: ID
  }) => ReviewerSnippet,
  /**
   * List all searchHistories
   */
  searchHistories: (p?: {
    where?: SearchHistoryWhereInputArgument | null | undefined,
    orderBy?: SearchHistoryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SearchHistorySearchInputArgument | null | undefined
  }) => SearchHistory[],
  /**
   * Get a single searchHistory by its id
   */
  searchHistory: (p: {
    id: ID
  }) => SearchHistory,
  /**
   * List all roleApplications
   */
  roleApplications: (p?: {
    where?: RoleApplicationWhereInputArgument | null | undefined,
    orderBy?: RoleApplicationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: RoleApplicationSearchInputArgument | null | undefined
  }) => RoleApplication[],
  /**
   * Get a single roleApplication by its id
   */
  roleApplication: (p: {
    id: ID
  }) => RoleApplication,
  /**
   * List all schools
   */
  schools: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SchoolSearchInputArgument | null | undefined
  }) => School[],
  /**
   * Get a single school by its id
   */
  school: (p: {
    id: ID
  }) => School,
  /**
   * List all schoolSuggestions
   */
  schoolSuggestions: (p?: {
    where?: SchoolSuggestionWhereInputArgument | null | undefined,
    orderBy?: SchoolSuggestionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SchoolSuggestionSearchInputArgument | null | undefined
  }) => SchoolSuggestion[],
  /**
   * Get a single schoolSuggestion by its id
   */
  schoolSuggestion: (p: {
    id: ID
  }) => SchoolSuggestion,
  /**
   * List all mcpAuditEntries
   */
  mcpAuditEntries: (p?: {
    where?: McpAuditEntryWhereInputArgument | null | undefined,
    orderBy?: McpAuditEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: McpAuditEntrySearchInputArgument | null | undefined
  }) => McpAuditEntry[],
  /**
   * Get a single mcpAuditEntry by its id
   */
  mcpAuditEntry: (p: {
    id: ID
  }) => McpAuditEntry,
  /**
   * List all singleParticipants
   */
  singleParticipants: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SingleParticipantSearchInputArgument | null | undefined
  }) => SingleParticipant[],
  /**
   * Get a single singleParticipant by its id
   */
  singleParticipant: (p: {
    id: ID
  }) => SingleParticipant,
  /**
   * List all surveyAnswers
   */
  surveyAnswers: (p?: {
    where?: SurveyAnswerWhereInputArgument | null | undefined,
    orderBy?: SurveyAnswerOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyAnswerSearchInputArgument | null | undefined
  }) => SurveyAnswer[],
  /**
   * Get a single surveyAnswer by its id
   */
  surveyAnswer: (p: {
    id: ID
  }) => SurveyAnswer,
  /**
   * List all surveyOptions
   */
  surveyOptions: (p?: {
    where?: SurveyOptionWhereInputArgument | null | undefined,
    orderBy?: SurveyOptionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyOptionSearchInputArgument | null | undefined
  }) => SurveyOption[],
  /**
   * Get a single surveyOption by its id
   */
  surveyOption: (p: {
    id: ID
  }) => SurveyOption,
  /**
   * List all surveyQuestions
   */
  surveyQuestions: (p?: {
    where?: SurveyQuestionWhereInputArgument | null | undefined,
    orderBy?: SurveyQuestionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyQuestionSearchInputArgument | null | undefined
  }) => SurveyQuestion[],
  /**
   * Get a single surveyQuestion by its id
   */
  surveyQuestion: (p: {
    id: ID
  }) => SurveyQuestion,
  /**
   * List all tableViews
   */
  tableViews: (p?: {
    where?: TableViewWhereInputArgument | null | undefined,
    orderBy?: TableViewOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TableViewSearchInputArgument | null | undefined
  }) => TableView[],
  /**
   * Get a single tableView by its id
   */
  tableView: (p: {
    id: ID
  }) => TableView,
  /**
   * List all tableViewDefaults
   */
  tableViewDefaults: (p?: {
    where?: TableViewDefaultWhereInputArgument | null | undefined,
    orderBy?: TableViewDefaultOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TableViewDefaultSearchInputArgument | null | undefined
  }) => TableViewDefault[],
  /**
   * Get a single tableViewDefault by its id
   */
  tableViewDefault: (p: {
    id: ID
  }) => TableViewDefault,
  /**
   * List all teamFunctions
   */
  teamFunctions: (p?: {
    where?: TeamFunctionWhereInputArgument | null | undefined,
    orderBy?: TeamFunctionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamFunctionSearchInputArgument | null | undefined
  }) => TeamFunction[],
  /**
   * Get a single teamFunction by its id
   */
  teamFunction: (p: {
    id: ID
  }) => TeamFunction,
  /**
   * List all teamMembers
   */
  teamMembers: (p?: {
    where?: TeamMemberWhereInputArgument | null | undefined,
    orderBy?: TeamMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberSearchInputArgument | null | undefined
  }) => TeamMember[],
  /**
   * Get a single teamMember by its id
   */
  teamMember: (p: {
    id: ID
  }) => TeamMember,
  /**
   * List all teamMemberInvitations
   */
  teamMemberInvitations: (p?: {
    where?: TeamMemberInvitationWhereInputArgument | null | undefined,
    orderBy?: TeamMemberInvitationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberInvitationSearchInputArgument | null | undefined
  }) => TeamMemberInvitation[],
  /**
   * Get a single teamMemberInvitation by its id
   */
  teamMemberInvitation: (p: {
    id: ID
  }) => TeamMemberInvitation,
  /**
   * List all users
   */
  users: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: UserSearchInputArgument | null | undefined
  }) => User[],
  /**
   * Get a single user by its id
   */
  user: (p: {
    id: ID
  }) => User,
  /**
   * List all waitingListEntries
   */
  waitingListEntries: (p?: {
    where?: WaitingListEntryWhereInputArgument | null | undefined,
    orderBy?: WaitingListEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: WaitingListEntrySearchInputArgument | null | undefined
  }) => WaitingListEntry[],
  /**
   * Get a single waitingListEntry by its id
   */
  waitingListEntry: (p: {
    id: ID
  }) => WaitingListEntry,
  announcementsCount: (p?: {
    where?: AnnouncementWhereInputArgument | null | undefined
  }) => Int,
  assignmentReviewsCount: (p?: {
    where?: AssignmentReviewWhereInputArgument | null | undefined
  }) => Int,
  attendanceEntriesCount: (p?: {
    where?: AttendanceEntryWhereInputArgument | null | undefined
  }) => Int,
  bankTransfersCount: (p?: {
    where?: BankTransferWhereInputArgument | null | undefined
  }) => Int,
  committeeAgendaItemsCount: (p?: {
    where?: CommitteeAgendaItemWhereInputArgument | null | undefined
  }) => Int,
  chatsCount: (p?: {
    where?: ChatWhereInputArgument | null | undefined
  }) => Int,
  conferenceParticipantsCount: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined
  }) => Int,
  conferenceSupervisorsCount: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined
  }) => Int,
  delegationsCount: (p?: {
    where?: DelegationWhereInputArgument | null | undefined
  }) => Int,
  delegationMembersCount: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined
  }) => Int,
  emailLogsCount: (p?: {
    where?: EmailLogWhereInputArgument | null | undefined
  }) => Int,
  papersCount: (p?: {
    where?: PaperWhereInputArgument | null | undefined
  }) => Int,
  possibleDuplicatesCount: (p?: {
    where?: PossibleDuplicateWhereInputArgument | null | undefined
  }) => Int,
  schoolSuggestionsCount: (p?: {
    where?: SchoolSuggestionWhereInputArgument | null | undefined
  }) => Int,
  mcpAuditEntriesCount: (p?: {
    where?: McpAuditEntryWhereInputArgument | null | undefined
  }) => Int,
  singleParticipantsCount: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined
  }) => Int,
  surveyAnswersCount: (p?: {
    where?: SurveyAnswerWhereInputArgument | null | undefined
  }) => Int,
  teamMembersCount: (p?: {
    where?: TeamMemberWhereInputArgument | null | undefined
  }) => Int,
  waitingListEntriesCount: (p?: {
    where?: WaitingListEntryWhereInputArgument | null | undefined
  }) => Int,
  /**
   * How many people of the conference get a participation certificate: those whose attendance is recorded. Participant care only.
   */
  certificateHoldersCount: (p: {
    conferenceId: ID
  }) => Int,
  /**
   * Issues a signed participation certificate, for the holder themselves, their supervisors and participant care (FORBIDDEN for anybody else). NOT_FOUND for somebody without a part in the conference. Only once attendance is recorded: an absent participant gets nulls rather than an error, so the UI can say "not yet available".
   */
  getCertificate: (p: {
    conferenceId: ID,
    /**
     * The holder's user id.
     */
    userId: ID
  }) => Certificate,
  /**
   * The public half of the key certificates issued as JWTs were signed with, which `/validateCertificate` still checks them against. New certificates are signed codes, checked against `signedCodeKeys`. Open to anybody.
   */
  getCertificateJWTPublicKeyObject: () => JWK,
  /**
   * The system roles the identity provider grants the caller; empty when signed out.
   */
  myOIDCRoles: OIDCRolesEnum[],
  /**
   * Where to send the browser to end the session at the identity provider.
   */
  logoutUrl: String,
  /**
   * The session as the client should see it, without a round trip to the identity provider; while impersonating, the impersonated person. Claims that vary by provider are narrowed rather than trusted, so a provider that omits or reshapes one yields null instead of a type error at the boundary.
   */
  offlineUserRefresh: () => OfflineUserRefresh,
  /**
   * The conference's announcements that are out for the caller: published, their time come and not over, with the caller in their audience. Pinned ones first, then the urgent, then the newest. Empty for somebody without a part in the conference, a visitor included.
   */
  announcementFeed: (p: {
    conferenceId: ID
  }) => AnnouncementFeedItem[],
  /**
   * How many people of the conference the audience reaches right now, for the editor (the conference's content roles; FORBIDDEN otherwise).
   */
  announcementAudiencePreview: (p: {
    conferenceId: ID,
    audiences: AnnouncementAudienceInput[]
  }) => AnnouncementAudienceCounts,
  /**
   * How many people holding a seat passed the entrance check since `since` (the start of the caller's day) and how many minors lack their guardians' consent. Participant care only.
   */
  entranceSummary: (p: {
    conferenceId: ID,
    since: DateTime
  }) => EntranceSummary,
  /**
   * The conference's applicants by their own school, by school name; only schools with more than one. Not live. Participant care only (FORBIDDEN otherwise).
   */
  schoolApplicants: (p: {
    conferenceId: ID
  }) => SchoolApplicants[],
  /**
   * The conference's groups decided together, by school name; none while the rule is switched off. A student with two supervisors is in two groups. Not live: ask again to see new supervisions. Participant care only (FORBIDDEN otherwise).
   */
  collectiveGroups: (p: {
    conferenceId: ID
  }) => CollectiveGroup[],
  /**
   * How much waits in the caller's chats of a conference: unread messages, and chats reported to participant care. All zero for a visitor who is not logged in.
   */
  chatCounts: (p: {
    conferenceId: ID
  }) => ChatCounts,
  /**
   * The conference's seated people, by role, once the roles are released (empty before). For a delegation member or single participant: everybody they can open a direct chat with, while the conference lets participants write each other (`messagingEnabled`; empty otherwise). For a team member answering an inbox: everybody an inbox can write to (`chatInboxes` says which), whatever the switch says. FORBIDDEN for anybody else.
   */
  chatContacts: (p: {
    conferenceId: ID
  }) => ChatContact[],
  /**
   * The groups of committees and custom roles of the conference the caller is in: as a participant the one of their committee or custom role, once their seat is released and while the conference opened the groups (`groupChatsEnabled`); for the team the ones of the committees they chair or advise and the custom roles they look after, any time. Open one with `openGroupChat`.
   */
  chatGroups: (p: {
    conferenceId: ID
  }) => ChatGroupOption[],
  /**
   * The team inboxes a chat can be opened with. Without `participantId`: the ones the caller, taking part in the conference, may write to (participant care, the trusted persons together and each of them by name, from the registration on, and the chairs and consultants of their committee and whoever looks after their custom role once roles are released). With it: the inboxes the caller answers that reach this participant, for a team member writing to them.
   */
  chatInboxes: (p: {
    conferenceId: ID,
    participantId?: ID | null | undefined
  }) => ChatInboxOption[],
  /**
   * The linked CHASE's presence records of the conference, asked of CHASE now (participant care); null while no CHASE is linked.
   */
  chasePresence: (p: {
    conferenceId: ID
  }) => ChasePresence | null,
  /**
   * Every nation seated in any of a conference's committees, each once. NOT_FOUND for a conference the caller may not read.
   */
  getAllConferenceNations: (p: {
    conferenceId: ID
  }) => Nation[],
  /**
   * What a conference's feature switches need outside its own settings: an agenda item for the paper submission, a calendar day for the calendar, a published sidebar for the guide. `updateConference` refuses switching one on without it (CONFLICT). `editConferenceContent` in the conference (FORBIDDEN otherwise).
   */
  conferenceFeatureContent: (p: {
    conferenceId: ID
  }) => ConferenceFeatureContent,
  /**
   * Looks a scanned code up for the entrance scanner: a digital nametag's signed code, which has to be genuine, current and of this conference (INVALID_INPUT otherwise), or a user id - a printed nametag's barcode, or a person picked by hand. Any team member may use it, which the scanner is for (FORBIDDEN for anybody else), so it answers with this fixed set of fields instead of letting the caller read the participant's user and status rows, which only participant care may - and only for people with a part in the conference; anybody else is "not found". With a session it also tells whether the person picked one of the survey options the session expects; the titles come along, since the team members working the scanner may not read the survey itself. The check itself is made here: `issues`, `checkPassed` and `mayRecordAnyway` are what the scanner shows and acts on.
   */
  scanLookup: (p: {
    conferenceId: ID,
    /**
     * The scanned code: a nametag's signed code (or its link), or a user id.
     */
    code: String,
    /**
     * The scanner session the code was scanned in, whose expected survey options are checked; one of another conference is refused with INVALID_INPUT.
     */
    sessionId?: ID | null | undefined,
    /**
     * Whether the lookup is for a scan about to be recorded, which an earlier scan of the person in the session leaves open (`alreadyScanned`).
     */
    asScan?: Boolean | null | undefined
  }) => ScanLookupResult,
  /**
   * The conference series (MUN-SH, MUNBW) by name: guide pages shared beyond one conference reach the conferences of a series.
   */
  conferenceSeriesList: () => ConferenceSeries[],
  /**
   * Flags, by user id, participants whose age does not fit the role they registered for, plus those whose account data no longer satisfies the registration form. The same findings keep a delegation or single participant from sending their application (`applicationBlockers`); for supervisors they keep them from confirming they attend in person.
   */
  conferencePlausibility: (p: {
    conferenceId: ID
  }) => PlausibilityResult,
  /**
   * What would keep the caller from signing up to the conference as a supervisor attending in person (`createConferenceSupervisor`): their profile and `supervisorMinAge`. Empty when nothing does; signing up as not attending is open either way.
   */
  mySupervisorSignupBlockers: (p: {
    conferenceId: ID
  }) => ApplicationBlocker[],
  /**
   * Whether a person's age on the first conference day fits the conference's range for taking part as `role`, for participant care (`myAgeNotice` for one's own); null when it does or no birthday is known.
   */
  ageNotice: (p: {
    conferenceId: ID,
    userId: ID,
    role: AgeRole
  }) => AgeNotice | null,
  /**
   * Whether the caller's age on the first conference day fits the conference's range for taking part as `role`; null when it does or no birthday is known. Registering is not refused by age, but a participant's application cannot be sent with an age outside the range (`applicationBlockers`).
   */
  myAgeNotice: (p: {
    conferenceId: ID,
    role: AgeRole
  }) => AgeNotice | null,
  /**
   * Whether supervisors may sign themselves up to the conference right now: in every stage until it is over. Readable by anyone, so the supervisor page can say so to someone who cannot read the conference; it tells nothing else about it. False for an unknown conference.
   */
  supervisorSignupOpen: (p: {
    conferenceId: ID
  }) => Boolean,
  /**
   * Shows whose supervision a participant is about to accept, before they connect. Like `previewDelegation`, the connection code is the authorisation, but the caller has to take part in the conference already (FORBIDDEN otherwise), so an arbitrary signed-in user cannot probe codes. A wrong code answers NOT_FOUND (ten in ten minutes: TOO_MANY_ATTEMPTS).
   */
  previewConferenceSupervisor: (p: {
    conferenceId: ID,
    connectionCode: String
  }) => PreviewConferenceSupervisor,
  /**
   * The World Bank figures of the country information for a country (ISO alpha-3), in display order. Served from a cache: a figure is at most a week old, or older while the World Bank does not answer. INVALID_INPUT for a code that names no country.
   */
  countryIndicators: (p: {
    alpha3Code: String
  }) => CountryIndicator[],
  /**
   * Every indicator of a topic group (governance, economy, society, climateSecurity) for the given countries (ISO alpha-3, at most 200): each country's figure, its rank in the world and in its UN regional group, and the medians. Public data, served from a cache. INVALID_INPUT for an unknown group or code.
   */
  countryComparison: (p: {
    group: CountryIndicatorGroup,
    alpha3Codes: String[]
  }) => CountryComparisonIndicator[],
  /**
   * What somebody sees after entering a delegation's entry code, before committing to join. Not ability-filtered: the caller is not a member yet, and knowing the code is the authorisation. A wrong code answers NOT_FOUND; ten of those in ten minutes answer TOO_MANY_ATTEMPTS.
   */
  previewDelegation: (p: {
    conferenceId: ID,
    entryCode: String
  }) => DelegationPreview,
  /**
   * The mails a person is owed in the conference right now, switched on or not, with how each went so far. Reminders count any time before their date: they can be sent early by hand. For participant care of the conference; FORBIDDEN otherwise.
   */
  personEmails: (p: {
    conferenceId: ID,
    userId: ID,
    /**
     * Ignored; a new value makes the client ask again after a change.
     */
    revision?: String | null | undefined
  }) => PersonEmail[],
  /**
   * How many mails of each kind the conference owes right now and has not sent, skipped or given up on: what sending them by hand would send. All kinds when `kinds` is left out; the team invitation, which never follows from state, is never counted.
   */
  openEmailCounts: (p: {
    conferenceId: ID,
    kinds?: EmailKindEnum[] | null | undefined,
    /**
     * Ignored; a new value makes the client ask again after a change.
     */
    revision?: String | null | undefined
  }) => OpenEmailCount[],
  /**
   * Sent, failed and skipped mails per kind, after the conference's log.
   */
  emailStats: (p: {
    conferenceId: ID,
    /**
     * Ignored; a new value makes the client ask again after a change.
     */
    revision?: Int | null | undefined
  }) => EmailKindStats[],
  /**
   * A mail of `kind` as it would look, addressed to the caller with made-up details: in `locale` (else the caller's), with the text being edited when `draft` is set (else what is stored), and with `footer` as the footer when given (else the stored one; empty for none).
   */
  emailPreview: (p: {
    conferenceId: ID,
    kind: EmailKindEnum,
    /**
     * Empty or left out: the caller's.
     */
    locale?: String | null | undefined,
    /**
     * Preview `subject`, `heading` and `body` instead of the stored text.
     */
    draft?: Boolean | null | undefined,
    subject?: String | null | undefined,
    heading?: String | null | undefined,
    body?: String | null | undefined,
    footer?: String | null | undefined
  }) => EmailPreview,
  /**
   * Whether the caller may manage this person's login from this conference.
   */
  canManageAccount: (p: {
    conferenceId: ID,
    userId: ID
  }) => Boolean,
  /**
   * What the identity provider holds of the person's login: password, second factors, linked logins, suspension and recent sign-ins (without addresses). Read from the provider on every call, not live; configured: false where the deployment has no Management API credentials. FORBIDDEN for an AI assistant and while impersonating; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation). CONFLICT when the provider cannot be read.
   */
  managedAccount: (p: {
    conferenceId: ID,
    userId: ID,
    /**
     * Ignored; a new value makes the client ask again after a change.
     */
    revision?: Int | null | undefined
  }) => ManagedAccount,
  /**
   * Paper progress as a game for the reviewers: every nation and non-state actor a delegation holds (once the assignment is released) is a flag of pieces, one per expected paper, unlocked when it is submitted and found once it is reviewed. Most complete first (found over total pieces), then most pieces found, then by name. The paper team only (FORBIDDEN otherwise).
   */
  flagCollection: (p: {
    conferenceId: ID
  }) => FlagCollectionData,
  /**
   * The published committee text of an agenda item (its guide page's published version) as Markdown, for judging its papers; null while nothing is published. `reviewPapers` or `editGuide` in its conference (NOT_FOUND otherwise).
   */
  agendaItemCommitteeText: (p: {
    agendaItemId: ID
  }) => AgendaItemCommitteeText | null,
  /**
   * The guide pages reaching a conference, drafts and published (their draft's or their published scope reaches it), by title. `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).
   */
  guideLibrary: (p: {
    conferenceId: ID
  }) => GuidePage[],
  /**
   * Download URLs of guide files (`file:<id>` in page texts), for the editor. `editGuide` in the conference (FORBIDDEN otherwise); ids that are no guide file are left out.
   */
  guideFileUrls: (p: {
    conferenceId: ID,
    fileIds: ID[]
  }) => GuideFileUrl[],
  /**
   * What publishing a page would do: the conferences it then reaches and stops reaching, and whether title, text or scope change. Show it before publishing. For whoever may change the page (NOT_FOUND otherwise).
   */
  guidePagePublishPreview: (p: {
    id: ID
  }) => GuidePagePublishPreview,
  /**
   * What an invitation letter to the person could say: the people it could name (supervised students or co-delegates ticked, their supervisors not), their addresses and the default language. FORBIDDEN without `manageParticipants`, NOT_FOUND for somebody without a part in the conference.
   */
  invitationLetterOptions: (p: {
    conferenceId: ID,
    userId: ID
  }) => InvitationLetterOptions,
  /**
   * The caller's guide of a conference: the sections and pages of its published sidebar that are for them. Null while they may not read it: participants once the conference published its guide and released the roles, supervisors all of it then, the team always (with previews).
   */
  myGuide: (p: {
    conferenceId: ID,
    /**
     * For the team: whose guide to show (with `committeeId` or `roleId`).
     */
    previewAs?: GuidePreviewAudience | null | undefined,
    committeeId?: ID | null | undefined,
    roleId?: ID | null | undefined,
    /**
     * For the team: the drafts of sidebar and pages instead of what is published.
     */
    draft?: Boolean | null | undefined
  }) => GuideView | null,
  /**
   * One page of the caller's guide (`myGuide`), with the previous and next one; `entryKey` picks one of several places of a page shared by sections. Null when the page is not in their guide.
   */
  guideReaderPage: (p: {
    conferenceId: ID,
    pageId: ID,
    entryKey?: String | null | undefined,
    /**
     * For the team: whose guide to show (with `committeeId` or `roleId`).
     */
    previewAs?: GuidePreviewAudience | null | undefined,
    committeeId?: ID | null | undefined,
    roleId?: ID | null | undefined,
    /**
     * For the team: the drafts of sidebar and pages instead of what is published.
     */
    draft?: Boolean | null | undefined
  }) => GuideReaderPage | null,
  /**
   * A conference's guide sidebar: the draft and what is published (`#lib/guide/outline`). Null before anybody wrote one. `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).
   */
  guideOutlineOf: (p: {
    conferenceId: ID
  }) => GuideOutline | null,
  /**
   * Who sees what of a conference's guide sidebar, as the workspace's visibility tab shows it: a row per section, per entry with its own audience and for the committee template, a cell per reader group (delegates, NA, each custom role, supervisors). `editGuide` in the conference (FORBIDDEN otherwise).
   */
  guideVisibility: (p: {
    conferenceId: ID,
    /**
     * The draft (default) or what is published.
     */
    draft?: Boolean | null | undefined
  }) => GuideVisibilityView,
  /**
   * The draft's committee template against the committees, as the workspace's committee tab shows it: a row per slot (agenda item pages one per agenda item number), each committee's page state or what is missing, and per committee how many of its own pages are published. `editGuide` in the conference (FORBIDDEN otherwise).
   */
  guideCommitteeMatrix: (p: {
    conferenceId: ID
  }) => GuideCommitteeMatrixView,
  /**
   * What "publish changes" would publish: the pages the draft sidebar uses (with the template, the committee and agenda item pages) that are not published as they stand, and whether the sidebar changed. `editGuide` in the conference (FORBIDDEN otherwise).
   */
  guidePendingChanges: (p: {
    conferenceId: ID
  }) => GuidePendingChanges,
  /**
   * The caller's notification settings: per conference they are on the team of and that is not over, what they can be told about by mail and Slack. Empty for somebody on no team; FORBIDDEN for an AI assistant.
   */
  myNotificationSettings: () => ConferenceNotificationSettings[],
  /**
   * When the caller is told (`NotificationSchedule`). FORBIDDEN for an AI assistant.
   */
  myNotificationSchedule: () => NotificationSchedule,
  /**
   * Whether the caller's account address is known in the Slack workspace a conference picked, which is how Slack messages find them; null while it has none. NOT_FOUND when they are not on that team.
   */
  mySlackConnection: (p: {
    conferenceId: ID
  }) => SlackConnection | null,
  /**
   * The Slack workspaces there are. For system admins; with `conferenceId` for that conference's project management, who pick one (FORBIDDEN otherwise).
   */
  slackWorkspaces: (p?: {
    conferenceId?: ID | null | undefined
  }) => SlackWorkspaceInfo[],
  /**
   * The Slack workspace a conference's team is told in, null while it has none. Project management only (FORBIDDEN otherwise).
   */
  conferenceSlackWorkspace: (p: {
    conferenceId: ID
  }) => SlackWorkspaceInfo | null,
  /**
   * The caller's webhooks, by name, in every conference the same. FORBIDDEN for an AI assistant.
   */
  myNotificationWebhooks: () => NotificationWebhook[],
  /**
   * Every agenda item of the conference with whether and how the caller follows it, the caller's committees first. FORBIDDEN without `reviewPapers` there and for an AI assistant, NOT_FOUND when the caller is not on its team.
   */
  myFollowableAgendaItems: (p: {
    conferenceId: ID
  }) => FollowableAgendaItem[],
  /**
   * How changes on the papers the caller reviewed reach them (`ReviewedPaperSetting`). FORBIDDEN for an AI assistant.
   */
  myReviewedPaperSetting: () => ReviewedPaperSetting,
  /**
   * Introduction papers are the ones with no agenda item - a non-state actor writes one per conference rather than one per topic. For the reviewer hub and the participants' paper view alike; the read ability decides which papers each of them gets. FORBIDDEN for anyone without a part in the conference.
   */
  findIntroductionPapers: (p: {
    conferenceId: ID
  }) => Paper[],
  /**
   * The submitted papers of the delegations with a member the caller supervises; empty for anyone else.
   */
  findSupervisedPapers: (p: {
    conferenceId: ID
  }) => Paper[],
  /**
   * The conference's submitted papers on an agenda item (`findIntroductionPapers` has the others), for the paper team and participants alike; the read ability decides which papers each of them gets. FORBIDDEN for anyone without a part in the conference.
   */
  findAgendaItemPapers: (p: {
    conferenceId: ID
  }) => Paper[],
  /**
   * Top ten reviewers of a conference, ranked by how often they got to a paper first, under anonymised names. For the paper team only (FORBIDDEN otherwise).
   */
  reviewerLeaderboard: (p: {
    conferenceId: ID
  }) => ReviewerStat[],
  /**
   * The caller's own review counts. Null rather than an error when they are not on the conference's paper team.
   */
  myReviewStats: (p: {
    conferenceId: ID
  }) => MyReviewStats | null,
  /**
   * The papers of a conference the caller sent a review on: first those waiting for a follow-up review (the authors handed in a version after the caller's last review and nobody has reviewed it yet), the longest waiting first, then the others, the most recently reviewed first. For the paper team only (FORBIDDEN otherwise).
   */
  myReviewedPapers: (p: {
    conferenceId: ID
  }) => ReviewedPaper[],
  /**
   * The paper a reviewer should pick up next for an agenda item: one an AI assistant drafted the caller's review for, then never-reviewed submissions, then revisions; the least recently touched within each. NOT_FOUND when none waits for a review. For the paper team only (FORBIDDEN otherwise).
   */
  findNextPaperToReview: (p: {
    agendaItemId: ID
  }) => Paper,
  /**
   * How helpful the authors found the conference's reviews: overall figures, the spread between reviewers (nobody named), and breakdowns by outcome, paper type and week. For the team (FORBIDDEN otherwise), like the rest of the statistics.
   */
  reviewFeedbackStatistics: (p: {
    conferenceId: ID
  }) => ReviewFeedbackStatistics,
  /**
   * Who else is working on a review: the other reviewers' drafts of the current version of a conference's papers (or of one paper), the earliest started first, so that two reviewers do not review the same paper. Times are cut to the full hour; the draft's text, verdict and whether an assistant wrote it are never told. Not live for every change of a draft: drafts coming and going and new paper versions refresh it. For whoever reviews the conference's papers (FORBIDDEN otherwise).
   */
  reviewDraftsInProgress: (p: {
    conferenceId: ID,
    /**
     * Only the drafts of this paper.
     */
    paperId?: ID | null | undefined
  }) => ReviewDraftInProgress[],
  /**
   * The caller's own review draft of a paper, null when there is none. Nobody reads another's draft.
   */
  myPaperReviewDraft: (p: {
    paperId: ID
  }) => PaperReviewDraft | null,
  /**
   * The caller's own review drafts of a conference's papers, newest first.
   */
  myPaperReviewDrafts: (p: {
    conferenceId: ID
  }) => PaperReviewDraft[],
  /**
   * The data exports of a person, the latest first. FORBIDDEN unless the caller is a system admin acting as themselves.
   */
  personalDataExports: (p: {
    userId: ID
  }) => PersonalDataExport[],
  /**
   * The caller's own snippets, by name. To an AI assistant only those the person lets AI assistants read (`aiReadable`), and only in a conference where they review papers.
   */
  myReviewerSnippets: () => ReviewerSnippet[],
  /**
   * The statistics dashboard of a conference, for any member of its team. Only aggregates: no figure names a person. Refused with FORBIDDEN for anybody else.
   */
  getConferenceStatistics: (p: {
    conferenceId: ID,
    /**
     * Which registrations the blocks that follow the filter count; ALL when left out.
     */
    filter?: StatsFilter | null | undefined
  }) => StatisticsResult,
  /**
   * One page of a team table (participants, waiting list, team, schools), searched, filtered, sorted and - within the group `query.path` names - grouped by the backend. Answers the rows' ids; the page reads them through the ordinary queries. Each table is for the team permission its page asks for (FORBIDDEN otherwise): participant care for all but the team, which is the team admins'. Columns the caller may not read of a row (a teammate's address) count as empty. Not live: the page asks again when the rows it shows change.
   */
  dataTablePage: (p: {
    /**
     * Which table: `participants`, `waitingList`, `teamMembers` or `schools`.
     */
    table: String,
    conferenceId: ID,
    /**
     * The filter tree, sorting and grouping, and the group asked for (`path`), as `#lib/dataGrid/stateSchema` describes them. Conditions, sorting and grouping on columns the table does not have count for nothing.
     */
    query: JSON,
    /**
     * Words that each have to occur in one of the searched columns.
     */
    search?: String | null | undefined,
    /**
     * Ignored; a new value makes the client ask again after the table's rows changed (the answers are not live, and the client's cache would answer the same arguments with the old ids).
     */
    revision?: String | null | undefined,
    /**
     * Rows per page, 1 to 1000.
     */
    limit: Int,
    /**
     * Rows to skip before the page.
     */
    offset: Int
  }) => DataTablePage,
  /**
   * The groups of the level below `query.path` of a grouped team table, with how many rows each holds, at most 1000; empty when the query groups no further. Who may ask is as for `dataTablePage`.
   */
  dataTableGroups: (p: {
    /**
     * Which table: `participants`, `waitingList`, `teamMembers` or `schools`.
     */
    table: String,
    conferenceId: ID,
    /**
     * The filter tree, sorting and grouping, and the group asked for (`path`), as `#lib/dataGrid/stateSchema` describes them. Conditions, sorting and grouping on columns the table does not have count for nothing.
     */
    query: JSON,
    /**
     * Words that each have to occur in one of the searched columns.
     */
    search?: String | null | undefined,
    /**
     * Ignored; a new value makes the client ask again after the table's rows changed (the answers are not live, and the client's cache would answer the same arguments with the old ids).
     */
    revision?: String | null | undefined
  }) => DataTableGroup[],
  /**
   * Schools matching what an applicant typed, the likeliest first, for picking one instead of typing it again.
   */
  searchSchools: (p: {
    search: String,
    /**
     * At most 50; 10 when left out.
     */
    limit?: Int | null | undefined
  }) => School[],
  /**
   * Whether the caller may change the school: participant care of a conference where someone names it as their own reads every school, but changes only those.
   */
  canUpdateSchool: (p: {
    id: ID
  }) => Boolean,
  /**
   * Per conference, how many people from the school registered, applied, got a seat and came, in every conference. NOT_FOUND unless the caller is participant care of any conference.
   */
  schoolMetrics: (p: {
    schoolId: ID
  }) => SchoolConferenceMetrics[],
  /**
   * The conferences the caller's AI assistant is about, newest first: those they are on the team of, every one for a system admin. Empty for somebody on no team; FORBIDDEN for an AI assistant (it has `whoami`).
   */
  myAiAssistantConferences: () => AiAssistantConference[],
  /**
   * The address AI assistants connect to (the MCP server), or null while it is not set up for this app. Each conference still switches assistants on for itself (`setConferenceMcpEnabled`).
   */
  mcpServerUrl: String | null,
  /**
   * The message service's terms as they stand, in the caller's locale.
   */
  messagingTerms: () => MessagingTerms,
  /**
   * The caller's scanner logins, which scanners deliver postal registration scans with over WebDAV, into every conference whose participants they manage.
   */
  myScanners: () => MyScanners,
  /**
   * The pages the caller's scanners delivered that could not be kept as anybody's scan (no code read, a code of another conference, a person not taking part, unreadable), so they see what went wrong. Each is removed after 30 days, or once dismissed.
   */
  myUnassignedScans: () => MyUnassignedScans,
  /**
   * The public keys signed codes are checked against, so a scanner checks them without asking the server and anybody can check a certificate. Open to anybody.
   */
  signedCodeKeys: () => SignedCodeKey[],
  /**
   * The assignments the seat planning works around. Answered here rather than through the delegations, since the content lead plans seats without reading the participants: all it learns is who blocks a seat, and how many members each assigned delegation has. Not live: the seat planning never changes assignments, so they only move when the assignment workflow runs elsewhere, and the page picks that up on its next load.
   */
  seatPlanningAssignments: (p: {
    conferenceId: ID
  }) => SeatPlanningAssignments,
  /**
   * How the seated participants split into the conference's nametag bins. Computed on request: it only moves when the assignment does, and the team reads it while handing out nametags. Participant care only (FORBIDDEN otherwise).
   */
  nametagBins: (p: {
    conferenceId: ID,
    /**
     * A count to preview before it is saved; left out uses the conference's setting.
     */
    binCount?: Int | null | undefined
  }) => NametagBin[],
  /**
   * The table the caller picks up their nametag at; `null` while they hold no visible seat. The seat stays hidden until the assignment is released, like everywhere else.
   */
  ownNametagTable: (p: {
    conferenceId: ID
  }) => OwnNametagTable | null,
  /**
   * The nations (named in the conference's language), non-state actors and roles sent to one bin, read when the team opens it. Participant care only (FORBIDDEN otherwise).
   */
  nametagBinGroups: (p: {
    conferenceId: ID,
    /**
     * The count the bins were split into.
     */
    binCount: Int,
    /**
     * The bin, from zero; one past the last has none.
     */
    index: Int
  }) => NametagBinGroup[],
  /**
   * A window of the sighting's deck: the conference's applied delegations (largest first), then its single participants, filtered and ordered here. With tens of thousands of applications the browser holds neither the deck nor its reviews, only the window around the card on top. Not live: a review drops the cached answer and the page asks again. Participant care only (FORBIDDEN otherwise).
   */
  sightingDeck: (p: {
    conferenceId: ID,
    /**
     * Only applications of this status: `all` (also when left out), `unrated`, `rated`, `flagged`, `disqualified` or `noted` (with a note).
     */
    status?: String | null | undefined,
    /**
     * Only applications with someone from this school.
     */
    schoolId?: ID | null | undefined,
    /**
     * Only applications with someone who named no school; not together with `schoolId` (INVALID_INPUT).
     */
    withoutSchool?: Boolean | null | undefined,
    /**
     * The card to put on top. One the filters hide leaves the card that took its place on top.
     */
    currentId?: ID | null | undefined,
    /**
     * The position to put on top instead; wins over `currentId`.
     */
    index?: Int | null | undefined,
    /**
     * Cards in the window, 1 to 200; 60 when left out.
     */
    size?: Int | null | undefined
  }) => SightingDeck,
  /**
   * The entries among `ids` that pass the filters, in deck order: the hits of a search, with their status. Participant care only (FORBIDDEN otherwise).
   */
  sightingEntries: (p: {
    conferenceId: ID,
    /**
     * Delegation and single participant ids, at most 100; those not under review in the conference are left out.
     */
    ids: ID[],
    /**
     * Only applications of this status: `all` (also when left out), `unrated`, `rated`, `flagged`, `disqualified` or `noted` (with a note).
     */
    status?: String | null | undefined,
    /**
     * Only applications with someone from this school.
     */
    schoolId?: ID | null | undefined,
    /**
     * Only applications with someone who named no school; not together with `schoolId` (INVALID_INPUT).
     */
    withoutSchool?: Boolean | null | undefined
  }) => SightingDeckEntry[],
  /**
   * The conference's applications under review whose codename or id contains the search, at most 50. Participant care only (FORBIDDEN otherwise).
   */
  sightingNameMatches: (p: {
    conferenceId: ID,
    /**
     * Text to look for; blank finds nothing.
     */
    search: String
  }) => SightingNameMatch[],
  /**
   * The schools to pick from in the school filter: a few matching a search, not all thousands, by name. Participant care only (FORBIDDEN otherwise).
   */
  sightingSchools: (p: {
    conferenceId: ID,
    /**
     * Text the school's name contains; every school when left out.
     */
    search?: String | null | undefined,
    /**
     * Schools to answer, 1 to 50; 20 when left out.
     */
    limit?: Int | null | undefined
  }) => SightingSchool[],
  /**
   * Tells the invite form what will happen to each address before anything is sent: already on the team, already invited, a known account that would be added directly, or a new one. For whoever may invite to the conference (manageTeam).
   */
  checkTeamInvitationEmails: (p: {
    conferenceId: ID,
    emails: String[]
  }) => EmailStatusResult[],
  /**
   * Whether the caller's name and birthday can only be changed by the team, as they are registered for a conference (`updateUser` refuses another value; a field still empty may be filled in). False for system admins and without a session.
   */
  ownIdentityLocked: Boolean,
  /**
   * Whether `updateUsersIdentityInfo` would let the caller correct this person, for showing the button.
   */
  canCorrectIdentity: (p: {
    userId: ID
  }) => Boolean,
  /**
   * Whether `startImpersonation` would let the caller act as this user, for showing the button.
   */
  canImpersonateUser: (p: {
    targetUserId: ID
  }) => Boolean,
  /**
   * Whether the caller is acting as somebody else, and if so who both are.
   */
  impersonationStatus: () => ImpersonationStatus
};

export type RegeneratedInvitation = {
  /**
   * The new plaintext token, for copy-to-clipboard.
   */
  token: String,
  expiresAt: DateTime
};

export type RegionalBaselineEnum = "UN_MEMBERS" | "HUMAN_RIGHTS_COUNCIL" | "ECOSOC" | "SECURITY_COUNCIL" | "MANUAL";

export type RegionalBaselineEnumWhereInputArgument = {
  eq?: RegionalBaselineEnum | null | undefined,
  ne?: RegionalBaselineEnum | null | undefined,
  in?: RegionalBaselineEnum[] | null | undefined,
  notIn?: RegionalBaselineEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: RegionalBaselineEnumWhereInputArgument[] | null | undefined,
  OR?: RegionalBaselineEnumWhereInputArgument[] | null | undefined,
  NOT?: RegionalBaselineEnumWhereInputArgument | null | undefined
};

export type Resolution = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  title: String,
  fileId: ID,
  conferenceId: ID,
  committeeId: ID | null,
  chasePaperId: String | null,
  chaseSnapshotId: String | null,
  /**
   * Get the file related to this resolution
   */
  file: (p?: {
    where?: StoredFileWhereInputArgument | null | undefined,
    orderBy?: StoredFileOrderInputArgument | null | undefined
  }) => StoredFile,
  /**
   * Get the conference related to this resolution
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the committee related to this resolution
   */
  committee: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined
  }) => Committee | null
};

export type ResolutionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  chasePaperId?: SortingParameter | null | undefined,
  chaseSnapshotId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ResolutionOrderInputArgument | null | undefined
};

/**
 * A column of resolution the search can look at
 */
export type ResolutionSearchFieldEnum = "id" | "title" | "fileId" | "conferenceId" | "committeeId" | "chasePaperId" | "chaseSnapshotId";

/**
 * Finds rows similar to `term`, closest first
 */
export type ResolutionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ResolutionSearchFieldEnum[] | null | undefined
};

export type ResolutionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  chasePaperId?: StringWhereInputArgument | null | undefined,
  chaseSnapshotId?: StringWhereInputArgument | null | undefined,
  file?: StoredFileWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  AND?: ResolutionWhereInputArgument[] | null | undefined,
  OR?: ResolutionWhereInputArgument[] | null | undefined,
  NOT?: ResolutionWhereInputArgument | null | undefined
};

export type ReviewDraftInProgress = {
  paperId: ID,
  reviewerId: ID,
  reviewerGivenName: String,
  reviewerFamilyName: String,
  /**
   * When the reviewer began the draft, cut to the full hour.
   */
  startedAt: DateTime,
  /**
   * When the draft was last changed, cut to the full hour.
   */
  lastChangedAt: DateTime
};

/**
 * Ratings grouped by one attribute: an outcome, a paper type or a week.
 */
export type ReviewFeedbackGroup = {
  /**
   * The outcome (paper status), the paper type, or the week (ISO date of its Monday).
   */
  label: String,
  /**
   * Ratings in the group.
   */
  count: Int,
  /**
   * Whether average and distribution are given: from `minCount` ratings of two reviewers or more on, and only while the hidden groups together cannot be worked out from the rest.
   */
  shown: Boolean,
  average: Float | null,
  /**
   * How many rated 1, 2, 3, 4 and 5.
   */
  distribution: Int[] | null
};

/**
 * How far the reviewers' feedback differs in helpfulness, without naming anybody: over reviewers with at least `minRatings` ratings, shown from `minReviewers` such reviewers on.
 */
export type ReviewFeedbackReviewerSpread = {
  minRatings: Int,
  minReviewers: Int,
  /**
   * Reviewers with at least `minRatings` ratings.
   */
  reviewers: Int,
  shown: Boolean,
  /**
   * Standard deviation of the reviewers' averages.
   */
  averageSpread: Float | null,
  lowestAverage: Float | null,
  highestAverage: Float | null,
  /**
   * How many reviewers' averages fall into each half point from 1 to 5 ([1, 1.5), [1.5, 2), …, [4.5, 5]).
   */
  averageHistogram: Int[] | null,
  /**
   * Share of the variance of the ratings that lies between reviewers (ICC(1), 0 to 1): near 0 the feedback is about equally helpful whoever wrote it.
   */
  reviewerEffect: Float | null
};

/**
 * How helpful the authors found the reviews of a conference: anonymous ratings (1-5) with optional tags. No figure names an author or a reviewer.
 */
export type ReviewFeedbackStatistics = {
  /**
   * Groups with fewer ratings show their size only.
   */
  minCount: Int,
  /**
   * Reviews with feedback (accepted or changes requested) an author could rate.
   */
  rateableReviews: Int,
  /**
   * Of `rateableReviews`, the ones rated: the response rate. `count` can be higher, ratings outlive deleted papers.
   */
  ratedReviews: Int,
  count: Int,
  /**
   * Whether the figures are given: from `minCount` ratings on.
   */
  shown: Boolean,
  average: Float | null,
  median: Float | null,
  standardDeviation: Float | null,
  lowerQuartile: Float | null,
  upperQuartile: Float | null,
  distribution: Int[] | null,
  /**
   * How often each tag was given, most first; empty while `shown` is false.
   */
  tags: () => ReviewFeedbackTagCount[],
  reviewerSpread: () => ReviewFeedbackReviewerSpread,
  byOutcome: () => ReviewFeedbackGroup[],
  byPaperType: () => ReviewFeedbackGroup[],
  byWeek: () => ReviewFeedbackGroup[]
};

/**
 * Why a review helped or not, as its author tagged it after rating it.
 */
export type ReviewFeedbackTag = "CLEAR" | "SPECIFIC" | "ACTIONABLE" | "ENCOURAGING" | "TOO_SHORT" | "HARD_TO_UNDERSTAND" | "TOO_HARSH";

export type ReviewFeedbackTagCount = {
  tag: ReviewFeedbackTag,
  count: Int
};

export type ReviewFeedbackTagEnum = "CLEAR" | "SPECIFIC" | "ACTIONABLE" | "ENCOURAGING" | "TOO_SHORT" | "HARD_TO_UNDERSTAND" | "TOO_HARSH";

export type ReviewHelpStatusEnum = "UNSPECIFIED" | "HELP_NEEDED" | "NO_HELP_WANTED";

export type ReviewHelpStatusEnumWhereInputArgument = {
  eq?: ReviewHelpStatusEnum | null | undefined,
  ne?: ReviewHelpStatusEnum | null | undefined,
  in?: ReviewHelpStatusEnum[] | null | undefined,
  notIn?: ReviewHelpStatusEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: ReviewHelpStatusEnumWhereInputArgument[] | null | undefined,
  OR?: ReviewHelpStatusEnumWhereInputArgument[] | null | undefined,
  NOT?: ReviewHelpStatusEnumWhereInputArgument | null | undefined
};

export type ReviewedPaper = {
  paperId: ID,
  /**
   * The status the caller's own last review of the paper gave.
   */
  myLastVerdict: PaperStatusEnum | null,
  myLastReviewedAt: DateTime,
  /**
   * When the authors handed in the newest version nobody has reviewed yet, after the caller's last review; null when the paper does not wait for a follow-up review.
   */
  waitingSince: DateTime | null
};

export type ReviewedPaperChannelEnum = "EMAIL" | "SLACK" | "WEBHOOK";

/**
 * How changes on the papers the caller reviewed reach them: right away by mail, on Slack and through a webhook, and in the summary. Without a choice of their own the defaults: mail and summary.
 */
export type ReviewedPaperSetting = {
  userId: ID,
  email: Boolean,
  slack: Boolean,
  digest: Boolean,
  /**
   * The webhook of the caller it calls, if any (`myNotificationWebhooks`).
   */
  webhookId: ID | null,
  /**
   * The caller is on the team of a conference not over with a role reviewing papers, so the choice reaches them.
   */
  applies: Boolean
};

export type ReviewerSnippet = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  name: String,
  content: JSON,
  userId: ID,
  aiReadable: Boolean,
  /**
   * Get the user related to this reviewerSnippet
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * The text as Markdown: paragraphs, **bold**, *italic*, lists, `> quotes`, line breaks as two spaces before the newline. `{{placeholders}}` stay as written, to be filled in where the snippet is used.
   */
  markdown: String
};

export type ReviewerSnippetOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  content?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  aiReadable?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: ReviewerSnippetOrderInputArgument | null | undefined
};

/**
 * A column of reviewerSnippet the search can look at
 */
export type ReviewerSnippetSearchFieldEnum = "id" | "name" | "userId";

/**
 * Finds rows similar to `term`, closest first
 */
export type ReviewerSnippetSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: ReviewerSnippetSearchFieldEnum[] | null | undefined
};

export type ReviewerSnippetWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  aiReadable?: BooleanWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  AND?: ReviewerSnippetWhereInputArgument[] | null | undefined,
  OR?: ReviewerSnippetWhereInputArgument[] | null | undefined,
  NOT?: ReviewerSnippetWhereInputArgument | null | undefined
};

export type ReviewerStat = {
  anonymizedName: String,
  firstReviews: Int,
  totalReviews: Int,
  isCurrentUser: Boolean
};

export type RoleApplication = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  roleId: ID,
  rank: Int,
  delegationId: ID,
  /**
   * Get the delegation related to this roleApplication
   */
  delegation: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined
  }) => Delegation,
  /**
   * Get the role related to this roleApplication
   */
  role: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole
};

export type RoleApplicationOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  rank?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: RoleApplicationOrderInputArgument | null | undefined
};

/**
 * A column of roleApplication the search can look at
 */
export type RoleApplicationSearchFieldEnum = "id" | "roleId" | "delegationId";

/**
 * Finds rows similar to `term`, closest first
 */
export type RoleApplicationSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: RoleApplicationSearchFieldEnum[] | null | undefined
};

export type RoleApplicationWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  rank?: IntWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  role?: ConferenceRoleWhereInputArgument | null | undefined,
  AND?: RoleApplicationWhereInputArgument[] | null | undefined,
  OR?: RoleApplicationWhereInputArgument[] | null | undefined,
  NOT?: RoleApplicationWhereInputArgument | null | undefined
};

export type SavedPaperReviewDraft = {
  draftId: String,
  /**
   * The version of the paper the draft was written for.
   */
  paperVersion: Int,
  /**
   * Opens the paper with the draft in the reviewer's review editor.
   */
  link: String,
  /**
   * The quotes (`>` lines) that do not stand word for word in one paragraph of that version, so "Find in paper" will not find them. A warning: the draft is saved all the same.
   */
  unmatchedQuotes: String[]
};

/**
 * An open point the check finds for a scanned person, most important first. `teamMember`: a team member, shown but never scanned in; `notInConference`: no part in the conference as a participant; `paymentOpen`: the payment is not complete; `termsOpen`: the terms and conditions are not signed; `guardianConsentOpen`: a minor whose guardian consent is not in; `mediaConsentOpen`: the media consent is not signed, or what it allows is not set; `surveyOptionMissing`: none of the survey options the session expects was picked; `alreadyScanned`: the session holds a scan of the person already.
 */
export type ScanIssue = "teamMember" | "notInConference" | "paymentOpen" | "termsOpen" | "guardianConsentOpen" | "mediaConsentOpen" | "surveyOptionMissing" | "alreadyScanned";

/**
 * What the entrance scanner shows of a scanned person: who they are, what they are in the conference and what is still open. When nothing was found, every field but `found` is empty, false or PENDING.
 */
export type ScanLookupResult = {
  /**
   * Whether the code leads to somebody with a part in the conference.
   */
  found: Boolean,
  /**
   * The person's user id.
   */
  userId: String | null,
  /**
   * The person's given name.
   */
  givenName: String | null,
  /**
   * The person's family name.
   */
  familyName: String | null,
  /**
   * The calendar day as an ISO date.
   */
  birthday: String | null,
  /**
   * Whether the person takes part as a participant (delegate, single participant, supervisor or on the waiting list); not for the team.
   */
  inConference: Boolean,
  /**
   * Head delegate of their delegation.
   */
  isHeadDelegate: Boolean,
  /**
   * A supervisor in the conference.
   */
  isSupervisor: Boolean,
  /**
   * On the conference's team.
   */
  isTeamMember: Boolean,
  /**
   * On the waiting list of the conference.
   */
  isWaitingList: Boolean,
  /**
   * Their delegation's nation (alpha-2).
   */
  nationAlpha2Code: String | null,
  /**
   * Their delegation's nation (alpha-3).
   */
  nationAlpha3Code: String | null,
  /**
   * Their delegation's non-state actor.
   */
  nonStateActorName: String | null,
  /**
   * The non-state actor's icon (a Phosphor name).
   */
  nonStateActorIcon: String | null,
  /**
   * Their committee seat.
   */
  committeeAbbreviation: String | null,
  /**
   * A single participant's custom role.
   */
  singleRoleName: String | null,
  /**
   * The access card they carry; only told for a running session that hands out cards (`BADGE`).
   */
  accessCardId: String | null,
  /**
   * Whether their attendance has been recorded.
   */
  didAttend: Boolean,
  /**
   * Their payment.
   */
  paymentStatus: AdministrativeStatusEnum,
  /**
   * Their signed terms and conditions.
   */
  termsAndConditions: AdministrativeStatusEnum,
  /**
   * Their guardian's consent; only checked for minors.
   */
  guardianConsent: AdministrativeStatusEnum,
  /**
   * The titles of the survey options the session expects when the person picked none of them; empty when they did, or without a session expecting any.
   */
  missingSurveyOptions: String[],
  /**
   * What the check finds open for the person, most important first.
   */
  issues: ScanIssue[],
  /**
   * Whether the check finds nothing open.
   */
  checkPassed: Boolean,
  /**
   * Whether a scan of the person can be recorded despite the open points: never for the team, somebody outside the conference or a repeated scan.
   */
  mayRecordAnyway: Boolean
};

export type ScanTaskKindEnum = "SPLIT" | "PAGE" | "FINISH";

/**
 * One of the caller's logins for their scanners. Its password is never answered again.
 */
export type ScannerAccess = {
  id: ID,
  name: String,
  username: String,
  lastUsedAt: DateTime | null,
  /**
   * From then on it delivers nothing until it is renewed.
   */
  expiresAt: DateTime
};

export type School = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  name: String,
  street: String | null,
  apartment: String | null,
  zip: String | null,
  city: String | null,
  region: String | null,
  country: String | null,
  isForeignSchool: Boolean,
  website: String | null,
  contactName: String | null,
  contactEmail: String | null,
  contactPhone: String | null,
  notes: String | null,
  /**
   * Get the waitingListEntries related to this school
   */
  waitingListEntries: (p?: {
    where?: WaitingListEntryWhereInputArgument | null | undefined,
    orderBy?: WaitingListEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: WaitingListEntrySearchInputArgument | null | undefined
  }) => WaitingListEntry[],
  /**
   * Get the participants related to this school
   */
  participants: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceParticipantSearchInputArgument | null | undefined
  }) => ConferenceParticipant[],
  /**
   * In how many conferences people naming this school as their own actually got a seat. Null unless the caller is participant care of any conference (or a system admin), who read the school's history.
   */
  conferenceParticipationsCount: Int | null
};

/**
 * The people of one school who applied, delegation members and single participants.
 */
export type SchoolApplicants = {
  school: () => CollectiveGroupSchool,
  members: () => CollectiveGroupMember[],
  singleParticipantIds: ID[],
  /**
   * Delegation members and single participants together.
   */
  size: Int
};

/**
 * How many people from one school took part in one conference, step by step.
 */
export type SchoolConferenceMetrics = {
  conferenceId: ID,
  conferenceTitle: String,
  startConference: DateTime,
  delegations: Int,
  /**
   * Delegation members and single participants
   */
  participants: Int,
  applied: Int,
  /**
   * Participants holding a role
   */
  seated: Int,
  attended: Int,
  supervisors: Int,
  waitingList: Int,
  /**
   * Waiting list entries that were given a seat
   */
  fromWaitingList: Int
};

export type SchoolOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  street?: SortingParameter | null | undefined,
  apartment?: SortingParameter | null | undefined,
  zip?: SortingParameter | null | undefined,
  city?: SortingParameter | null | undefined,
  region?: SortingParameter | null | undefined,
  country?: SortingParameter | null | undefined,
  isForeignSchool?: SortingParameter | null | undefined,
  website?: SortingParameter | null | undefined,
  contactName?: SortingParameter | null | undefined,
  contactEmail?: SortingParameter | null | undefined,
  contactPhone?: SortingParameter | null | undefined,
  notes?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SchoolOrderInputArgument | null | undefined
};

/**
 * A column of school the search can look at
 */
export type SchoolSearchFieldEnum = "id" | "name" | "city";

/**
 * Finds rows similar to `term`, closest first
 */
export type SchoolSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SchoolSearchFieldEnum[] | null | undefined
};

export type SchoolSuggestion = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  key: String,
  similarity: Float,
  dismissed: Boolean,
  conferenceId: ID,
  /**
   * Get the conference related to this schoolSuggestion
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the variants related to this schoolSuggestion
   */
  variants: (p?: {
    where?: SchoolSuggestionVariantWhereInputArgument | null | undefined,
    orderBy?: SchoolSuggestionVariantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SchoolSuggestionVariantSearchInputArgument | null | undefined
  }) => SchoolSuggestionVariant[]
};

export type SchoolSuggestionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  key?: SortingParameter | null | undefined,
  similarity?: SortingParameter | null | undefined,
  dismissed?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SchoolSuggestionOrderInputArgument | null | undefined
};

/**
 * A column of schoolSuggestion the search can look at
 */
export type SchoolSuggestionSearchFieldEnum = "id" | "key" | "conferenceId";

/**
 * Finds rows similar to `term`, closest first
 */
export type SchoolSuggestionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SchoolSuggestionSearchFieldEnum[] | null | undefined
};

export type SchoolSuggestionVariant = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  schoolId: ID,
  sumParticipants: Int,
  suggestionId: ID,
  /**
   * Get the suggestion related to this schoolSuggestionVariant
   */
  suggestion: (p?: {
    where?: SchoolSuggestionWhereInputArgument | null | undefined,
    orderBy?: SchoolSuggestionOrderInputArgument | null | undefined
  }) => SchoolSuggestion,
  /**
   * Get the school related to this schoolSuggestionVariant
   */
  school: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined
  }) => School
};

export type SchoolSuggestionVariantOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  schoolId?: SortingParameter | null | undefined,
  sumParticipants?: SortingParameter | null | undefined,
  suggestionId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SchoolSuggestionVariantOrderInputArgument | null | undefined
};

/**
 * A column of schoolSuggestionVariant the search can look at
 */
export type SchoolSuggestionVariantSearchFieldEnum = "id" | "schoolId" | "suggestionId";

/**
 * Finds rows similar to `term`, closest first
 */
export type SchoolSuggestionVariantSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SchoolSuggestionVariantSearchFieldEnum[] | null | undefined
};

export type SchoolSuggestionVariantWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  schoolId?: IDWhereInputArgument | null | undefined,
  sumParticipants?: IntWhereInputArgument | null | undefined,
  suggestionId?: IDWhereInputArgument | null | undefined,
  suggestion?: SchoolSuggestionWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  AND?: SchoolSuggestionVariantWhereInputArgument[] | null | undefined,
  OR?: SchoolSuggestionVariantWhereInputArgument[] | null | undefined,
  NOT?: SchoolSuggestionVariantWhereInputArgument | null | undefined
};

export type SchoolSuggestionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  key?: StringWhereInputArgument | null | undefined,
  similarity?: FloatWhereInputArgument | null | undefined,
  dismissed?: BooleanWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  variants?: SchoolSuggestionVariantWhereInputArgument | null | undefined,
  AND?: SchoolSuggestionWhereInputArgument[] | null | undefined,
  OR?: SchoolSuggestionWhereInputArgument[] | null | undefined,
  NOT?: SchoolSuggestionWhereInputArgument | null | undefined
};

export type SchoolWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  street?: StringWhereInputArgument | null | undefined,
  apartment?: StringWhereInputArgument | null | undefined,
  zip?: StringWhereInputArgument | null | undefined,
  city?: StringWhereInputArgument | null | undefined,
  region?: StringWhereInputArgument | null | undefined,
  country?: StringWhereInputArgument | null | undefined,
  isForeignSchool?: BooleanWhereInputArgument | null | undefined,
  website?: StringWhereInputArgument | null | undefined,
  contactName?: StringWhereInputArgument | null | undefined,
  contactEmail?: StringWhereInputArgument | null | undefined,
  contactPhone?: StringWhereInputArgument | null | undefined,
  notes?: StringWhereInputArgument | null | undefined,
  waitingListEntries?: WaitingListEntryWhereInputArgument | null | undefined,
  participants?: ConferenceParticipantWhereInputArgument | null | undefined,
  AND?: SchoolWhereInputArgument[] | null | undefined,
  OR?: SchoolWhereInputArgument[] | null | undefined,
  NOT?: SchoolWhereInputArgument | null | undefined
};

export type SearchHistory = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  userId: String,
  conferenceId: String,
  originId: String,
  resultId: String,
  label: String
};

export type SearchHistoryOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  originId?: SortingParameter | null | undefined,
  resultId?: SortingParameter | null | undefined,
  label?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SearchHistoryOrderInputArgument | null | undefined
};

/**
 * A column of searchHistory the search can look at
 */
export type SearchHistorySearchFieldEnum = "id" | "userId" | "conferenceId" | "originId" | "resultId" | "label";

/**
 * Finds rows similar to `term`, closest first
 */
export type SearchHistorySearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SearchHistorySearchFieldEnum[] | null | undefined
};

export type SearchHistoryWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  userId?: StringWhereInputArgument | null | undefined,
  conferenceId?: StringWhereInputArgument | null | undefined,
  originId?: StringWhereInputArgument | null | undefined,
  resultId?: StringWhereInputArgument | null | undefined,
  label?: StringWhereInputArgument | null | undefined,
  AND?: SearchHistoryWhereInputArgument[] | null | undefined,
  OR?: SearchHistoryWhereInputArgument[] | null | undefined,
  NOT?: SearchHistoryWhereInputArgument | null | undefined
};

export type SeatPlanningAssignedRole = {
  roleId: ID,
  /**
   * Set when the role is a nation.
   */
  nationAlpha3Code: String | null,
  memberCount: Int
};

/**
 * What the seat planning has to respect: committee seats taken by assigned delegates (locked cells) and the size of every delegation assigned to a role.
 */
export type SeatPlanningAssignments = {
  committeeSeats: () => SeatPlanningCommitteeSeat[],
  roles: () => SeatPlanningAssignedRole[]
};

export type SeatPlanningCommitteeSeat = {
  committeeId: ID,
  nationAlpha3Code: String,
  memberNames: String[]
};

export type SendPersonEmailResult = {
  sent: Boolean,
  /**
   * Why the mail service did not send it.
   */
  error: String | null
};

/**
 * A window of the sighting deck (after its filters) around the card on top, and what the navigation needs: the position, the totals and where the next unrated card lies past the window.
 */
export type SightingDeck = {
  /**
   * Applications in the deck after its filters.
   */
  total: Int,
  /**
   * The deck by status.
   */
  counts: () => SightingDeckCounts,
  /**
   * Applications of the whole conference rated or disqualified, whatever the filters.
   */
  overallRated: Int,
  /**
   * Applications under review in the whole conference.
   */
  overallTotal: Int,
  /**
   * The position of the card on top in the deck.
   */
  index: Int,
  /**
   * The position of the window's first card in the deck.
   */
  start: Int,
  /**
   * The cards of the window, in order.
   */
  entries: () => SightingDeckEntry[],
  /**
   * The card on top; null for an empty deck.
   */
  current: () => SightingDeckEntry | null,
  /**
   * The first unrated card after the window, or else the first unrated card of the deck.
   */
  unreviewedPastWindow: () => SightingDeckEntry | null
};

/**
 * The deck's applications (after its filters) by status.
 */
export type SightingDeckCounts = {
  /**
   * Rated applications.
   */
  rated: Int,
  /**
   * Flagged applications not rated yet.
   */
  flagged: Int,
  /**
   * Disqualified applications.
   */
  disqualified: Int,
  /**
   * Applications nobody has looked at yet.
   */
  unrated: Int
};

/**
 * One application under review: what the deck orders, filters and colours it by.
 */
export type SightingDeckEntry = {
  /**
   * `delegation` or `single` (a single participant).
   */
  kind: String,
  /**
   * The delegation's or single participant's id.
   */
  id: ID,
  /**
   * Its people's schools as one line, most common first; null when none named one.
   */
  school: String | null,
  /**
   * How many people the application is for.
   */
  size: Int,
  /**
   * How far the sighting has come with it: `unrated`, `flagged` (flagged but not rated), `rated` or `disqualified`.
   */
  status: String,
  /**
   * Marked as one that has to get a seat.
   */
  required: Boolean
};

/**
 * An application whose codename or id matched.
 */
export type SightingNameMatch = {
  /**
   * The delegation's or single participant's id.
   */
  id: ID
};

/**
 * A school of the people in the applications under review.
 */
export type SightingSchool = {
  /**
   * None for the people without a school.
   */
  schoolId: ID | null,
  /**
   * The school's name; empty for the people without one.
   */
  school: String,
  /**
   * The school's city.
   */
  city: String | null,
  /**
   * Applications with someone from the school.
   */
  applications: Int,
  /**
   * People in the applications from the school.
   */
  people: Int
};

/**
 * A signed code in the scanner safe alphabet; `signedCodeLink` (`#lib/signedCode/signedCode`) makes it the link a QR code shows.
 */
export type SignedCode = {
  code: String
};

/**
 * A public key signed codes are checked against.
 */
export type SignedCodeKey = {
  /**
   * The key id codes name in their `kid` header.
   */
  kid: Int,
  /**
   * The Ed25519 public key, raw and base64url.
   */
  publicKey: String
};

export type SingleParticipant = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceParticipantId: ID,
  applied: Boolean,
  motivation: String | null,
  experience: String | null,
  assignedRoleId: ID | null,
  /**
   * Get the school related to this singleParticipant
   */
  school: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined
  }) => School | null,
  /**
   * Get the assignedRole related to this singleParticipant
   */
  assignedRole: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null,
  /**
   * Get the conference related to this singleParticipant
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the participant related to this singleParticipant
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the user related to this singleParticipant
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the appliedForRoles related to this singleParticipant
   */
  appliedForRoles: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceRoleSearchInputArgument | null | undefined
  }) => ConferenceRole[],
  /**
   * Get the assignmentReview related to this singleParticipant
   */
  assignmentReview: (p?: {
    where?: AssignmentReviewWhereInputArgument | null | undefined,
    orderBy?: AssignmentReviewOrderInputArgument | null | undefined
  }) => AssignmentReview | null,
  /**
   * Get the supervisors related to this singleParticipant
   */
  supervisors: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSupervisorSearchInputArgument | null | undefined
  }) => ConferenceSupervisor[],
  /**
   * The people of the application the plausibility checks find something about (a profile the account form refuses, an age outside the conference's range for their role). Sending the application is refused while there are any, unless participant care sends it, who may override them; empty once it was sent.
   */
  applicationBlockers: () => ApplicationBlocker[]
};

export type SingleParticipantOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  applied?: SortingParameter | null | undefined,
  motivation?: SortingParameter | null | undefined,
  experience?: SortingParameter | null | undefined,
  assignedRoleId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SingleParticipantOrderInputArgument | null | undefined
};

/**
 * A column of singleParticipant the search can look at
 */
export type SingleParticipantSearchFieldEnum = "id" | "conferenceParticipantId" | "motivation" | "experience" | "assignedRoleId";

/**
 * Finds rows similar to `term`, closest first
 */
export type SingleParticipantSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SingleParticipantSearchFieldEnum[] | null | undefined
};

export type SingleParticipantWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  applied?: BooleanWhereInputArgument | null | undefined,
  motivation?: StringWhereInputArgument | null | undefined,
  experience?: StringWhereInputArgument | null | undefined,
  assignedRoleId?: IDWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  assignedRole?: ConferenceRoleWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  appliedForRoles?: ConferenceRoleWhereInputArgument | null | undefined,
  assignmentReview?: AssignmentReviewWhereInputArgument | null | undefined,
  supervisors?: ConferenceSupervisorWhereInputArgument | null | undefined,
  AND?: SingleParticipantWhereInputArgument[] | null | undefined,
  OR?: SingleParticipantWhereInputArgument[] | null | undefined,
  NOT?: SingleParticipantWhereInputArgument | null | undefined
};

/**
 * How somebody is known in a Slack workspace: `CONNECTED` when their account's address is a member's there, `NOT_FOUND` when it is nobody's, `UNAVAILABLE` when Slack could not be asked.
 */
export type SlackConnection = "CONNECTED" | "NOT_FOUND" | "UNAVAILABLE";

/**
 * A Slack workspace the app can write into. Its bot token is never answered.
 */
export type SlackWorkspaceInfo = {
  id: ID,
  /**
   * What the app calls it.
   */
  name: String,
  /**
   * Slack's own name of the workspace.
   */
  slackTeamName: String,
  /**
   * How many conferences picked it; for system admins.
   */
  conferenceCount: Int | null
};

export type SortingParameter = "asc" | "desc";

/**
 * A count of a breakdown the whole team reads, withheld where it could point at a person.
 */
export type StatisticsMaskedCount = {
  /**
   * The count; null when it is withheld.
   */
  count: Int | null,
  /**
   * Withheld because it is one to four. False for a withheld count means it is withheld so a small one beside it cannot be worked out from the total.
   */
  fewerThanFive: Boolean
};

/**
 * What participants wrote to a committee's chairs and consultants.
 */
export type StatisticsMessageCommitteeInbox = {
  committeeId: String,
  name: String,
  abbreviation: String,
  chairs: () => StatisticsMaskedCount,
  consultants: () => StatisticsMaskedCount
};

/**
 * Participants' messages on one day of the conference's time zone. Days without messages are listed too.
 */
export type StatisticsMessageDay = {
  /**
   * The day.
   */
  date: Date,
  /**
   * To the team.
   */
  team: Int,
  /**
   * Between two participants.
   */
  direct: Int,
  /**
   * In groups of any kind.
   */
  groups: Int
};

/**
 * Direct messages from the people of one place to those of another (or the same: a loop).
 */
export type StatisticsMessageEdge = {
  /**
   * The writers' node key.
   */
  from: String,
  /**
   * The readers' node key.
   */
  to: String,
  messages: Int
};

/**
 * Participants' messages in one hour of one weekday, in the conference's time zone.
 */
export type StatisticsMessageHour = {
  /**
   * 1 Monday to 7 Sunday.
   */
  weekday: Int,
  /**
   * 0 to 23.
   */
  hour: Int,
  messages: Int
};

/**
 * What participants wrote to each kind of team inbox. Counts of one to four are withheld.
 */
export type StatisticsMessageInboxes = {
  participantCare: () => StatisticsMaskedCount,
  /**
   * Every committee together.
   */
  chairs: () => StatisticsMaskedCount,
  /**
   * Every committee together.
   */
  consultants: () => StatisticsMaskedCount,
  /**
   * All of them together and each alone, never split by person.
   */
  trustedPersons: () => StatisticsMaskedCount,
  /**
   * Every custom role together.
   */
  roleSupport: () => StatisticsMaskedCount
};

/**
 * Direct messages between the places people are seated in, with exact counts.
 */
export type StatisticsMessageNetwork = {
  nodes: () => StatisticsMessageNode[],
  /**
   * Most messages first.
   */
  edges: () => StatisticsMessageEdge[]
};

/**
 * A place of the direct messages network.
 */
export type StatisticsMessageNode = {
  /**
   * COMMITTEE:<id>, ROLE:<id> or OTHER; edges name it.
   */
  key: String,
  kind: StatisticsMessageNodeKind,
  /**
   * Null for OTHER.
   */
  name: String | null,
  abbreviation: String | null,
  /**
   * A custom role's icon.
   */
  icon: String | null,
  /**
   * Direct messages its people wrote.
   */
  sent: Int,
  /**
   * Direct messages its people got.
   */
  received: Int
};

/**
 * COMMITTEE: the delegates seated in a committee; ROLE: the single participants holding a custom role; OTHER: delegates seated without a committee, and people without a seat any more.
 */
export type StatisticsMessageNodeKind = "COMMITTEE" | "ROLE" | "OTHER";

/**
 * The seated participants (a role, released) and how many of them wrote at least once.
 */
export type StatisticsMessageReach = {
  /**
   * Every seated participant, the whole the others are part of.
   */
  seated: Int,
  /**
   * Wrote anywhere.
   */
  wroteAny: Int,
  /**
   * Wrote to a team inbox.
   */
  wroteTeam: Int,
  /**
   * Wrote to another participant.
   */
  wroteDirect: Int,
  /**
   * Wrote in their delegation group.
   */
  wroteDelegationGroup: Int,
  /**
   * Wrote in a committee group.
   */
  wroteCommitteeGroup: Int,
  /**
   * Wrote in a custom role group.
   */
  wroteRoleGroup: Int
};

/**
 * How the team inboxes answer, all of them together. A question is a participant's message that opens a chat or follows a team message; the team's next message answers it.
 */
export type StatisticsMessageResponses = {
  /**
   * Questions the team answered.
   */
  answered: Int,
  /**
   * Questions without an answer yet.
   */
  unanswered: Int,
  /**
   * Median minutes until the answer; null before the first answer.
   */
  medianMinutes: Int | null,
  /**
   * Team chats whose last message is the participant's and that are not archived.
   */
  waiting: Int,
  /**
   * Team chats an inbox put into its archive.
   */
  archived: Int
};

/**
 * Chats with at least one message by a participant, per kind of chat.
 */
export type StatisticsMessagesPerKindChats = {
  /**
   * With a team inbox (every inbox, the trusted persons too).
   */
  team: Int,
  /**
   * Between two participants.
   */
  direct: Int,
  /**
   * In delegation groups.
   */
  delegationGroups: Int,
  /**
   * In committee groups.
   */
  committeeGroups: Int,
  /**
   * In custom role groups.
   */
  roleGroups: Int,
  /**
   * All of them.
   */
  total: Int
};

/**
 * Messages participants wrote, per kind of chat.
 */
export type StatisticsMessagesPerKindMessages = {
  /**
   * With a team inbox (every inbox, the trusted persons too).
   */
  team: Int,
  /**
   * Between two participants.
   */
  direct: Int,
  /**
   * In delegation groups.
   */
  delegationGroups: Int,
  /**
   * In committee groups.
   */
  committeeGroups: Int,
  /**
   * In custom role groups.
   */
  roleGroups: Int,
  /**
   * All of them.
   */
  total: Int
};

/**
 * A conference's statistics dashboard. Only the blocks the query selects are computed, those that share a view from the same rows.
 */
export type StatisticsResult = {
  /**
   * When the figures were last recomputed; they lag the data by up to that long. Null before the first refresh.
   */
  refreshedAt: DateTime | null,
  /**
   * Days until the conference and until the application deadline.
   */
  countdowns: () => StatisticsResultCountdowns,
  /**
   * The seats the conference offers, by kind of role. Live, not from the views; ignores the filter.
   */
  seats: () => StatisticsResultSeats,
  /**
   * How many registered and applied, in total and per kind of registration.
   */
  registered: () => StatisticsResultRegistered,
  /**
   * Ages at the end of the conference, of the registrations the filter selects.
   */
  age: () => StatisticsResultAge,
  /**
   * Food preferences, of the registrations the filter selects and of the team.
   */
  diet: () => StatisticsResultRegisteredParticipantDiet,
  /**
   * Genders, of the registrations the filter selects and of the team.
   */
  gender: () => StatisticsResultRegisteredParticipantGender,
  /**
   * Where the delegation members and single participants the filter selects live, by country and ZIP area.
   */
  addresses: () => StatisticsResultAddresses[],
  /**
   * Who got a role, among the applied registrations the filter selects.
   */
  roleBased: () => StatisticsResultRoleBased,
  /**
   * The nations and non-state actors delegations the filter selects wished for, most first wishes first. Roles nobody wished for are left out.
   */
  roleWishes: () => StatisticsResultRoleWishes[],
  /**
   * Every nation and non-state actor with its seats and the wishes for it of the delegations the filter selects, by rank. Sorted by seats, then least popular first.
   */
  rolePopularity: () => StatisticsResultRolePopularity[],
  /**
   * Seats and assigned seats per committee, by name. Ignores the filter.
   */
  committeeFillRates: () => StatisticsResultCommitteeFillRate[],
  /**
   * Running totals of the registrations the filter selects, one entry per day from the first registration to the last.
   */
  registrationTimeline: () => StatisticsResultRegistrationTimeline[],
  /**
   * The countries the delegation members and single participants the filter selects live in; people without an address are left out.
   */
  nationalityDistribution: () => StatisticsResultNationality[],
  /**
   * The schools of the delegation members and single participants the filter selects, most people first.
   */
  schoolStats: () => StatisticsResultSchool[],
  /**
   * The waiting list. Ignores the filter.
   */
  waitingList: () => StatisticsResultWaitingList,
  /**
   * The supervisors, accepted or not and attending or not. Ignores the filter.
   */
  supervisorStats: () => StatisticsResultSupervisorStats,
  /**
   * How far postal registration and payment are. Ignores the filter.
   */
  postalPaymentProgress: () => StatisticsResultPostalPaymentProgress,
  /**
   * Where the postal documents are: not sent, on their way, possibly lost, arrived. Current; ignores the filter.
   */
  postalShipments: () => StatisticsResultPostalShipments,
  /**
   * The money on its way: transfers said to be made and not received yet. Current; ignores the filter.
   */
  paymentTransfers: () => StatisticsResultPaymentTransfers,
  /**
   * The papers, by type, status and committee. Ignores the filter.
   */
  paperStats: () => StatisticsResultPaperStats,
  /**
   * What participants wrote in the chats: per kind of chat and inbox, over time, who wrote at all, how the team answers, and between which committees. Ignores the filter.
   */
  messages: () => StatisticsResultMessages
};

/**
 * Delegation members and single participants living in one area: a country and the first three digits of a ZIP code.
 */
export type StatisticsResultAddresses = {
  /**
   * People living in the area.
   */
  count: Int,
  /**
   * Country of the address (alpha-3); null for people without one.
   */
  country: String | null,
  /**
   * The first three digits of the ZIP code; the view groups by area, not by ZIP.
   */
  zipPrefix: String | null,
  /**
   * Centre of the area, or of the country when the area is unknown.
   */
  lat: Float | null,
  /**
   * Centre of the area, or of the country when the area is unknown.
   */
  lng: Float | null,
  /**
   * True when lat/lng are the centre of the country: no ZIP, or one without known coordinates.
   */
  atCountryCentre: Boolean | null
};

/**
 * Ages of delegation members and single participants at the end of the conference. People without a birthday are only counted in `overall.missingBirthdays`.
 */
export type StatisticsResultAge = {
  /**
   * Everybody together.
   */
  overall: () => StatisticsResultAgeOverall,
  /**
   * How many people have each age, youngest first.
   */
  distribution: () => StatisticsResultAgeDistributionEntry[],
  /**
   * Per category: delegations first, then the roles by name, then the rest.
   */
  byCategory: () => StatisticsResultAgeCategoryStats[],
  /**
   * Per committee of the nation delegates, by name.
   */
  byCommittee: () => StatisticsResultAgeCommitteeStats[]
};

/**
 * How many people of one age are in one category.
 */
export type StatisticsResultAgeCategoryBreakdown = {
  /**
   * The category, as in `StatisticsResultAgeCategoryStats`.
   */
  categoryId: String,
  /**
   * People of the age in the category.
   */
  count: Int
};

/**
 * The ages in one category: nation delegates, non-state actor delegates, delegation members without an assignment, single participants of one role, or single participants without a role.
 */
export type StatisticsResultAgeCategoryStats = {
  /**
   * `nationDelegates`, `nsaParticipants`, `unassignedDelegationMembers`, `unassigned` (single participants without a role) or `role_<roleId>`.
   */
  categoryId: String,
  /**
   * The role's name for a role's category, otherwise an English label.
   */
  categoryName: String,
  /**
   * Which kind of registration the category groups.
   */
  categoryType: StatisticsResultAgeCategoryType,
  /**
   * People in the category with a birthday.
   */
  count: Int,
  /**
   * Their average age; null when nobody has a birthday.
   */
  average: Float | null
};

/**
 * Which kind of registration an age category groups: members of delegations or single participants.
 */
export type StatisticsResultAgeCategoryType = "delegationMember" | "singleParticipant";

/**
 * The ages of the nation delegates seated in one committee.
 */
export type StatisticsResultAgeCommitteeStats = {
  /**
   * The committee's id.
   */
  committeeId: String,
  /**
   * The committee's name.
   */
  committeeName: String,
  /**
   * The committee's abbreviation.
   */
  abbreviation: String,
  /**
   * Delegates in the committee with a birthday.
   */
  count: Int,
  /**
   * Their average age; null when nobody has a birthday.
   */
  average: Float | null
};

/**
 * The people of one age.
 */
export type StatisticsResultAgeDistributionEntry = {
  /**
   * Age in whole years at the end of the conference.
   */
  age: Int,
  /**
   * People of that age.
   */
  count: Int,
  /**
   * The same people, split by category.
   */
  byCategory: () => StatisticsResultAgeCategoryBreakdown[]
};

/**
 * The ages of everybody the filter selects.
 */
export type StatisticsResultAgeOverall = {
  /**
   * Average age at the end of the conference; null when nobody has a birthday.
   */
  average: Float | null,
  /**
   * People with a birthday, whom the average covers.
   */
  total: Int,
  /**
   * People left out because they have no birthday.
   */
  missingBirthdays: Int
};

/**
 * One committee's seats and how many of them applied delegations' members hold. Ignores the filter.
 */
export type StatisticsResultCommitteeFillRate = {
  /**
   * The committee's id.
   */
  committeeId: ID,
  /**
   * The committee's name.
   */
  name: String,
  /**
   * The committee's abbreviation.
   */
  abbreviation: String,
  /**
   * Every seat of the committee, over all its nations.
   */
  totalSeats: Int,
  /**
   * The seats a delegation member is assigned to.
   */
  assignedSeats: Int,
  /**
   * `assignedSeats` of `totalSeats`, in whole percent; 0 without seats.
   */
  fillPercentage: Int
};

/**
 * Whole days left until the dates the team works towards.
 */
export type StatisticsResultCountdowns = {
  /**
   * Days until the conference starts; negative once it has.
   */
  daysUntilConference: Int,
  /**
   * Days until the application deadline; negative once it has passed.
   */
  daysUntilEndRegistration: Int
};

/**
 * What participants wrote in the conference's chats, hidden messages included, never a text or a person. Ignores the filter.
 */
export type StatisticsResultMessages = {
  /**
   * Messages per kind of chat, exact.
   */
  messages: () => StatisticsMessagesPerKindMessages,
  /**
   * Chats with at least one message by a participant, per kind of chat.
   */
  chats: () => StatisticsMessagesPerKindChats,
  inboxes: () => StatisticsMessageInboxes,
  /**
   * Every committee of the conference by abbreviation. Counts of one to four are withheld.
   */
  committeeInboxes: () => StatisticsMessageCommitteeInbox[],
  /**
   * One entry per day from the first message to the last.
   */
  timeline: () => StatisticsMessageDay[],
  /**
   * Only the weekday hours with messages.
   */
  hours: () => StatisticsMessageHour[],
  reach: () => StatisticsMessageReach,
  responses: () => StatisticsMessageResponses,
  network: () => StatisticsMessageNetwork
};

/**
 * Delegation members and single participants living in one country.
 */
export type StatisticsResultNationality = {
  /**
   * The country of their address (alpha-3).
   */
  country: String,
  /**
   * People living there.
   */
  count: Int
};

/**
 * The conference's papers.
 */
export type StatisticsResultPaperStats = {
  /**
   * Every paper.
   */
  total: Int,
  /**
   * Papers by type.
   */
  byType: () => StatisticsResultPapersByType,
  /**
   * Papers by status.
   */
  byStatus: () => StatisticsResultPapersByStatus,
  /**
   * Papers with at least one review.
   */
  withReviews: Int,
  /**
   * Papers without any review.
   */
  withoutReviews: Int,
  /**
   * Papers per committee of their agenda item; papers without an agenda item are left out.
   */
  byCommittee: () => StatisticsResultPapersByCommittee[]
};

/**
 * The papers written for one committee.
 */
export type StatisticsResultPapersByCommittee = {
  /**
   * The committee's id.
   */
  committeeId: String,
  /**
   * The committee's name.
   */
  name: String,
  /**
   * The committee's abbreviation.
   */
  abbreviation: String,
  /**
   * Papers for the committee.
   */
  count: Int
};

/**
 * Papers by the status of their review.
 */
export type StatisticsResultPapersByStatus = {
  /**
   * Papers not submitted yet.
   */
  draft: Int,
  /**
   * Papers submitted and waiting for a review.
   */
  submitted: Int,
  /**
   * Papers a reviewer sent back for changes.
   */
  changesRequested: Int,
  /**
   * Papers revised after a review and waiting for the next one.
   */
  revised: Int,
  /**
   * Papers accepted by a reviewer.
   */
  accepted: Int
};

/**
 * Papers by type.
 */
export type StatisticsResultPapersByType = {
  /**
   * Position papers.
   */
  positionPaper: Int,
  /**
   * Working papers.
   */
  workingPaper: Int,
  /**
   * Introduction papers.
   */
  introductionPaper: Int
};

/**
 * One day of the payment timeline.
 */
export type StatisticsResultPaymentTransferDay = {
  /**
   * The day (UTC).
   */
  date: Date,
  /**
   * The amount said to be transferred that day.
   */
  reported: Float,
  /**
   * The amount received that day.
   */
  received: Float
};

/**
 * The money on its way: payment references not given up, by whether the payer said they transferred and whether it was received. Current, not from the nightly views; ignores the filter.
 */
export type StatisticsResultPaymentTransfers = {
  /**
   * References said to be transferred, not received.
   */
  inTransitCount: Int,
  /**
   * Their amount.
   */
  inTransitAmount: Float,
  /**
   * The people they cover.
   */
  inTransitPeople: Int,
  /**
   * Of those, said to be transferred `overdueAfterDays` days ago or longer.
   */
  overdueCount: Int,
  /**
   * Their amount.
   */
  overdueAmount: Float,
  /**
   * After how many days a transfer counts as overdue.
   */
  overdueAfterDays: Int,
  /**
   * References nobody said they transferred yet.
   */
  unreportedCount: Int,
  /**
   * Their amount.
   */
  unreportedAmount: Float,
  /**
   * The amount of received references.
   */
  receivedAmount: Float,
  /**
   * The median days from the report to the receipt; null before any.
   */
  medianTransferDays: Float | null,
  /**
   * How many days received transfers took from the report.
   */
  transferDays: () => StatisticsResultTransitBucket[],
  /**
   * Amounts reported and received per day, the last six weeks.
   */
  timeline: () => StatisticsResultPaymentTransferDay[]
};

/**
 * Postal registration and payment of the people expected to complete them: delegation members and single participants with a role, and supervisors who attend.
 */
export type StatisticsResultPostalPaymentProgress = {
  /**
   * Everybody expected to complete them, the whole the other figures add up to.
   */
  maxParticipants: Int,
  /**
   * Expected people whose postal registration is complete.
   */
  postalDone: Int,
  /**
   * Expected people whose postal registration is neither complete nor faulty.
   */
  postalPending: Int,
  /**
   * Expected people whose postal registration has a problem.
   */
  postalProblem: Int,
  /**
   * `postalDone` of `maxParticipants`, in whole percent; 0 when nobody is expected.
   */
  postalPercentage: Int,
  /**
   * Expected people whose payment is complete.
   */
  paymentDone: Int,
  /**
   * Expected people whose payment is still open.
   */
  paymentPending: Int,
  /**
   * Expected people whose payment has a problem.
   */
  paymentProblem: Int,
  /**
   * `paymentDone` of `maxParticipants`, in whole percent; 0 when nobody is expected.
   */
  paymentPercentage: Int,
  /**
   * Expected people done with both.
   */
  bothComplete: Int,
  /**
   * Expected people done with the postal registration but not the payment.
   */
  postalOnlyComplete: Int,
  /**
   * Expected people done with the payment but not the postal registration.
   */
  paymentOnlyComplete: Int,
  /**
   * Expected people done with neither, including those nothing is recorded for.
   */
  neitherComplete: Int
};

/**
 * One day of the postal timeline.
 */
export type StatisticsResultPostalShipmentDay = {
  /**
   * The day (UTC).
   */
  date: Date,
  /**
   * Documents said to be put in the post that day.
   */
  sent: Int,
  /**
   * Documents that reached the team that day.
   */
  arrived: Int
};

/**
 * Where the postal documents of everybody who owes them are (delegation members, single participants, supervisors who attend), from what they or their supervisors said and what arrived. Current, not from the nightly views; ignores the filter.
 */
export type StatisticsResultPostalShipments = {
  /**
   * Everybody who owes documents.
   */
  expected: Int,
  /**
   * Nobody said they are sent, and nothing arrived.
   */
  notSent: Int,
  /**
   * Said to be sent, not arrived, within `lostAfterDays`.
   */
  inTransit: Int,
  /**
   * Said to be sent `lostAfterDays` days ago or longer, and not arrived.
   */
  possiblyLost: Int,
  /**
   * Something of them reached the team.
   */
  arrived: Int,
  /**
   * Arrived after somebody said they were sent.
   */
  arrivedAfterReport: Int,
  /**
   * Arrived without anybody saying so before.
   */
  arrivedWithoutReport: Int,
  /**
   * Said to be sent by a supervisor of the person.
   */
  reportedBySupervisor: Int,
  /**
   * The conference setting `postalLostAfterDays`.
   */
  lostAfterDays: Int,
  /**
   * The median days from the report to the arrival; null before any arrived.
   */
  medianTransitDays: Float | null,
  /**
   * How many days arrived documents took from the report.
   */
  transitDays: () => StatisticsResultTransitBucket[],
  /**
   * How many days documents not arrived yet have been on their way.
   */
  waitingDays: () => StatisticsResultTransitBucket[],
  /**
   * Sent and arrived per day, the last six weeks.
   */
  timeline: () => StatisticsResultPostalShipmentDay[]
};

/**
 * How many registered and applied. Everything but `supervisors` covers the whole conference, whatever the filter.
 */
export type StatisticsResultRegistered = {
  /**
   * Every registered delegation members and single participants, whether applied or not.
   */
  total: Int,
  /**
   * The delegation members and single participants that have sent their application.
   */
  applied: Int,
  /**
   * The delegation members and single participants that have not sent their application yet.
   */
  notApplied: Int,
  /**
   * The delegations.
   */
  delegations: () => StatisticsResultRegisteredDelegations,
  /**
   * The members of the delegations.
   */
  delegationMembers: () => StatisticsResultRegisteredDelegationMembers,
  /**
   * The single participants.
   */
  singleParticipants: () => StatisticsResultRegisteredSingleParticipants,
  /**
   * Supervisors the filter selects; a supervisor takes `applied` and the role from the people they supervise.
   */
  supervisors: Int
};

/**
 * Delegation members, counted by the application of their delegation.
 */
export type StatisticsResultRegisteredDelegationMembers = {
  /**
   * Every registered delegation members, whether applied or not.
   */
  total: Int,
  /**
   * The delegation members that have sent their application.
   */
  applied: Int,
  /**
   * The delegation members that have not sent their application yet.
   */
  notApplied: Int
};

/**
 * Delegations, counted as one each.
 */
export type StatisticsResultRegisteredDelegations = {
  /**
   * Every registered delegations, whether applied or not.
   */
  total: Int,
  /**
   * The delegations that have sent their application.
   */
  applied: Int,
  /**
   * The delegations that have not sent their application yet.
   */
  notApplied: Int
};

/**
 * Food preferences, for each kind of part in the conference.
 */
export type StatisticsResultRegisteredParticipantDiet = {
  /**
   * Single participants the filter selects.
   */
  singleParticipants: () => StatisticsResultRegisteredParticipantDietVariations,
  /**
   * Delegation members the filter selects.
   */
  delegationMembers: () => StatisticsResultRegisteredParticipantDietVariations,
  /**
   * Supervisors the filter selects who plan to attend.
   */
  supervisors: () => StatisticsResultRegisteredParticipantDietVariations,
  /**
   * The conference's team members, whatever the filter.
   */
  teamMembers: () => StatisticsResultRegisteredParticipantDietVariations
};

/**
 * People by the food preference in their profile; those without one are left out.
 */
export type StatisticsResultRegisteredParticipantDietVariations = {
  /**
   * People eating everything.
   */
  omnivore: Int,
  /**
   * People eating vegetarian.
   */
  vegetarian: Int,
  /**
   * People eating vegan.
   */
  vegan: Int
};

/**
 * Genders, for each kind of part in the conference.
 */
export type StatisticsResultRegisteredParticipantGender = {
  /**
   * Single participants the filter selects.
   */
  singleParticipants: () => StatisticsResultRegisteredParticipantGenderVariations,
  /**
   * Delegation members the filter selects.
   */
  delegationMembers: () => StatisticsResultRegisteredParticipantGenderVariations,
  /**
   * Supervisors the filter selects who plan to attend.
   */
  supervisors: () => StatisticsResultRegisteredParticipantGenderVariations,
  /**
   * The conference's team members, whatever the filter.
   */
  teamMembers: () => StatisticsResultRegisteredParticipantGenderVariations
};

/**
 * People by the gender in their profile; those without one are left out.
 */
export type StatisticsResultRegisteredParticipantGenderVariations = {
  /**
   * People stating male.
   */
  male: Int,
  /**
   * People stating female.
   */
  female: Int,
  /**
   * People stating diverse.
   */
  diverse: Int,
  /**
   * People who chose not to state one.
   */
  noStatement: Int
};

/**
 * Single participants, and the custom roles they wish for.
 */
export type StatisticsResultRegisteredSingleParticipants = {
  /**
   * Every registered single participants, whether applied or not.
   */
  total: Int,
  /**
   * The single participants that have sent their application.
   */
  applied: Int,
  /**
   * The single participants that have not sent their application yet.
   */
  notApplied: Int,
  /**
   * Every custom role of the conference, by name, with who wishes for it.
   */
  byRole: () => StatisticsResultRegisteredSingleParticipantsByRole[]
};

/**
 * Single participants who named one custom role among their wishes; someone naming several counts for each.
 */
export type StatisticsResultRegisteredSingleParticipantsByRole = {
  /**
   * The custom role's name.
   */
  role: String,
  /**
   * The role's icon (a Phosphor name without the `ph-` prefix), if it has one.
   */
  icon: String | null,
  /**
   * Every registered single participants wishing for the role, whether applied or not.
   */
  total: Int,
  /**
   * The single participants wishing for the role that have sent their application.
   */
  applied: Int,
  /**
   * The single participants wishing for the role that have not sent their application yet.
   */
  notApplied: Int
};

/**
 * The registrations up to and including one day, among those the filter selects. Days without registrations are listed too, so the days run without gaps.
 */
export type StatisticsResultRegistrationTimeline = {
  /**
   * The day (UTC).
   */
  date: Date,
  /**
   * Delegations created up to the day.
   */
  cumulativeDelegations: Int,
  /**
   * Members of the delegations created up to the day, as they are now.
   */
  cumulativeDelegationMembers: Int,
  /**
   * Single participants registered up to the day.
   */
  cumulativeSingleParticipants: Int,
  /**
   * Supervisors registered up to the day.
   */
  cumulativeSupervisors: Int
};

/**
 * Who got a role, among the applied registrations the filter selects. A side the filter excludes (with or without a role) is 0.
 */
export type StatisticsResultRoleBased = {
  /**
   * Members of applied delegations with a nation or a non-state actor.
   */
  delegationMembersWithRole: Int,
  /**
   * Members of applied delegations without a nation or non-state actor.
   */
  delegationMembersWithoutRole: Int,
  /**
   * Members of applied nation delegations seated in a committee. Ignores the filter: committee seats exist only for nations.
   */
  delegationMembersWithCommittee: Int,
  /**
   * Members of applied nation delegations not yet seated in a committee. Ignores the filter.
   */
  delegationMembersWithoutCommittee: Int,
  /**
   * Applied single participants with a custom role.
   */
  singleParticipantsWithRole: Int,
  /**
   * Applied single participants without a custom role.
   */
  singleParticipantsWithoutRole: Int,
  /**
   * Applied delegations with a nation or a non-state actor.
   */
  delegationsWithAssignment: Int,
  /**
   * Applied delegations without a nation or non-state actor.
   */
  delegationsWithoutAssignment: Int
};

/**
 * One nation or non-state actor, its seats and how many delegations the filter selects wished for it, by rank. Roles nobody wished for are listed with 0.
 */
export type StatisticsResultRolePopularity = {
  /**
   * The role's id.
   */
  roleId: ID,
  /**
   * NATION or NON_STATE_ACTOR.
   */
  kind: ConferenceRoleKindEnum,
  /**
   * A nation's ISO alpha-3 code; null for a non-state actor.
   */
  nationAlpha3Code: String | null,
  /**
   * A nation's ISO alpha-2 code, for its flag; null for a non-state actor.
   */
  nationAlpha2Code: String | null,
  /**
   * A non-state actor's name; null for a nation (the client translates its code).
   */
  name: String | null,
  /**
   * A non-state actor's abbreviation.
   */
  abbreviation: String | null,
  /**
   * A non-state actor's Phosphor icon name.
   */
  icon: String | null,
  /**
   * The people the role seats: a nation the seats of every committee it sits in, a non-state actor its seat amount. Read live, not from the views.
   */
  seats: Int,
  /**
   * Delegations that named the role among their wishes.
   */
  applications: Int,
  /**
   * Delegations that named the role as their first wish.
   */
  firstChoice: Int,
  /**
   * Delegations that named the role as their second wish.
   */
  secondChoice: Int,
  /**
   * Delegations that named the role as their third wish.
   */
  thirdChoice: Int,
  /**
   * Delegations that named the role fourth or later.
   */
  laterChoice: Int,
  /**
   * The sum over the wishes of 1 / rank: a first wish counts 1, a second 0.5, …
   */
  weightedPopularity: Float
};

/**
 * The delegations that put a role at one place of their wish list.
 */
export type StatisticsResultRoleWishRank = {
  /**
   * The wish's place in the delegation's list; 1 is the first wish.
   */
  rank: Int,
  /**
   * Delegations wishing for the role at this place.
   */
  count: Int,
  /**
   * Of them, the delegations that got the role.
   */
  granted: Int
};

/**
 * How often delegations the filter selects wished for one nation or non-state actor, by place in their wish list.
 */
export type StatisticsResultRoleWishes = {
  /**
   * The role's id.
   */
  roleId: ID,
  /**
   * Nation or non-state actor.
   */
  kind: ConferenceRoleKindEnum,
  /**
   * A nation's alpha-3 code; null for a non-state actor.
   */
  nationAlpha3Code: String | null,
  /**
   * A non-state actor's name; null for a nation.
   */
  name: String | null,
  /**
   * Delegations wishing for the role at any place.
   */
  total: Int,
  /**
   * Of them, the delegations that got the role.
   */
  granted: Int,
  /**
   * The wishes by place, first wishes first; places nobody chose are left out.
   */
  byRank: () => StatisticsResultRoleWishRank[]
};

/**
 * The people of one school.
 */
export type StatisticsResultSchool = {
  /**
   * The school's name; `Unknown` for people without one.
   */
  school: String,
  /**
   * Delegation members and single participants whose own school it is.
   */
  people: Int
};

/**
 * The seats the conference offers, by kind of role. Live, and the same whatever the filter. Supervisors hold no seat.
 */
export type StatisticsResultSeats = {
  /**
   * Every seat, of all kinds.
   */
  total: Int,
  /**
   * Nations seated in at least one committee; a nation seats `numOfSeatsPerDelegation` per committee.
   */
  nations: () => StatisticsResultSeatsOfKind,
  /**
   * Non-state actors; each seats its `seatAmount`.
   */
  nonStateActors: () => StatisticsResultSeatsOfKind,
  /**
   * Custom roles for single participants; each seats its `seatAmount`.
   */
  customRoles: () => StatisticsResultSeatsOfKind
};

/**
 * The roles of one kind and how many people they seat.
 */
export type StatisticsResultSeatsOfKind = {
  /**
   * How many roles of this kind there are.
   */
  roles: Int,
  /**
   * How many people they seat together.
   */
  seats: Int
};

/**
 * Supervisors, by whether one of the people they supervise got a role ("accepted") and whether they plan to attend.
 */
export type StatisticsResultSupervisorStats = {
  /**
   * Every supervisor.
   */
  total: Int,
  /**
   * Supervisors of whom someone they supervise got a role.
   */
  accepted: Int,
  /**
   * Supervisors of whom nobody they supervise got a role.
   */
  rejected: Int,
  /**
   * Supervisors who plan to attend.
   */
  plansAttendance: Int,
  /**
   * Supervisors who do not plan to attend.
   */
  doesNotPlanAttendance: Int,
  /**
   * Accepted supervisors who plan to attend.
   */
  acceptedAndPresent: Int,
  /**
   * Accepted supervisors who do not plan to attend.
   */
  acceptedAndNotPresent: Int,
  /**
   * Rejected supervisors who plan to attend.
   */
  rejectedAndPresent: Int,
  /**
   * Rejected supervisors who do not plan to attend.
   */
  rejectedAndNotPresent: Int
};

/**
 * How many took a span of whole days.
 */
export type StatisticsResultTransitBucket = {
  /**
   * The days, `0-2`, `3-5`, `6-9`, `10-14` or `15+`.
   */
  bucket: String,
  /**
   * How many took that long.
   */
  count: Int
};

/**
 * The conference's waiting list.
 */
export type StatisticsResultWaitingList = {
  /**
   * Every entry.
   */
  total: Int,
  /**
   * Entries the team has not hidden.
   */
  visible: Int,
  /**
   * Entries the team has hidden.
   */
  hidden: Int,
  /**
   * Entries that got a seat.
   */
  assigned: Int,
  /**
   * Entries still waiting for a seat.
   */
  unassigned: Int
};

/**
 * Which registrations the statistics count: ALL, the ones that have sent their application (APPLIED) or not yet (NOT_APPLIED), the applied ones with a role (APPLIED_WITH_ROLE: a nation, non-state actor or custom role) or without (APPLIED_WITHOUT_ROLE). Blocks about the operational state ignore it; their descriptions say so.
 */
export type StatsFilter = "ALL" | "APPLIED" | "NOT_APPLIED" | "APPLIED_WITH_ROLE" | "APPLIED_WITHOUT_ROLE";

export type StoredFile = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  key: String,
  purpose: String,
  mimeType: String,
  size: Int,
  fileName: String | null,
  uploadedById: String | null,
  /**
   * Get the imageOf related to this storedFile
   */
  imageOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the emblemOf related to this storedFile
   */
  emblemOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the logoOf related to this storedFile
   */
  logoOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the contractOf related to this storedFile
   */
  contractOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the guardianConsentOf related to this storedFile
   */
  guardianConsentOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the mediaConsentOf related to this storedFile
   */
  mediaConsentOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the termsAndConditionsOf related to this storedFile
   */
  termsAndConditionsOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the certificateOf related to this storedFile
   */
  certificateOf: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get the sitePlanOf related to this storedFile
   */
  sitePlanOf: (p?: {
    where?: PlaceWhereInputArgument | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined
  }) => Place[],
  /**
   * Get the resolutionOf related to this storedFile
   */
  resolutionOf: (p?: {
    where?: ResolutionWhereInputArgument | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined
  }) => Resolution[],
  /**
   * Get the announcementAttachmentOf related to this storedFile
   */
  announcementAttachmentOf: (p?: {
    where?: AnnouncementAttachmentWhereInputArgument | null | undefined,
    orderBy?: AnnouncementAttachmentOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AnnouncementAttachmentSearchInputArgument | null | undefined
  }) => AnnouncementAttachment[],
  /**
   * Get the postalScanOf related to this storedFile
   */
  postalScanOf: (p?: {
    where?: PostalScanWhereInputArgument | null | undefined,
    orderBy?: PostalScanOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PostalScanSearchInputArgument | null | undefined
  }) => PostalScan[],
  /**
   * Get the guidePageFileOf related to this storedFile
   */
  guidePageFileOf: (p?: {
    where?: GuidePageFileWhereInputArgument | null | undefined,
    orderBy?: GuidePageFileOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: GuidePageFileSearchInputArgument | null | undefined
  }) => GuidePageFile[],
  /**
   * The file straight from the bucket; the URL stays the same for hours, so it caches.
   */
  url: String,
  /**
   * Where the browser PUTs the file, with its `Content-Type`; valid for minutes. Null once the file has arrived.
   */
  uploadUrl: String | null
};

export type StoredFileOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  key?: SortingParameter | null | undefined,
  purpose?: SortingParameter | null | undefined,
  mimeType?: SortingParameter | null | undefined,
  size?: SortingParameter | null | undefined,
  fileName?: SortingParameter | null | undefined,
  uploadedById?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: StoredFileOrderInputArgument | null | undefined
};

/**
 * A column of storedFile the search can look at
 */
export type StoredFileSearchFieldEnum = "id" | "key" | "purpose" | "mimeType" | "fileName" | "uploadedById";

/**
 * Finds rows similar to `term`, closest first
 */
export type StoredFileSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: StoredFileSearchFieldEnum[] | null | undefined
};

export type StoredFileWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  key?: StringWhereInputArgument | null | undefined,
  purpose?: StringWhereInputArgument | null | undefined,
  mimeType?: StringWhereInputArgument | null | undefined,
  size?: IntWhereInputArgument | null | undefined,
  fileName?: StringWhereInputArgument | null | undefined,
  uploadedById?: StringWhereInputArgument | null | undefined,
  imageOf?: ConferenceWhereInputArgument | null | undefined,
  emblemOf?: ConferenceWhereInputArgument | null | undefined,
  logoOf?: ConferenceWhereInputArgument | null | undefined,
  contractOf?: ConferenceWhereInputArgument | null | undefined,
  guardianConsentOf?: ConferenceWhereInputArgument | null | undefined,
  mediaConsentOf?: ConferenceWhereInputArgument | null | undefined,
  termsAndConditionsOf?: ConferenceWhereInputArgument | null | undefined,
  certificateOf?: ConferenceWhereInputArgument | null | undefined,
  sitePlanOf?: PlaceWhereInputArgument | null | undefined,
  resolutionOf?: ResolutionWhereInputArgument | null | undefined,
  announcementAttachmentOf?: AnnouncementAttachmentWhereInputArgument | null | undefined,
  postalScanOf?: PostalScanWhereInputArgument | null | undefined,
  guidePageFileOf?: GuidePageFileWhereInputArgument | null | undefined,
  AND?: StoredFileWhereInputArgument[] | null | undefined,
  OR?: StoredFileWhereInputArgument[] | null | undefined,
  NOT?: StoredFileWhereInputArgument | null | undefined
};

export type StringArrayWhereInputArgument = {
  eq?: String[] | null | undefined,
  ne?: String[] | null | undefined,
  in?: String[][] | null | undefined,
  notIn?: String[][] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  arrayContains?: String[] | null | undefined,
  arrayContained?: String[] | null | undefined,
  arrayOverlaps?: String[] | null | undefined,
  AND?: StringArrayWhereInputArgument[] | null | undefined,
  OR?: StringArrayWhereInputArgument[] | null | undefined,
  NOT?: StringArrayWhereInputArgument | null | undefined
};

export type StringWhereInputArgument = {
  eq?: String | null | undefined,
  ne?: String | null | undefined,
  in?: String[] | null | undefined,
  notIn?: String[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  gt?: String | null | undefined,
  gte?: String | null | undefined,
  lt?: String | null | undefined,
  lte?: String | null | undefined,
  like?: String | null | undefined,
  ilike?: String | null | undefined,
  notLike?: String | null | undefined,
  notIlike?: String | null | undefined,
  AND?: StringWhereInputArgument[] | null | undefined,
  OR?: StringWhereInputArgument[] | null | undefined,
  NOT?: StringWhereInputArgument | null | undefined
};

export type Subscription = {
  /**
   * List all agreementDetails, again whenever they change
   */
  agreementDetails: (p?: {
    where?: AgreementDetailWhereInputArgument | null | undefined,
    orderBy?: AgreementDetailOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AgreementDetailSearchInputArgument | null | undefined
  }) => AgreementDetail[],
  /**
   * Get a single agreementDetail by its id, again whenever it changes
   */
  agreementDetail: (p: {
    id: ID
  }) => AgreementDetail,
  /**
   * List all announcements, again whenever they change
   */
  announcements: (p?: {
    where?: AnnouncementWhereInputArgument | null | undefined,
    orderBy?: AnnouncementOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AnnouncementSearchInputArgument | null | undefined
  }) => Announcement[],
  /**
   * Get a single announcement by its id, again whenever it changes
   */
  announcement: (p: {
    id: ID
  }) => Announcement,
  /**
   * List all assignmentReviews, again whenever they change
   */
  assignmentReviews: (p?: {
    where?: AssignmentReviewWhereInputArgument | null | undefined,
    orderBy?: AssignmentReviewOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentReviewSearchInputArgument | null | undefined
  }) => AssignmentReview[],
  /**
   * Get a single assignmentReview by its id, again whenever it changes
   */
  assignmentReview: (p: {
    id: ID
  }) => AssignmentReview,
  /**
   * List all assignmentUnits, again whenever they change
   */
  assignmentUnits: (p?: {
    where?: AssignmentUnitWhereInputArgument | null | undefined,
    orderBy?: AssignmentUnitOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentUnitSearchInputArgument | null | undefined
  }) => AssignmentUnit[],
  /**
   * Get a single assignmentUnit by its id, again whenever it changes
   */
  assignmentUnit: (p: {
    id: ID
  }) => AssignmentUnit,
  /**
   * List all assignmentSingleRoles, again whenever they change
   */
  assignmentSingleRoles: (p?: {
    where?: AssignmentSingleRoleWhereInputArgument | null | undefined,
    orderBy?: AssignmentSingleRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentSingleRoleSearchInputArgument | null | undefined
  }) => AssignmentSingleRole[],
  /**
   * Get a single assignmentSingleRole by its id, again whenever it changes
   */
  assignmentSingleRole: (p: {
    id: ID
  }) => AssignmentSingleRole,
  /**
   * List all assignmentWeights, again whenever they change
   */
  assignmentWeights: (p?: {
    where?: AssignmentWeightWhereInputArgument | null | undefined,
    orderBy?: AssignmentWeightOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AssignmentWeightSearchInputArgument | null | undefined
  }) => AssignmentWeight[],
  /**
   * Get a single assignmentWeight by its id, again whenever it changes
   */
  assignmentWeight: (p: {
    id: ID
  }) => AssignmentWeight,
  /**
   * List all attendanceEntries, again whenever they change
   */
  attendanceEntries: (p?: {
    where?: AttendanceEntryWhereInputArgument | null | undefined,
    orderBy?: AttendanceEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceEntrySearchInputArgument | null | undefined
  }) => AttendanceEntry[],
  /**
   * Get a single attendanceEntry by its id, again whenever it changes
   */
  attendanceEntry: (p: {
    id: ID
  }) => AttendanceEntry,
  /**
   * List all attendanceSessions, again whenever they change
   */
  attendanceSessions: (p?: {
    where?: AttendanceSessionWhereInputArgument | null | undefined,
    orderBy?: AttendanceSessionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceSessionSearchInputArgument | null | undefined
  }) => AttendanceSession[],
  /**
   * Get a single attendanceSession by its id, again whenever it changes
   */
  attendanceSession: (p: {
    id: ID
  }) => AttendanceSession,
  /**
   * List all bankTransfers, again whenever they change
   */
  bankTransfers: (p?: {
    where?: BankTransferWhereInputArgument | null | undefined,
    orderBy?: BankTransferOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: BankTransferSearchInputArgument | null | undefined
  }) => BankTransfer[],
  /**
   * Get a single bankTransfer by its id, again whenever it changes
   */
  bankTransfer: (p: {
    id: ID
  }) => BankTransfer,
  /**
   * List all calendarDays, again whenever they change
   */
  calendarDays: (p?: {
    where?: CalendarDayWhereInputArgument | null | undefined,
    orderBy?: CalendarDayOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarDaySearchInputArgument | null | undefined
  }) => CalendarDay[],
  /**
   * Get a single calendarDay by its id, again whenever it changes
   */
  calendarDay: (p: {
    id: ID
  }) => CalendarDay,
  /**
   * List all calendarEntries, again whenever they change
   */
  calendarEntries: (p?: {
    where?: CalendarEntryWhereInputArgument | null | undefined,
    orderBy?: CalendarEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarEntrySearchInputArgument | null | undefined
  }) => CalendarEntry[],
  /**
   * Get a single calendarEntry by its id, again whenever it changes
   */
  calendarEntry: (p: {
    id: ID
  }) => CalendarEntry,
  /**
   * List all calendarTracks, again whenever they change
   */
  calendarTracks: (p?: {
    where?: CalendarTrackWhereInputArgument | null | undefined,
    orderBy?: CalendarTrackOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarTrackSearchInputArgument | null | undefined
  }) => CalendarTrack[],
  /**
   * Get a single calendarTrack by its id, again whenever it changes
   */
  calendarTrack: (p: {
    id: ID
  }) => CalendarTrack,
  /**
   * List all committees, again whenever they change
   */
  committees: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined
  }) => Committee[],
  /**
   * Get a single committee by its id, again whenever it changes
   */
  committee: (p: {
    id: ID
  }) => Committee,
  /**
   * List all committeeAgendaItems, again whenever they change
   */
  committeeAgendaItems: (p?: {
    where?: CommitteeAgendaItemWhereInputArgument | null | undefined,
    orderBy?: CommitteeAgendaItemOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CommitteeAgendaItemSearchInputArgument | null | undefined
  }) => CommitteeAgendaItem[],
  /**
   * Get a single committeeAgendaItem by its id, again whenever it changes
   */
  committeeAgendaItem: (p: {
    id: ID
  }) => CommitteeAgendaItem,
  /**
   * List all chats, again whenever they change
   */
  chats: (p?: {
    where?: ChatWhereInputArgument | null | undefined,
    orderBy?: ChatOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatSearchInputArgument | null | undefined
  }) => Chat[],
  /**
   * Get a single chat by its id, again whenever it changes
   */
  chat: (p: {
    id: ID
  }) => Chat,
  /**
   * List all chatMessages, again whenever they change
   */
  chatMessages: (p?: {
    where?: ChatMessageWhereInputArgument | null | undefined,
    orderBy?: ChatMessageOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatMessageSearchInputArgument | null | undefined
  }) => ChatMessage[],
  /**
   * Get a single chatMessage by its id, again whenever it changes
   */
  chatMessage: (p: {
    id: ID
  }) => ChatMessage,
  /**
   * List all chatReports, again whenever they change
   */
  chatReports: (p?: {
    where?: ChatReportWhereInputArgument | null | undefined,
    orderBy?: ChatReportOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ChatReportSearchInputArgument | null | undefined
  }) => ChatReport[],
  /**
   * Get a single chatReport by its id, again whenever it changes
   */
  chatReport: (p: {
    id: ID
  }) => ChatReport,
  /**
   * List all instanceLinks, again whenever they change
   */
  instanceLinks: (p?: {
    where?: InstanceLinkWhereInputArgument | null | undefined,
    orderBy?: InstanceLinkOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: InstanceLinkSearchInputArgument | null | undefined
  }) => InstanceLink[],
  /**
   * Get a single instanceLink by its id, again whenever it changes
   */
  instanceLink: (p: {
    id: ID
  }) => InstanceLink,
  /**
   * List all nations, again whenever they change
   */
  nations: (p?: {
    where?: NationWhereInputArgument | null | undefined,
    orderBy?: NationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: NationSearchInputArgument | null | undefined
  }) => Nation[],
  /**
   * Get a single nation by its id, again whenever it changes
   */
  nation: (p: {
    alpha3Code: ID
  }) => Nation,
  /**
   * List all conferences, again whenever they change
   */
  conferences: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined
  }) => Conference[],
  /**
   * Get a single conference by its id, again whenever it changes
   */
  conference: (p: {
    id: ID
  }) => Conference,
  /**
   * List all conferenceParticipants, again whenever they change
   */
  conferenceParticipants: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceParticipantSearchInputArgument | null | undefined
  }) => ConferenceParticipant[],
  /**
   * Get a single conferenceParticipant by its id, again whenever it changes
   */
  conferenceParticipant: (p: {
    id: ID
  }) => ConferenceParticipant,
  /**
   * List all conferenceRoles, again whenever they change
   */
  conferenceRoles: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceRoleSearchInputArgument | null | undefined
  }) => ConferenceRole[],
  /**
   * Get a single conferenceRole by its id, again whenever it changes
   */
  conferenceRole: (p: {
    id: ID
  }) => ConferenceRole,
  /**
   * List all conferenceSupervisors, again whenever they change
   */
  conferenceSupervisors: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSupervisorSearchInputArgument | null | undefined
  }) => ConferenceSupervisor[],
  /**
   * Get a single conferenceSupervisor by its id, again whenever it changes
   */
  conferenceSupervisor: (p: {
    id: ID
  }) => ConferenceSupervisor,
  /**
   * List all delegations, again whenever they change
   */
  delegations: (p?: {
    where?: DelegationWhereInputArgument | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined
  }) => Delegation[],
  /**
   * Get a single delegation by its id, again whenever it changes
   */
  delegation: (p: {
    id: ID
  }) => Delegation,
  /**
   * List all delegationMembers, again whenever they change
   */
  delegationMembers: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationMemberSearchInputArgument | null | undefined
  }) => DelegationMember[],
  /**
   * Get a single delegationMember by its id, again whenever it changes
   */
  delegationMember: (p: {
    id: ID
  }) => DelegationMember,
  /**
   * List all conferenceEmailSettings, again whenever they change
   */
  conferenceEmailSettings: (p?: {
    where?: ConferenceEmailSettingWhereInputArgument | null | undefined,
    orderBy?: ConferenceEmailSettingOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceEmailSettingSearchInputArgument | null | undefined
  }) => ConferenceEmailSetting[],
  /**
   * Get a single conferenceEmailSetting by its id, again whenever it changes
   */
  conferenceEmailSetting: (p: {
    id: ID
  }) => ConferenceEmailSetting,
  /**
   * List all conferenceEmailTexts, again whenever they change
   */
  conferenceEmailTexts: (p?: {
    where?: ConferenceEmailTextWhereInputArgument | null | undefined,
    orderBy?: ConferenceEmailTextOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceEmailTextSearchInputArgument | null | undefined
  }) => ConferenceEmailText[],
  /**
   * Get a single conferenceEmailText by its id, again whenever it changes
   */
  conferenceEmailText: (p: {
    id: ID
  }) => ConferenceEmailText,
  /**
   * List all conferenceEmailFooters, again whenever they change
   */
  conferenceEmailFooters: (p?: {
    where?: ConferenceEmailFooterWhereInputArgument | null | undefined,
    orderBy?: ConferenceEmailFooterOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceEmailFooterSearchInputArgument | null | undefined
  }) => ConferenceEmailFooter[],
  /**
   * Get a single conferenceEmailFooter by its id, again whenever it changes
   */
  conferenceEmailFooter: (p: {
    id: ID
  }) => ConferenceEmailFooter,
  /**
   * List all emailLogs, again whenever they change
   */
  emailLogs: (p?: {
    where?: EmailLogWhereInputArgument | null | undefined,
    orderBy?: EmailLogOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: EmailLogSearchInputArgument | null | undefined
  }) => EmailLog[],
  /**
   * Get a single emailLog by its id, again whenever it changes
   */
  emailLog: (p: {
    id: ID
  }) => EmailLog,
  /**
   * List all accountActions, again whenever they change
   */
  accountActions: (p?: {
    where?: AccountActionWhereInputArgument | null | undefined,
    orderBy?: AccountActionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AccountActionSearchInputArgument | null | undefined
  }) => AccountAction[],
  /**
   * Get a single accountAction by its id, again whenever it changes
   */
  accountAction: (p: {
    id: ID
  }) => AccountAction,
  /**
   * List all guidePages, again whenever they change
   */
  guidePages: (p?: {
    where?: GuidePageWhereInputArgument | null | undefined,
    orderBy?: GuidePageOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: GuidePageSearchInputArgument | null | undefined
  }) => GuidePage[],
  /**
   * Get a single guidePage by its id, again whenever it changes
   */
  guidePage: (p: {
    id: ID
  }) => GuidePage,
  /**
   * List all papers, again whenever they change
   */
  papers: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperSearchInputArgument | null | undefined
  }) => Paper[],
  /**
   * Get a single paper by its id, again whenever it changes
   */
  paper: (p: {
    id: ID
  }) => Paper,
  /**
   * List all nametagOpenings, again whenever they change
   */
  nametagOpenings: (p?: {
    where?: NametagOpeningWhereInputArgument | null | undefined,
    orderBy?: NametagOpeningOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: NametagOpeningSearchInputArgument | null | undefined
  }) => NametagOpening[],
  /**
   * Get a single nametagOpening by its id, again whenever it changes
   */
  nametagOpening: (p: {
    id: ID
  }) => NametagOpening,
  /**
   * List all paymentTransactions, again whenever they change
   */
  paymentTransactions: (p?: {
    where?: PaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: PaymentTransactionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaymentTransactionSearchInputArgument | null | undefined
  }) => PaymentTransaction[],
  /**
   * Get a single paymentTransaction by its id, again whenever it changes
   */
  paymentTransaction: (p: {
    id: ID
  }) => PaymentTransaction,
  /**
   * List all places, again whenever they change
   */
  places: (p?: {
    where?: PlaceWhereInputArgument | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined
  }) => Place[],
  /**
   * Get a single place by its id, again whenever it changes
   */
  place: (p: {
    id: ID
  }) => Place,
  /**
   * List all possibleDuplicates, again whenever they change
   */
  possibleDuplicates: (p?: {
    where?: PossibleDuplicateWhereInputArgument | null | undefined,
    orderBy?: PossibleDuplicateOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PossibleDuplicateSearchInputArgument | null | undefined
  }) => PossibleDuplicate[],
  /**
   * Get a single possibleDuplicate by its id, again whenever it changes
   */
  possibleDuplicate: (p: {
    id: ID
  }) => PossibleDuplicate,
  /**
   * List all postalScans, again whenever they change
   */
  postalScans: (p?: {
    where?: PostalScanWhereInputArgument | null | undefined,
    orderBy?: PostalScanOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PostalScanSearchInputArgument | null | undefined
  }) => PostalScan[],
  /**
   * Get a single postalScan by its id, again whenever it changes
   */
  postalScan: (p: {
    id: ID
  }) => PostalScan,
  /**
   * List all resolutions, again whenever they change
   */
  resolutions: (p?: {
    where?: ResolutionWhereInputArgument | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined
  }) => Resolution[],
  /**
   * Get a single resolution by its id, again whenever it changes
   */
  resolution: (p: {
    id: ID
  }) => Resolution,
  /**
   * List all reviewerSnippets, again whenever they change
   */
  reviewerSnippets: (p?: {
    where?: ReviewerSnippetWhereInputArgument | null | undefined,
    orderBy?: ReviewerSnippetOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ReviewerSnippetSearchInputArgument | null | undefined
  }) => ReviewerSnippet[],
  /**
   * Get a single reviewerSnippet by its id, again whenever it changes
   */
  reviewerSnippet: (p: {
    id: ID
  }) => ReviewerSnippet,
  /**
   * List all searchHistories, again whenever they change
   */
  searchHistories: (p?: {
    where?: SearchHistoryWhereInputArgument | null | undefined,
    orderBy?: SearchHistoryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SearchHistorySearchInputArgument | null | undefined
  }) => SearchHistory[],
  /**
   * Get a single searchHistory by its id, again whenever it changes
   */
  searchHistory: (p: {
    id: ID
  }) => SearchHistory,
  /**
   * List all roleApplications, again whenever they change
   */
  roleApplications: (p?: {
    where?: RoleApplicationWhereInputArgument | null | undefined,
    orderBy?: RoleApplicationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: RoleApplicationSearchInputArgument | null | undefined
  }) => RoleApplication[],
  /**
   * Get a single roleApplication by its id, again whenever it changes
   */
  roleApplication: (p: {
    id: ID
  }) => RoleApplication,
  /**
   * List all schools, again whenever they change
   */
  schools: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SchoolSearchInputArgument | null | undefined
  }) => School[],
  /**
   * Get a single school by its id, again whenever it changes
   */
  school: (p: {
    id: ID
  }) => School,
  /**
   * List all schoolSuggestions, again whenever they change
   */
  schoolSuggestions: (p?: {
    where?: SchoolSuggestionWhereInputArgument | null | undefined,
    orderBy?: SchoolSuggestionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SchoolSuggestionSearchInputArgument | null | undefined
  }) => SchoolSuggestion[],
  /**
   * Get a single schoolSuggestion by its id, again whenever it changes
   */
  schoolSuggestion: (p: {
    id: ID
  }) => SchoolSuggestion,
  /**
   * List all mcpAuditEntries, again whenever they change
   */
  mcpAuditEntries: (p?: {
    where?: McpAuditEntryWhereInputArgument | null | undefined,
    orderBy?: McpAuditEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: McpAuditEntrySearchInputArgument | null | undefined
  }) => McpAuditEntry[],
  /**
   * Get a single mcpAuditEntry by its id, again whenever it changes
   */
  mcpAuditEntry: (p: {
    id: ID
  }) => McpAuditEntry,
  /**
   * List all singleParticipants, again whenever they change
   */
  singleParticipants: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SingleParticipantSearchInputArgument | null | undefined
  }) => SingleParticipant[],
  /**
   * Get a single singleParticipant by its id, again whenever it changes
   */
  singleParticipant: (p: {
    id: ID
  }) => SingleParticipant,
  /**
   * List all surveyAnswers, again whenever they change
   */
  surveyAnswers: (p?: {
    where?: SurveyAnswerWhereInputArgument | null | undefined,
    orderBy?: SurveyAnswerOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyAnswerSearchInputArgument | null | undefined
  }) => SurveyAnswer[],
  /**
   * Get a single surveyAnswer by its id, again whenever it changes
   */
  surveyAnswer: (p: {
    id: ID
  }) => SurveyAnswer,
  /**
   * List all surveyOptions, again whenever they change
   */
  surveyOptions: (p?: {
    where?: SurveyOptionWhereInputArgument | null | undefined,
    orderBy?: SurveyOptionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyOptionSearchInputArgument | null | undefined
  }) => SurveyOption[],
  /**
   * Get a single surveyOption by its id, again whenever it changes
   */
  surveyOption: (p: {
    id: ID
  }) => SurveyOption,
  /**
   * List all surveyQuestions, again whenever they change
   */
  surveyQuestions: (p?: {
    where?: SurveyQuestionWhereInputArgument | null | undefined,
    orderBy?: SurveyQuestionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyQuestionSearchInputArgument | null | undefined
  }) => SurveyQuestion[],
  /**
   * Get a single surveyQuestion by its id, again whenever it changes
   */
  surveyQuestion: (p: {
    id: ID
  }) => SurveyQuestion,
  /**
   * List all tableViews, again whenever they change
   */
  tableViews: (p?: {
    where?: TableViewWhereInputArgument | null | undefined,
    orderBy?: TableViewOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TableViewSearchInputArgument | null | undefined
  }) => TableView[],
  /**
   * Get a single tableView by its id, again whenever it changes
   */
  tableView: (p: {
    id: ID
  }) => TableView,
  /**
   * List all tableViewDefaults, again whenever they change
   */
  tableViewDefaults: (p?: {
    where?: TableViewDefaultWhereInputArgument | null | undefined,
    orderBy?: TableViewDefaultOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TableViewDefaultSearchInputArgument | null | undefined
  }) => TableViewDefault[],
  /**
   * Get a single tableViewDefault by its id, again whenever it changes
   */
  tableViewDefault: (p: {
    id: ID
  }) => TableViewDefault,
  /**
   * List all teamFunctions, again whenever they change
   */
  teamFunctions: (p?: {
    where?: TeamFunctionWhereInputArgument | null | undefined,
    orderBy?: TeamFunctionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamFunctionSearchInputArgument | null | undefined
  }) => TeamFunction[],
  /**
   * Get a single teamFunction by its id, again whenever it changes
   */
  teamFunction: (p: {
    id: ID
  }) => TeamFunction,
  /**
   * List all teamMembers, again whenever they change
   */
  teamMembers: (p?: {
    where?: TeamMemberWhereInputArgument | null | undefined,
    orderBy?: TeamMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberSearchInputArgument | null | undefined
  }) => TeamMember[],
  /**
   * Get a single teamMember by its id, again whenever it changes
   */
  teamMember: (p: {
    id: ID
  }) => TeamMember,
  /**
   * List all teamMemberInvitations, again whenever they change
   */
  teamMemberInvitations: (p?: {
    where?: TeamMemberInvitationWhereInputArgument | null | undefined,
    orderBy?: TeamMemberInvitationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberInvitationSearchInputArgument | null | undefined
  }) => TeamMemberInvitation[],
  /**
   * Get a single teamMemberInvitation by its id, again whenever it changes
   */
  teamMemberInvitation: (p: {
    id: ID
  }) => TeamMemberInvitation,
  /**
   * List all users, again whenever they change
   */
  users: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: UserSearchInputArgument | null | undefined
  }) => User[],
  /**
   * Get a single user by its id, again whenever it changes
   */
  user: (p: {
    id: ID
  }) => User,
  /**
   * List all waitingListEntries, again whenever they change
   */
  waitingListEntries: (p?: {
    where?: WaitingListEntryWhereInputArgument | null | undefined,
    orderBy?: WaitingListEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: WaitingListEntrySearchInputArgument | null | undefined
  }) => WaitingListEntry[],
  /**
   * Get a single waitingListEntry by its id, again whenever it changes
   */
  waitingListEntry: (p: {
    id: ID
  }) => WaitingListEntry,
  announcementsCount: (p?: {
    where?: AnnouncementWhereInputArgument | null | undefined
  }) => Int,
  /**
   * The conference's announcements that are out for the caller: published, their time come and not over, with the caller in their audience. Pinned ones first, then the urgent, then the newest. Empty for somebody without a part in the conference, a visitor included.
   */
  announcementFeed: (p: {
    conferenceId: ID
  }) => AnnouncementFeedItem[],
  assignmentReviewsCount: (p?: {
    where?: AssignmentReviewWhereInputArgument | null | undefined
  }) => Int,
  attendanceEntriesCount: (p?: {
    where?: AttendanceEntryWhereInputArgument | null | undefined
  }) => Int,
  bankTransfersCount: (p?: {
    where?: BankTransferWhereInputArgument | null | undefined
  }) => Int,
  committeeAgendaItemsCount: (p?: {
    where?: CommitteeAgendaItemWhereInputArgument | null | undefined
  }) => Int,
  chatsCount: (p?: {
    where?: ChatWhereInputArgument | null | undefined
  }) => Int,
  /**
   * How much waits in the caller's chats of a conference: unread messages, and chats reported to participant care. All zero for a visitor who is not logged in.
   */
  chatCounts: (p: {
    conferenceId: ID
  }) => ChatCounts,
  /**
   * The groups of committees and custom roles of the conference the caller is in: as a participant the one of their committee or custom role, once their seat is released and while the conference opened the groups (`groupChatsEnabled`); for the team the ones of the committees they chair or advise and the custom roles they look after, any time. Open one with `openGroupChat`.
   */
  chatGroups: (p: {
    conferenceId: ID
  }) => ChatGroupOption[],
  /**
   * The team inboxes a chat can be opened with. Without `participantId`: the ones the caller, taking part in the conference, may write to (participant care, the trusted persons together and each of them by name, from the registration on, and the chairs and consultants of their committee and whoever looks after their custom role once roles are released). With it: the inboxes the caller answers that reach this participant, for a team member writing to them.
   */
  chatInboxes: (p: {
    conferenceId: ID,
    participantId?: ID | null | undefined
  }) => ChatInboxOption[],
  /**
   * What a conference's feature switches need outside its own settings: an agenda item for the paper submission, a calendar day for the calendar, a published sidebar for the guide. `updateConference` refuses switching one on without it (CONFLICT). `editConferenceContent` in the conference (FORBIDDEN otherwise).
   */
  conferenceFeatureContent: (p: {
    conferenceId: ID
  }) => ConferenceFeatureContent,
  conferenceParticipantsCount: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined
  }) => Int,
  /**
   * The conference series (MUN-SH, MUNBW) by name: guide pages shared beyond one conference reach the conferences of a series.
   */
  conferenceSeriesList: () => ConferenceSeries[],
  conferenceSupervisorsCount: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined
  }) => Int,
  delegationsCount: (p?: {
    where?: DelegationWhereInputArgument | null | undefined
  }) => Int,
  delegationMembersCount: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined
  }) => Int,
  emailLogsCount: (p?: {
    where?: EmailLogWhereInputArgument | null | undefined
  }) => Int,
  /**
   * The guide pages reaching a conference, drafts and published (their draft's or their published scope reaches it), by title. `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).
   */
  guideLibrary: (p: {
    conferenceId: ID
  }) => GuidePage[],
  /**
   * The caller's guide of a conference: the sections and pages of its published sidebar that are for them. Null while they may not read it: participants once the conference published its guide and released the roles, supervisors all of it then, the team always (with previews).
   */
  myGuide: (p: {
    conferenceId: ID,
    /**
     * For the team: whose guide to show (with `committeeId` or `roleId`).
     */
    previewAs?: GuidePreviewAudience | null | undefined,
    committeeId?: ID | null | undefined,
    roleId?: ID | null | undefined,
    /**
     * For the team: the drafts of sidebar and pages instead of what is published.
     */
    draft?: Boolean | null | undefined
  }) => GuideView | null,
  /**
   * One page of the caller's guide (`myGuide`), with the previous and next one; `entryKey` picks one of several places of a page shared by sections. Null when the page is not in their guide.
   */
  guideReaderPage: (p: {
    conferenceId: ID,
    pageId: ID,
    entryKey?: String | null | undefined,
    /**
     * For the team: whose guide to show (with `committeeId` or `roleId`).
     */
    previewAs?: GuidePreviewAudience | null | undefined,
    committeeId?: ID | null | undefined,
    roleId?: ID | null | undefined,
    /**
     * For the team: the drafts of sidebar and pages instead of what is published.
     */
    draft?: Boolean | null | undefined
  }) => GuideReaderPage | null,
  /**
   * A conference's guide sidebar: the draft and what is published (`#lib/guide/outline`). Null before anybody wrote one. `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).
   */
  guideOutlineOf: (p: {
    conferenceId: ID
  }) => GuideOutline | null,
  /**
   * The caller's notification settings: per conference they are on the team of and that is not over, what they can be told about by mail and Slack. Empty for somebody on no team; FORBIDDEN for an AI assistant.
   */
  myNotificationSettings: () => ConferenceNotificationSettings[],
  /**
   * When the caller is told (`NotificationSchedule`). FORBIDDEN for an AI assistant.
   */
  myNotificationSchedule: () => NotificationSchedule,
  /**
   * The Slack workspaces there are. For system admins; with `conferenceId` for that conference's project management, who pick one (FORBIDDEN otherwise).
   */
  slackWorkspaces: (p?: {
    conferenceId?: ID | null | undefined
  }) => SlackWorkspaceInfo[],
  /**
   * The Slack workspace a conference's team is told in, null while it has none. Project management only (FORBIDDEN otherwise).
   */
  conferenceSlackWorkspace: (p: {
    conferenceId: ID
  }) => SlackWorkspaceInfo | null,
  /**
   * The caller's webhooks, by name, in every conference the same. FORBIDDEN for an AI assistant.
   */
  myNotificationWebhooks: () => NotificationWebhook[],
  /**
   * Every agenda item of the conference with whether and how the caller follows it, the caller's committees first. FORBIDDEN without `reviewPapers` there and for an AI assistant, NOT_FOUND when the caller is not on its team.
   */
  myFollowableAgendaItems: (p: {
    conferenceId: ID
  }) => FollowableAgendaItem[],
  /**
   * How changes on the papers the caller reviewed reach them (`ReviewedPaperSetting`). FORBIDDEN for an AI assistant.
   */
  myReviewedPaperSetting: () => ReviewedPaperSetting,
  papersCount: (p?: {
    where?: PaperWhereInputArgument | null | undefined
  }) => Int,
  /**
   * The papers of a conference the caller sent a review on: first those waiting for a follow-up review (the authors handed in a version after the caller's last review and nobody has reviewed it yet), the longest waiting first, then the others, the most recently reviewed first. For the paper team only (FORBIDDEN otherwise).
   */
  myReviewedPapers: (p: {
    conferenceId: ID
  }) => ReviewedPaper[],
  /**
   * Who else is working on a review: the other reviewers' drafts of the current version of a conference's papers (or of one paper), the earliest started first, so that two reviewers do not review the same paper. Times are cut to the full hour; the draft's text, verdict and whether an assistant wrote it are never told. Not live for every change of a draft: drafts coming and going and new paper versions refresh it. For whoever reviews the conference's papers (FORBIDDEN otherwise).
   */
  reviewDraftsInProgress: (p: {
    conferenceId: ID,
    /**
     * Only the drafts of this paper.
     */
    paperId?: ID | null | undefined
  }) => ReviewDraftInProgress[],
  /**
   * The caller's own review draft of a paper, null when there is none. Nobody reads another's draft.
   */
  myPaperReviewDraft: (p: {
    paperId: ID
  }) => PaperReviewDraft | null,
  /**
   * The caller's own review drafts of a conference's papers, newest first.
   */
  myPaperReviewDrafts: (p: {
    conferenceId: ID
  }) => PaperReviewDraft[],
  /**
   * The data exports of a person, the latest first. FORBIDDEN unless the caller is a system admin acting as themselves.
   */
  personalDataExports: (p: {
    userId: ID
  }) => PersonalDataExport[],
  possibleDuplicatesCount: (p?: {
    where?: PossibleDuplicateWhereInputArgument | null | undefined
  }) => Int,
  /**
   * The caller's own snippets, by name. To an AI assistant only those the person lets AI assistants read (`aiReadable`), and only in a conference where they review papers.
   */
  myReviewerSnippets: () => ReviewerSnippet[],
  schoolSuggestionsCount: (p?: {
    where?: SchoolSuggestionWhereInputArgument | null | undefined
  }) => Int,
  mcpAuditEntriesCount: (p?: {
    where?: McpAuditEntryWhereInputArgument | null | undefined
  }) => Int,
  /**
   * The conferences the caller's AI assistant is about, newest first: those they are on the team of, every one for a system admin. Empty for somebody on no team; FORBIDDEN for an AI assistant (it has `whoami`).
   */
  myAiAssistantConferences: () => AiAssistantConference[],
  /**
   * The caller's scanner logins, which scanners deliver postal registration scans with over WebDAV, into every conference whose participants they manage.
   */
  myScanners: () => MyScanners,
  /**
   * The pages the caller's scanners delivered that could not be kept as anybody's scan (no code read, a code of another conference, a person not taking part, unreadable), so they see what went wrong. Each is removed after 30 days, or once dismissed.
   */
  myUnassignedScans: () => MyUnassignedScans,
  singleParticipantsCount: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined
  }) => Int,
  surveyAnswersCount: (p?: {
    where?: SurveyAnswerWhereInputArgument | null | undefined
  }) => Int,
  teamMembersCount: (p?: {
    where?: TeamMemberWhereInputArgument | null | undefined
  }) => Int,
  waitingListEntriesCount: (p?: {
    where?: WaitingListEntryWhereInputArgument | null | undefined
  }) => Int
};

export type SurveyAnswer = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  questionId: ID,
  conferenceParticipantId: ID,
  optionId: ID,
  /**
   * Get the participant related to this surveyAnswer
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the option related to this surveyAnswer
   */
  option: (p?: {
    where?: SurveyOptionWhereInputArgument | null | undefined,
    orderBy?: SurveyOptionOrderInputArgument | null | undefined
  }) => SurveyOption,
  /**
   * Get the question related to this surveyAnswer
   */
  question: (p?: {
    where?: SurveyQuestionWhereInputArgument | null | undefined,
    orderBy?: SurveyQuestionOrderInputArgument | null | undefined
  }) => SurveyQuestion,
  /**
   * Get the user related to this surveyAnswer
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User
};

export type SurveyAnswerOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  questionId?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  optionId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SurveyAnswerOrderInputArgument | null | undefined
};

/**
 * A column of surveyAnswer the search can look at
 */
export type SurveyAnswerSearchFieldEnum = "id" | "questionId" | "conferenceParticipantId" | "optionId";

/**
 * Finds rows similar to `term`, closest first
 */
export type SurveyAnswerSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SurveyAnswerSearchFieldEnum[] | null | undefined
};

export type SurveyAnswerWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  questionId?: IDWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  optionId?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  option?: SurveyOptionWhereInputArgument | null | undefined,
  question?: SurveyQuestionWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  AND?: SurveyAnswerWhereInputArgument[] | null | undefined,
  OR?: SurveyAnswerWhereInputArgument[] | null | undefined,
  NOT?: SurveyAnswerWhereInputArgument | null | undefined
};

export type SurveyOption = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  questionId: ID,
  title: String,
  description: String,
  upperLimit: Int,
  /**
   * Get the question related to this surveyOption
   */
  question: (p?: {
    where?: SurveyQuestionWhereInputArgument | null | undefined,
    orderBy?: SurveyQuestionOrderInputArgument | null | undefined
  }) => SurveyQuestion,
  /**
   * Get the surveyAnswers related to this surveyOption
   */
  surveyAnswers: (p?: {
    where?: SurveyAnswerWhereInputArgument | null | undefined,
    orderBy?: SurveyAnswerOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyAnswerSearchInputArgument | null | undefined
  }) => SurveyAnswer[],
  /**
   * Get the calendarEntries related to this surveyOption
   */
  calendarEntries: (p?: {
    where?: CalendarEntryWhereInputArgument | null | undefined,
    orderBy?: CalendarEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: CalendarEntrySearchInputArgument | null | undefined
  }) => CalendarEntry[],
  /**
   * Get the attendanceSessions related to this surveyOption
   */
  attendanceSessions: (p?: {
    where?: AttendanceSessionWhereInputArgument | null | undefined,
    orderBy?: AttendanceSessionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceSessionSearchInputArgument | null | undefined
  }) => AttendanceSession[],
  /**
   * How many participants picked this option - the survey result, in effect. Readable wherever the option is, so participants see how full it is.
   */
  countSurveyAnswers: Int
};

export type SurveyOptionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  questionId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  upperLimit?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SurveyOptionOrderInputArgument | null | undefined
};

/**
 * A column of surveyOption the search can look at
 */
export type SurveyOptionSearchFieldEnum = "id" | "questionId" | "title" | "description";

/**
 * Finds rows similar to `term`, closest first
 */
export type SurveyOptionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SurveyOptionSearchFieldEnum[] | null | undefined
};

export type SurveyOptionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  questionId?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  upperLimit?: IntWhereInputArgument | null | undefined,
  question?: SurveyQuestionWhereInputArgument | null | undefined,
  surveyAnswers?: SurveyAnswerWhereInputArgument | null | undefined,
  calendarEntries?: CalendarEntryWhereInputArgument | null | undefined,
  attendanceSessions?: AttendanceSessionWhereInputArgument | null | undefined,
  AND?: SurveyOptionWhereInputArgument[] | null | undefined,
  OR?: SurveyOptionWhereInputArgument[] | null | undefined,
  NOT?: SurveyOptionWhereInputArgument | null | undefined
};

export type SurveyQuestion = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  title: String,
  description: String,
  deadline: DateTime,
  draft: Boolean,
  hidden: Boolean,
  showSelectionOnDashboard: Boolean,
  /**
   * Get the conference related to this surveyQuestion
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the options related to this surveyQuestion
   */
  options: (p?: {
    where?: SurveyOptionWhereInputArgument | null | undefined,
    orderBy?: SurveyOptionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyOptionSearchInputArgument | null | undefined
  }) => SurveyOption[],
  /**
   * Get the surveyAnswers related to this surveyQuestion
   */
  surveyAnswers: (p?: {
    where?: SurveyAnswerWhereInputArgument | null | undefined,
    orderBy?: SurveyAnswerOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyAnswerSearchInputArgument | null | undefined
  }) => SurveyAnswer[],
  /**
   * How many people holding a seat in the conference have not answered yet. Null for whoever does not manage its participants.
   */
  unansweredCount: Int | null
};

export type SurveyQuestionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  deadline?: SortingParameter | null | undefined,
  draft?: SortingParameter | null | undefined,
  hidden?: SortingParameter | null | undefined,
  showSelectionOnDashboard?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: SurveyQuestionOrderInputArgument | null | undefined
};

/**
 * A column of surveyQuestion the search can look at
 */
export type SurveyQuestionSearchFieldEnum = "id" | "conferenceId" | "title" | "description";

/**
 * Finds rows similar to `term`, closest first
 */
export type SurveyQuestionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: SurveyQuestionSearchFieldEnum[] | null | undefined
};

export type SurveyQuestionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  deadline?: DateTimeWhereInputArgument | null | undefined,
  draft?: BooleanWhereInputArgument | null | undefined,
  hidden?: BooleanWhereInputArgument | null | undefined,
  showSelectionOnDashboard?: BooleanWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  options?: SurveyOptionWhereInputArgument | null | undefined,
  surveyAnswers?: SurveyAnswerWhereInputArgument | null | undefined,
  AND?: SurveyQuestionWhereInputArgument[] | null | undefined,
  OR?: SurveyQuestionWhereInputArgument[] | null | undefined,
  NOT?: SurveyQuestionWhereInputArgument | null | undefined
};

export type TableView = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  tableKey: String,
  name: String,
  state: JSON,
  shared: Boolean,
  conferenceId: ID | null,
  ownerUserId: ID | null,
  isDefault: Boolean,
  createdById: String | null,
  /**
   * Get the conference related to this tableView
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference | null,
  /**
   * Get the owner related to this tableView
   */
  owner: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null
};

export type TableViewDefault = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  userId: String,
  tableKey: String,
  conferenceId: ID,
  viewId: ID,
  /**
   * Get the conference related to this tableViewDefault
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the view related to this tableViewDefault
   */
  view: (p?: {
    where?: TableViewWhereInputArgument | null | undefined,
    orderBy?: TableViewOrderInputArgument | null | undefined
  }) => TableView
};

export type TableViewDefaultOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  tableKey?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  viewId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: TableViewDefaultOrderInputArgument | null | undefined
};

/**
 * A column of tableViewDefault the search can look at
 */
export type TableViewDefaultSearchFieldEnum = "id" | "userId" | "tableKey" | "conferenceId" | "viewId";

/**
 * Finds rows similar to `term`, closest first
 */
export type TableViewDefaultSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: TableViewDefaultSearchFieldEnum[] | null | undefined
};

export type TableViewDefaultWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  userId?: StringWhereInputArgument | null | undefined,
  tableKey?: StringWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  viewId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  view?: TableViewWhereInputArgument | null | undefined,
  AND?: TableViewDefaultWhereInputArgument[] | null | undefined,
  OR?: TableViewDefaultWhereInputArgument[] | null | undefined,
  NOT?: TableViewDefaultWhereInputArgument | null | undefined
};

export type TableViewOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  tableKey?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  state?: SortingParameter | null | undefined,
  shared?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  ownerUserId?: SortingParameter | null | undefined,
  isDefault?: SortingParameter | null | undefined,
  createdById?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: TableViewOrderInputArgument | null | undefined
};

/**
 * A column of tableView the search can look at
 */
export type TableViewSearchFieldEnum = "id" | "tableKey" | "name" | "conferenceId" | "ownerUserId" | "createdById";

/**
 * Finds rows similar to `term`, closest first
 */
export type TableViewSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: TableViewSearchFieldEnum[] | null | undefined
};

export type TableViewWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  tableKey?: StringWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  state?: JSONWhereInputArgument | null | undefined,
  shared?: BooleanWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  ownerUserId?: IDWhereInputArgument | null | undefined,
  isDefault?: BooleanWhereInputArgument | null | undefined,
  createdById?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  owner?: UserWhereInputArgument | null | undefined,
  AND?: TableViewWhereInputArgument[] | null | undefined,
  OR?: TableViewWhereInputArgument[] | null | undefined,
  NOT?: TableViewWhereInputArgument | null | undefined
};

export type TeamFunction = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  teamMemberId: ID,
  committeeId: ID | null,
  roleId: ID | null,
  kind: TeamFunctionKindEnum,
  /**
   * Get the teamMember related to this teamFunction
   */
  teamMember: (p?: {
    where?: TeamMemberWhereInputArgument | null | undefined,
    orderBy?: TeamMemberOrderInputArgument | null | undefined
  }) => TeamMember,
  /**
   * Get the committee related to this teamFunction
   */
  committee: (p?: {
    where?: CommitteeWhereInputArgument | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined
  }) => Committee | null,
  /**
   * Get the role related to this teamFunction
   */
  role: (p?: {
    where?: ConferenceRoleWhereInputArgument | null | undefined,
    orderBy?: ConferenceRoleOrderInputArgument | null | undefined
  }) => ConferenceRole | null
};

export type TeamFunctionKindEnum = "CHAIR" | "CONSULTANT" | "TRUSTED_PERSON" | "ROLE_SUPPORT";

export type TeamFunctionKindEnumWhereInputArgument = {
  eq?: TeamFunctionKindEnum | null | undefined,
  ne?: TeamFunctionKindEnum | null | undefined,
  in?: TeamFunctionKindEnum[] | null | undefined,
  notIn?: TeamFunctionKindEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: TeamFunctionKindEnumWhereInputArgument[] | null | undefined,
  OR?: TeamFunctionKindEnumWhereInputArgument[] | null | undefined,
  NOT?: TeamFunctionKindEnumWhereInputArgument | null | undefined
};

export type TeamFunctionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  teamMemberId?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: TeamFunctionOrderInputArgument | null | undefined
};

/**
 * A column of teamFunction the search can look at
 */
export type TeamFunctionSearchFieldEnum = "id" | "teamMemberId" | "committeeId" | "roleId";

/**
 * Finds rows similar to `term`, closest first
 */
export type TeamFunctionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: TeamFunctionSearchFieldEnum[] | null | undefined
};

export type TeamFunctionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  teamMemberId?: IDWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  kind?: TeamFunctionKindEnumWhereInputArgument | null | undefined,
  teamMember?: TeamMemberWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  role?: ConferenceRoleWhereInputArgument | null | undefined,
  AND?: TeamFunctionWhereInputArgument[] | null | undefined,
  OR?: TeamFunctionWhereInputArgument[] | null | undefined,
  NOT?: TeamFunctionWhereInputArgument | null | undefined
};

export type TeamInvitationEmailStatus = "ALREADY_MEMBER" | "PENDING_INVITATION" | "EXISTS" | "NEW_USER";

/**
 * How sending the kickoff by hand went.
 */
export type TeamKickoffCounts = {
  /**
   * Members the mail went out to.
   */
  mailed: Int,
  /**
   * Members told on Slack as well.
   */
  onSlack: Int,
  /**
   * Members the mail could not be sent to.
   */
  failed: Int
};

export type TeamMember = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  userId: ID,
  role: TeamRoleEnum,
  /**
   * Get the conference related to this teamMember
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the user related to this teamMember
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Get the functions related to this teamMember
   */
  functions: (p?: {
    where?: TeamFunctionWhereInputArgument | null | undefined,
    orderBy?: TeamFunctionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamFunctionSearchInputArgument | null | undefined
  }) => TeamFunction[]
};

export type TeamMemberInvitation = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  email: String,
  role: TeamRoleEnum,
  token: String,
  expiresAt: DateTime,
  usedAt: DateTime | null,
  revokedAt: DateTime | null,
  conferenceId: ID,
  invitedById: ID,
  acceptedById: ID | null,
  /**
   * Get the acceptedBy related to this teamMemberInvitation
   */
  acceptedBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User | null,
  /**
   * Get the conference related to this teamMemberInvitation
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the invitedBy related to this teamMemberInvitation
   */
  invitedBy: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User,
  /**
   * Whether the invited address already has an account, which changes the invitation copy.
   */
  userExists: Boolean
};

export type TeamMemberInvitationOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  email?: SortingParameter | null | undefined,
  role?: SortingParameter | null | undefined,
  token?: SortingParameter | null | undefined,
  expiresAt?: SortingParameter | null | undefined,
  usedAt?: SortingParameter | null | undefined,
  revokedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  invitedById?: SortingParameter | null | undefined,
  acceptedById?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: TeamMemberInvitationOrderInputArgument | null | undefined
};

/**
 * A column of teamMemberInvitation the search can look at
 */
export type TeamMemberInvitationSearchFieldEnum = "id" | "email" | "token" | "conferenceId" | "invitedById" | "acceptedById";

/**
 * Finds rows similar to `term`, closest first
 */
export type TeamMemberInvitationSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: TeamMemberInvitationSearchFieldEnum[] | null | undefined
};

export type TeamMemberInvitationWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  email?: StringWhereInputArgument | null | undefined,
  role?: TeamRoleEnumWhereInputArgument | null | undefined,
  token?: StringWhereInputArgument | null | undefined,
  expiresAt?: DateTimeWhereInputArgument | null | undefined,
  usedAt?: DateTimeWhereInputArgument | null | undefined,
  revokedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  invitedById?: IDWhereInputArgument | null | undefined,
  acceptedById?: IDWhereInputArgument | null | undefined,
  acceptedBy?: UserWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  invitedBy?: UserWhereInputArgument | null | undefined,
  AND?: TeamMemberInvitationWhereInputArgument[] | null | undefined,
  OR?: TeamMemberInvitationWhereInputArgument[] | null | undefined,
  NOT?: TeamMemberInvitationWhereInputArgument | null | undefined
};

export type TeamMemberOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  role?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: TeamMemberOrderInputArgument | null | undefined
};

/**
 * A column of teamMember the search can look at
 */
export type TeamMemberSearchFieldEnum = "id" | "conferenceId" | "userId";

/**
 * Finds rows similar to `term`, closest first
 */
export type TeamMemberSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: TeamMemberSearchFieldEnum[] | null | undefined
};

export type TeamMemberWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  role?: TeamRoleEnumWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  functions?: TeamFunctionWhereInputArgument | null | undefined,
  AND?: TeamMemberWhereInputArgument[] | null | undefined,
  OR?: TeamMemberWhereInputArgument[] | null | undefined,
  NOT?: TeamMemberWhereInputArgument | null | undefined
};

export type TeamRoleEnum = "PROJECT_MANAGEMENT" | "PARTICIPANT_CARE" | "MEMBER" | "REVIEWER" | "TEAM_COORDINATOR" | "CONTENT_LEAD";

export type TeamRoleEnumWhereInputArgument = {
  eq?: TeamRoleEnum | null | undefined,
  ne?: TeamRoleEnum | null | undefined,
  in?: TeamRoleEnum[] | null | undefined,
  notIn?: TeamRoleEnum[] | null | undefined,
  isNull?: Boolean | null | undefined,
  isNotNull?: Boolean | null | undefined,
  AND?: TeamRoleEnumWhereInputArgument[] | null | undefined,
  OR?: TeamRoleEnumWhereInputArgument[] | null | undefined,
  NOT?: TeamRoleEnumWhereInputArgument | null | undefined
};

/**
 * A page one of the caller's scanners delivered that could not be kept as anybody's scan.
 */
export type UnassignedScan = {
  id: ID,
  /**
   * When it was taken in.
   */
  createdAt: DateTime,
  /**
   * When it is removed.
   */
  expiresAt: DateTime,
  /**
   * What the scanner was called that delivered it.
   */
  scanner: String,
  /**
   * The delivered file it is a page of.
   */
  fileName: String,
  /**
   * Which page of the file, from 1.
   */
  page: Int,
  reason: UnassignedScanReasonEnum,
  /**
   * The conference its code names, where it names one the caller delivers into.
   */
  conferenceTitle: String | null,
  mimeType: String,
  /**
   * In bytes.
   */
  size: Int,
  /**
   * The page straight from the bucket.
   */
  url: String
};

export type UnassignedScanReasonEnum = "noCode" | "otherCode" | "notRegistered" | "pageUnreadable" | "failed";

export type UnlockedPieceData = {
  flagId: String,
  flagName: String,
  flagType: FlagTypeForUnlock,
  flagAlpha2Code: String | null,
  flagAlpha3Code: String | null,
  icon: String | null,
  pieceName: String,
  foundCount: Int,
  totalCount: Int,
  isComplete: Boolean
};

export type UpdateAllConferenceParticipantsResponse = {
  /**
   * How many participants the bulk update touched.
   */
  changed: Int
};

export type User = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  email: String,
  familyName: String,
  givenName: String,
  locale: String,
  preferredUsername: String,
  birthday: Date | null,
  phone: String | null,
  street: String | null,
  apartment: String | null,
  zip: String | null,
  city: String | null,
  region: String | null,
  country: String | null,
  pronouns: String | null,
  foodPreference: FoodPreferenceEnum | null,
  wantsToReceiveGeneralInformation: Boolean,
  wantsJoinTeamInformation: Boolean,
  messageNotificationEmails: Boolean,
  groupMessageNotificationEmails: Boolean,
  postalGuideCompletedAt: DateTime | null,
  paymentGuideCompletedAt: DateTime | null,
  gender: GenderEnum | null,
  emergencyContacts: String | null,
  globalNotes: String | null,
  /**
   * Get the duplicatesAsUser related to this user
   */
  duplicatesAsUser: (p?: {
    where?: PossibleDuplicateWhereInputArgument | null | undefined,
    orderBy?: PossibleDuplicateOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PossibleDuplicateSearchInputArgument | null | undefined
  }) => PossibleDuplicate[],
  /**
   * Get the duplicatesAsCandidate related to this user
   */
  duplicatesAsCandidate: (p?: {
    where?: PossibleDuplicateWhereInputArgument | null | undefined,
    orderBy?: PossibleDuplicateOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PossibleDuplicateSearchInputArgument | null | undefined
  }) => PossibleDuplicate[],
  /**
   * Get the duplicateDecisions related to this user
   */
  duplicateDecisions: (p?: {
    where?: PossibleDuplicateWhereInputArgument | null | undefined,
    orderBy?: PossibleDuplicateOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PossibleDuplicateSearchInputArgument | null | undefined
  }) => PossibleDuplicate[],
  /**
   * Get the conferenceParticipants related to this user
   */
  conferenceParticipants: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceParticipantSearchInputArgument | null | undefined
  }) => ConferenceParticipant[],
  /**
   * Get the conferenceSupervisor related to this user
   */
  conferenceSupervisor: (p?: {
    where?: ConferenceSupervisorWhereInputArgument | null | undefined,
    orderBy?: ConferenceSupervisorOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ConferenceSupervisorSearchInputArgument | null | undefined
  }) => ConferenceSupervisor[],
  /**
   * Get the delegationMemberships related to this user
   */
  delegationMemberships: (p?: {
    where?: DelegationMemberWhereInputArgument | null | undefined,
    orderBy?: DelegationMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: DelegationMemberSearchInputArgument | null | undefined
  }) => DelegationMember[],
  /**
   * Get the invitationsAccepted related to this user
   */
  invitationsAccepted: (p?: {
    where?: TeamMemberInvitationWhereInputArgument | null | undefined,
    orderBy?: TeamMemberInvitationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberInvitationSearchInputArgument | null | undefined
  }) => TeamMemberInvitation[],
  /**
   * Get the invitationsSent related to this user
   */
  invitationsSent: (p?: {
    where?: TeamMemberInvitationWhereInputArgument | null | undefined,
    orderBy?: TeamMemberInvitationOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberInvitationSearchInputArgument | null | undefined
  }) => TeamMemberInvitation[],
  /**
   * Get the ownPaymentTransactions related to this user
   */
  ownPaymentTransactions: (p?: {
    where?: PaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: PaymentTransactionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaymentTransactionSearchInputArgument | null | undefined
  }) => PaymentTransaction[],
  /**
   * Get the paperReviews related to this user
   */
  paperReviews: (p?: {
    where?: PaperReviewWhereInputArgument | null | undefined,
    orderBy?: PaperReviewOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperReviewSearchInputArgument | null | undefined
  }) => PaperReview[],
  /**
   * Get the papers related to this user
   */
  papers: (p?: {
    where?: PaperWhereInputArgument | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: PaperSearchInputArgument | null | undefined
  }) => Paper[],
  /**
   * Get the paymentTransactionsReferences related to this user
   */
  paymentTransactionsReferences: (p?: {
    where?: UserReferenceInPaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: UserReferenceInPaymentTransactionOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: UserReferenceInPaymentTransactionSearchInputArgument | null | undefined
  }) => UserReferenceInPaymentTransaction[],
  /**
   * Get the recordedAttendanceEntries related to this user
   */
  recordedAttendanceEntries: (p?: {
    where?: AttendanceEntryWhereInputArgument | null | undefined,
    orderBy?: AttendanceEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: AttendanceEntrySearchInputArgument | null | undefined
  }) => AttendanceEntry[],
  /**
   * Get the reviewerSnippets related to this user
   */
  reviewerSnippets: (p?: {
    where?: ReviewerSnippetWhereInputArgument | null | undefined,
    orderBy?: ReviewerSnippetOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: ReviewerSnippetSearchInputArgument | null | undefined
  }) => ReviewerSnippet[],
  /**
   * Get the singleParticipant related to this user
   */
  singleParticipant: (p?: {
    where?: SingleParticipantWhereInputArgument | null | undefined,
    orderBy?: SingleParticipantOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SingleParticipantSearchInputArgument | null | undefined
  }) => SingleParticipant[],
  /**
   * Get the surveyAnswers related to this user
   */
  surveyAnswers: (p?: {
    where?: SurveyAnswerWhereInputArgument | null | undefined,
    orderBy?: SurveyAnswerOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: SurveyAnswerSearchInputArgument | null | undefined
  }) => SurveyAnswer[],
  /**
   * Get the teamMember related to this user
   */
  teamMember: (p?: {
    where?: TeamMemberWhereInputArgument | null | undefined,
    orderBy?: TeamMemberOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: TeamMemberSearchInputArgument | null | undefined
  }) => TeamMember[],
  /**
   * Get the waitingListEntry related to this user
   */
  waitingListEntry: (p?: {
    where?: WaitingListEntryWhereInputArgument | null | undefined,
    orderBy?: WaitingListEntryOrderInputArgument | null | undefined,
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    search?: WaitingListEntrySearchInputArgument | null | undefined
  }) => WaitingListEntry[],
  /**
   * How many conferences this person actually took part in - registrations that never got a seat do not count (a supervisor counts where someone they supervise got one), which is what makes this a useful "is this a returning participant" signal in the admin UI. Null unless the caller is the person or has them in their care (participant care and project management of a conference they take part or wait in, system admins).
   */
  conferenceParticipationsCount: Int | null
};

export type UserOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  email?: SortingParameter | null | undefined,
  familyName?: SortingParameter | null | undefined,
  givenName?: SortingParameter | null | undefined,
  locale?: SortingParameter | null | undefined,
  preferredUsername?: SortingParameter | null | undefined,
  birthday?: SortingParameter | null | undefined,
  phone?: SortingParameter | null | undefined,
  street?: SortingParameter | null | undefined,
  apartment?: SortingParameter | null | undefined,
  zip?: SortingParameter | null | undefined,
  city?: SortingParameter | null | undefined,
  region?: SortingParameter | null | undefined,
  country?: SortingParameter | null | undefined,
  pronouns?: SortingParameter | null | undefined,
  foodPreference?: SortingParameter | null | undefined,
  wantsToReceiveGeneralInformation?: SortingParameter | null | undefined,
  wantsJoinTeamInformation?: SortingParameter | null | undefined,
  messageNotificationEmails?: SortingParameter | null | undefined,
  groupMessageNotificationEmails?: SortingParameter | null | undefined,
  postalGuideCompletedAt?: SortingParameter | null | undefined,
  paymentGuideCompletedAt?: SortingParameter | null | undefined,
  gender?: SortingParameter | null | undefined,
  emergencyContacts?: SortingParameter | null | undefined,
  globalNotes?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: UserOrderInputArgument | null | undefined
};

export type UserReferenceInPaymentTransaction = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  paymentTransactionId: ID,
  conferenceParticipantId: ID,
  /**
   * Get the participant related to this userReferenceInPaymentTransaction
   */
  participant: (p?: {
    where?: ConferenceParticipantWhereInputArgument | null | undefined,
    orderBy?: ConferenceParticipantOrderInputArgument | null | undefined
  }) => ConferenceParticipant,
  /**
   * Get the paymentTransaction related to this userReferenceInPaymentTransaction
   */
  paymentTransaction: (p?: {
    where?: PaymentTransactionWhereInputArgument | null | undefined,
    orderBy?: PaymentTransactionOrderInputArgument | null | undefined
  }) => PaymentTransaction,
  /**
   * Get the user related to this userReferenceInPaymentTransaction
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User
};

export type UserReferenceInPaymentTransactionOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  paymentTransactionId?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: UserReferenceInPaymentTransactionOrderInputArgument | null | undefined
};

/**
 * A column of userReferenceInPaymentTransaction the search can look at
 */
export type UserReferenceInPaymentTransactionSearchFieldEnum = "id" | "paymentTransactionId" | "conferenceParticipantId";

/**
 * Finds rows similar to `term`, closest first
 */
export type UserReferenceInPaymentTransactionSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: UserReferenceInPaymentTransactionSearchFieldEnum[] | null | undefined
};

export type UserReferenceInPaymentTransactionWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  paymentTransactionId?: IDWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceParticipantWhereInputArgument | null | undefined,
  paymentTransaction?: PaymentTransactionWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  AND?: UserReferenceInPaymentTransactionWhereInputArgument[] | null | undefined,
  OR?: UserReferenceInPaymentTransactionWhereInputArgument[] | null | undefined,
  NOT?: UserReferenceInPaymentTransactionWhereInputArgument | null | undefined
};

/**
 * A column of user the search can look at
 */
export type UserSearchFieldEnum = "id" | "email" | "familyName" | "givenName";

/**
 * Finds rows similar to `term`, closest first
 */
export type UserSearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: UserSearchFieldEnum[] | null | undefined
};

export type UserWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  email?: StringWhereInputArgument | null | undefined,
  familyName?: StringWhereInputArgument | null | undefined,
  givenName?: StringWhereInputArgument | null | undefined,
  locale?: StringWhereInputArgument | null | undefined,
  preferredUsername?: StringWhereInputArgument | null | undefined,
  birthday?: DateWhereInputArgument | null | undefined,
  phone?: StringWhereInputArgument | null | undefined,
  street?: StringWhereInputArgument | null | undefined,
  apartment?: StringWhereInputArgument | null | undefined,
  zip?: StringWhereInputArgument | null | undefined,
  city?: StringWhereInputArgument | null | undefined,
  region?: StringWhereInputArgument | null | undefined,
  country?: StringWhereInputArgument | null | undefined,
  pronouns?: StringWhereInputArgument | null | undefined,
  foodPreference?: FoodPreferenceEnumWhereInputArgument | null | undefined,
  wantsToReceiveGeneralInformation?: BooleanWhereInputArgument | null | undefined,
  wantsJoinTeamInformation?: BooleanWhereInputArgument | null | undefined,
  messageNotificationEmails?: BooleanWhereInputArgument | null | undefined,
  groupMessageNotificationEmails?: BooleanWhereInputArgument | null | undefined,
  postalGuideCompletedAt?: DateTimeWhereInputArgument | null | undefined,
  paymentGuideCompletedAt?: DateTimeWhereInputArgument | null | undefined,
  gender?: GenderEnumWhereInputArgument | null | undefined,
  emergencyContacts?: StringWhereInputArgument | null | undefined,
  globalNotes?: StringWhereInputArgument | null | undefined,
  duplicatesAsUser?: PossibleDuplicateWhereInputArgument | null | undefined,
  duplicatesAsCandidate?: PossibleDuplicateWhereInputArgument | null | undefined,
  duplicateDecisions?: PossibleDuplicateWhereInputArgument | null | undefined,
  conferenceParticipants?: ConferenceParticipantWhereInputArgument | null | undefined,
  conferenceSupervisor?: ConferenceSupervisorWhereInputArgument | null | undefined,
  delegationMemberships?: DelegationMemberWhereInputArgument | null | undefined,
  invitationsAccepted?: TeamMemberInvitationWhereInputArgument | null | undefined,
  invitationsSent?: TeamMemberInvitationWhereInputArgument | null | undefined,
  ownPaymentTransactions?: PaymentTransactionWhereInputArgument | null | undefined,
  paperReviews?: PaperReviewWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  paymentTransactionsReferences?: UserReferenceInPaymentTransactionWhereInputArgument | null | undefined,
  recordedAttendanceEntries?: AttendanceEntryWhereInputArgument | null | undefined,
  reviewerSnippets?: ReviewerSnippetWhereInputArgument | null | undefined,
  singleParticipant?: SingleParticipantWhereInputArgument | null | undefined,
  surveyAnswers?: SurveyAnswerWhereInputArgument | null | undefined,
  teamMember?: TeamMemberWhereInputArgument | null | undefined,
  waitingListEntry?: WaitingListEntryWhereInputArgument | null | undefined,
  AND?: UserWhereInputArgument[] | null | undefined,
  OR?: UserWhereInputArgument[] | null | undefined,
  NOT?: UserWhereInputArgument | null | undefined
};

export type WaitingListEntry = {
  id: ID,
  createdAt: DateTime,
  updatedAt: DateTime,
  conferenceId: ID,
  userId: ID,
  schoolId: ID | null,
  experience: String,
  motivation: String,
  requests: String | null,
  assignedAt: DateTime | null,
  hidden: Boolean,
  /**
   * Get the conference related to this waitingListEntry
   */
  conference: (p?: {
    where?: ConferenceWhereInputArgument | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined
  }) => Conference,
  /**
   * Get the school related to this waitingListEntry
   */
  school: (p?: {
    where?: SchoolWhereInputArgument | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined
  }) => School | null,
  /**
   * Get the user related to this waitingListEntry
   */
  user: (p?: {
    where?: UserWhereInputArgument | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined
  }) => User
};

export type WaitingListEntryOrderInputArgument = {
  id?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  schoolId?: SortingParameter | null | undefined,
  experience?: SortingParameter | null | undefined,
  motivation?: SortingParameter | null | undefined,
  requests?: SortingParameter | null | undefined,
  assignedAt?: SortingParameter | null | undefined,
  hidden?: SortingParameter | null | undefined,
  /**
   * Sorts what the other fields leave equal. Says the order where keys may lose theirs
   */
  THEN?: WaitingListEntryOrderInputArgument | null | undefined
};

/**
 * A column of waitingListEntry the search can look at
 */
export type WaitingListEntrySearchFieldEnum = "id" | "conferenceId" | "userId" | "schoolId" | "experience" | "motivation" | "requests";

/**
 * Finds rows similar to `term`, closest first
 */
export type WaitingListEntrySearchInputArgument = {
  term: String,
  /**
   * Only these columns; all searchable columns without
   */
  fields?: WaitingListEntrySearchFieldEnum[] | null | undefined
};

export type WaitingListEntryWhereInputArgument = {
  id?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  schoolId?: IDWhereInputArgument | null | undefined,
  experience?: StringWhereInputArgument | null | undefined,
  motivation?: StringWhereInputArgument | null | undefined,
  requests?: StringWhereInputArgument | null | undefined,
  assignedAt?: DateTimeWhereInputArgument | null | undefined,
  hidden?: BooleanWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  AND?: WaitingListEntryWhereInputArgument[] | null | undefined,
  OR?: WaitingListEntryWhereInputArgument[] | null | undefined,
  NOT?: WaitingListEntryWhereInputArgument | null | undefined
};

export type WebhookFireStatusEnum = "SENDING" | "SENT" | "FAILED";

/**
 * How a webhook answered: `SENT` (2xx), `WAIT` (429, it is tried again later), `DISABLE` (the token or address is wrong: a paper call switches it off), `FAILED` (anything else, or nobody answered).
 */
export type WebhookOutcome = "SENT" | "WAIT" | "DISABLE" | "FAILED";

/**
 * How the test of a webhook went.
 */
export type WebhookTestResult = {
  /**
   * The HTTP status; 0 when nobody answered.
   */
  status: Int,
  outcome: WebhookOutcome,
  /**
   * For a Claude Code routine: the session the test started.
   */
  sessionUrl: String | null,
  /**
   * What the target answered, shortened, when it did not take the test.
   */
  message: String | null
};

export const defaultOptions: ConstructorParameters<typeof UrqlClient>[0] = {
  url: "/api/graphql",
  fetchSubscriptions: true,
  exchanges: [
    cacheExchange({
      schema,
      keys: {
        AccountActionResult: () => null,
        Address: () => null,
        AgeNotice: () => null,
        AgendaItemCommitteeText: () => null,
        AiAssistantConference: () => null,
        AnnouncementAudienceCounts: () => null,
        ApplicationBlocker: () => null,
        Certificate: () => null,
        ChasePresence: () => null,
        ChasePresenceParticipant: () => null,
        ChatContact: () => null,
        ChatCounts: () => null,
        ChatGroupOption: () => null,
        ChatInboxOption: () => null,
        ChatPerson: () => null,
        CollectiveGroup: () => null,
        CollectiveGroupMember: () => null,
        ConferenceFeatureContent: () => null,
        ConferenceSchools: () => null,
        CreateInvitationsResult: () => null,
        CreatePaperReviewResult: () => null,
        DataTableGroup: () => null,
        DataTablePage: () => null,
        EmailKindStats: () => null,
        EmailPreview: () => null,
        EmailStatusResult: () => null,
        EntranceSummary: () => null,
        FlagCollectionData: () => null,
        FlagCollectionStats: () => null,
        GuideCommitteeMatrixView: () => null,
        GuideEntryView: () => null,
        GuideFileUrl: () => null,
        GuideHeadingView: () => null,
        GuideMarkdown: () => null,
        GuideMatrixCell: () => null,
        GuideMatrixRow: () => null,
        GuideOutlineDraftChange: () => null,
        GuidePagePublishPreview: () => null,
        GuidePendingChanges: () => null,
        GuidePublishedChanges: () => null,
        GuideReaderGroupView: () => null,
        GuideReaderPage: () => null,
        GuideSectionView: () => null,
        GuideView: () => null,
        GuideVisibilityRow: () => null,
        GuideVisibilityView: () => null,
        ImpersonationStatus: () => null,
        ImpersonationUser: () => null,
        InvitationError: () => null,
        InvitationLetterAddress: () => null,
        InvitationLetterOptions: () => null,
        InvitationLetterPerson: () => null,
        InvitationLetterTexts: () => null,
        JWK: () => null,
        ManagedAccount: () => null,
        MyReviewStats: () => null,
        MyScanners: () => null,
        MyUnassignedScans: () => null,
        NametagBin: () => null,
        NametagBinGroup: () => null,
        Nation: (data) => data.alpha3Code as string | null,
        NsaCard: () => null,
        OfflineUser: () => null,
        OfflineUserRefresh: () => null,
        OfflineUserSsoIdentity: () => null,
        OpenEmailCount: () => null,
        OwnNametagTable: () => null,
        PaperReviewDraftSave: () => null,
        PersonEmail: () => null,
        PlausibilityResult: () => null,
        PossibleDuplicateAttendance: () => null,
        PreviewConferenceSupervisor: () => null,
        RegeneratedInvitation: () => null,
        ReviewDraftInProgress: () => null,
        ReviewFeedbackGroup: () => null,
        ReviewFeedbackReviewerSpread: () => null,
        ReviewFeedbackStatistics: () => null,
        ReviewFeedbackTagCount: () => null,
        ReviewedPaper: () => null,
        ReviewedPaperSetting: () => null,
        ReviewerStat: () => null,
        SavedPaperReviewDraft: () => null,
        ScanLookupResult: () => null,
        SchoolApplicants: () => null,
        SchoolConferenceMetrics: () => null,
        SeatPlanningAssignedRole: () => null,
        SeatPlanningAssignments: () => null,
        SeatPlanningCommitteeSeat: () => null,
        SendPersonEmailResult: () => null,
        SightingDeck: () => null,
        SightingDeckCounts: () => null,
        SightingSchool: () => null,
        SignedCode: () => null,
        SignedCodeKey: () => null,
        StatisticsMaskedCount: () => null,
        StatisticsMessageCommitteeInbox: () => null,
        StatisticsMessageDay: () => null,
        StatisticsMessageEdge: () => null,
        StatisticsMessageHour: () => null,
        StatisticsMessageInboxes: () => null,
        StatisticsMessageNetwork: () => null,
        StatisticsMessageNode: () => null,
        StatisticsMessageReach: () => null,
        StatisticsMessageResponses: () => null,
        StatisticsMessagesPerKindChats: () => null,
        StatisticsMessagesPerKindMessages: () => null,
        StatisticsResult: () => null,
        StatisticsResultAddresses: () => null,
        StatisticsResultAge: () => null,
        StatisticsResultAgeCategoryBreakdown: () => null,
        StatisticsResultAgeCategoryStats: () => null,
        StatisticsResultAgeCommitteeStats: () => null,
        StatisticsResultAgeDistributionEntry: () => null,
        StatisticsResultAgeOverall: () => null,
        StatisticsResultCommitteeFillRate: () => null,
        StatisticsResultCountdowns: () => null,
        StatisticsResultMessages: () => null,
        StatisticsResultNationality: () => null,
        StatisticsResultPaperStats: () => null,
        StatisticsResultPapersByCommittee: () => null,
        StatisticsResultPapersByStatus: () => null,
        StatisticsResultPapersByType: () => null,
        StatisticsResultPaymentTransferDay: () => null,
        StatisticsResultPaymentTransfers: () => null,
        StatisticsResultPostalPaymentProgress: () => null,
        StatisticsResultPostalShipmentDay: () => null,
        StatisticsResultPostalShipments: () => null,
        StatisticsResultRegistered: () => null,
        StatisticsResultRegisteredDelegationMembers: () => null,
        StatisticsResultRegisteredDelegations: () => null,
        StatisticsResultRegisteredParticipantDiet: () => null,
        StatisticsResultRegisteredParticipantDietVariations: () => null,
        StatisticsResultRegisteredParticipantGender: () => null,
        StatisticsResultRegisteredParticipantGenderVariations: () => null,
        StatisticsResultRegisteredSingleParticipants: () => null,
        StatisticsResultRegisteredSingleParticipantsByRole: () => null,
        StatisticsResultRegistrationTimeline: () => null,
        StatisticsResultRoleBased: () => null,
        StatisticsResultRolePopularity: () => null,
        StatisticsResultRoleWishRank: () => null,
        StatisticsResultRoleWishes: () => null,
        StatisticsResultSchool: () => null,
        StatisticsResultSeats: () => null,
        StatisticsResultSeatsOfKind: () => null,
        StatisticsResultSupervisorStats: () => null,
        StatisticsResultTransitBucket: () => null,
        StatisticsResultWaitingList: () => null,
        TeamKickoffCounts: () => null,
        UnlockedPieceData: () => null,
        UpdateAllConferenceParticipantsResponse: () => null,
        WebhookTestResult: () => null,
      },
    }),
    rumbleExchange,
    fetchExchange,
  ],
  fetchOptions: {
    credentials: "include",
  },
  requestPolicy: "cache-and-network",
};

const clientOn = (urqlClient: UrqlClient | ResettableClient | ExportedClient) => ({
  /**
   * Runs a mutation. Pass its arguments under `__args` and pick the fields
   * to return.
   *
   * @example
   * ```ts
   * await client.mutate.updateUser({ __args: { id, name }, id: true });
   * ```
   */
  mutate: makeMutation<Mutation, 'id'>({
    urqlClient,
    schema,
    autoIncludeIdField: 'id',
  }),

  /**
   * Subscribes to updates. The queries of a table have a twin here that sends
   * its result again whenever it changes. Await it for the first result,
   * subscribe to it for the rest.
   *
   * @example
   * ```ts
   * const users = await client.subscribe.users({ id: true, name: true });
   * users.subscribe((u) => console.log(u));
   * ```
   */
  subscribe: makeSubscription<Subscription, false, 'id'>({
    urqlClient,
    schema,
    autoIncludeIdField: 'id',
  }),

  /**
   * Fetches data. Pick the fields you need.
   *
   * @example
   * ```ts
   * const users = await client.query.users({ id: true, name: true });
   * ```
   */
  query: makeQuery<Query, false, 'id'>({
    urqlClient,
    schema,
    autoIncludeIdField: 'id',
  }),
});

/**
 * Makes a client on an urql client of yours. A server needs one per request,
 * as an urql client shares its cache and its running requests with everyone who
 * uses it.
 */
export const createClient = (urqlClient: UrqlClient | ResettableClient) =>
  clientOn(urqlClient);

/**
 * The client of the page. Where there is none, as on a server, use
 * `createClient`: this one is the same for all requests.
 */
export const client = clientOn(new ExportedClient(urqlClient));
