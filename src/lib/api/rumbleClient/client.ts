// This file is auto-generated. Do not edit manually.
// @generated
/* eslint-disable */
// biome-ignore-all lint: This file is auto-generated
// biome-ignore-all assist: This file is auto-generated
// biome-ignore-all syntax: This file is auto-generated
import { urqlClient } from "../client";
import { Client, fetchExchange } from '@urql/core';
import { cacheExchange } from '@urql/exchange-graphcache';
import { nativeDateExchange } from '@m1212e/rumble/client';
import { schema } from './schema';
import { makeLiveQuery, makeMutation, makeSubscription, makeQuery } from '@m1212e/rumble/client';

export type AccountActionResult = {
  complete: Boolean,
  mailError: String | null,
  mailSent: Boolean,
  resetLinkSent: Boolean,
  temporaryPassword: String | null    
};
		
export type AccountFactor = {
  agent: String | null,
  createdAt: DateTime | null,
  id: ID,
  lastUsedAt: DateTime | null,
  name: String | null,
  remainingCodes: Int | null,
  type: String    
};
		
export type AccountSignIn = {
  at: DateTime,
  device: String | null,
  id: ID,
  key: String,
  success: Boolean    
};
		
export type Accountaction = {
  actor: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  actorId: ID | null,
  complete: Boolean,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  detail: String | null,
  id: ID,
  kind: AccountactionkindEnum,
  reason: String,
  search_distance: Float | null,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  userId: ID    
};
		
export type AccountactionOrderInputArgument = {
  actorId?: SortingParameter | null | undefined,
  complete?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  detail?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  reason?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type AccountactionSearchFieldEnum = "actorId" | "conferenceId" | "detail" | "id" | "reason" | "userId";
		
export type AccountactionSearchInputArgument = {
  fields?: AccountactionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AccountactionWhereInputArgument = {
  AND?: AccountactionWhereInputArgument[] | undefined,
  NOT?: AccountactionWhereInputArgument | null | undefined,
  OR?: AccountactionWhereInputArgument[] | undefined,
  actor?: UserWhereInputArgument | null | undefined,
  actorId?: IDWhereInputArgument | null | undefined,
  complete?: BooleanWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  detail?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: AccountactionkindEnum | null | undefined,
  reason?: StringWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type AccountactionkindEnum = "FACTOR_REMOVED" | "IDENTITY_UNLINKED" | "PASSWORD_RESET" | "RESET_LINK_SENT" | "SIGNED_OUT" | "SUSPENDED" | "UNSUSPENDED";
		
export type Address = {
  countryCode: String | null,
  locality: String | null,
  postalCode: String | null,
  region: String | null,
  streetAddress: String | null    
};
		
export type AddressInput = {
  countryCode: String,
  locality?: String | null | undefined,
  postalCode?: String | null | undefined,
  region?: String | null | undefined,
  streetAddress: String    
};
		
export type AdministrativestatusEnum = "DONE" | "NEEDS_HUMAN_REVIEW" | "PENDING" | "PROBLEM";
		
export type AgeIssue = "shouldBeSupervisor" | "shouldNotBeSupervisor" | "tooOld" | "tooYoung";
		
export type AgeNotice = {
  age: Int,
  issue: AgeIssue,
  participantMaxAge: Int | null,
  participantMinAge: Int | null,
  supervisorMinAge: Int | null    
};
		
export type AgeRole = "participant" | "supervisor";
		
export type AgendaItemCommitteeText = {
  markdown: String,
  omittedBlocks: String[],
  pageId: ID,
  pdfUrl: String | null,
  publishedAt: DateTime,
  title: String,
  versionNumber: Int    
};
		
export type AgendaItemPaperGroup = {
  agendaItem: () => Committeeagendaitem,
  papers: () => Paper[]    
};
		
export type AiAssistantConference = {
  canSwitch: Boolean,
  conferenceId: ID,
  teamRoles: TeamroleEnum[]    
};
		
export type Announcement = {
  attachments: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AnnouncementattachmentOrderInputArgument | null | undefined,
    search?: AnnouncementattachmentSearchInputArgument | null | undefined,
    where?: AnnouncementattachmentWhereInputArgument | null | undefined
  }) => Announcementattachment[],
  audiences: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AnnouncementaudienceOrderInputArgument | null | undefined,
    search?: AnnouncementaudienceSearchInputArgument | null | undefined,
    where?: AnnouncementaudienceWhereInputArgument | null | undefined
  }) => Announcementaudience[],
  author: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  authorId: ID | null,
  body: String,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  editedAt: DateTime | null,
  id: ID,
  importance: AnnouncementimportanceEnum,
  mailIncludesText: Boolean,
  mailRevision: Int,
  mailSince: DateTime | null,
  notifyByMail: Boolean,
  pinned: Boolean,
  publishAt: DateTime | null,
  publishedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  publishedById: ID | null,
  readCount: Int,
  recipientCount: Int,
  releaseAnnounced: Boolean,
  search_distance: Float | null,
  signature: String | null,
  state: String,
  status: AnnouncementstatusEnum,
  title: String,
  updatedAt: DateTime,
  visibleUntil: DateTime | null    
};
		
export type AnnouncementAudienceCounts = {
  delegates: Int,
  singleParticipants: Int,
  supervisors: Int,
  team: Int,
  total: Int,
  waitingList: Int    
};
		
export type AnnouncementAudienceInput = {
  committeeId?: ID | null | undefined,
  kind: AnnouncementaudiencekindEnum,
  roleId?: ID | null | undefined,
  surveyOptionId?: ID | null | undefined,
  teamRole?: TeamroleEnum | null | undefined    
};
		
export type AnnouncementFeedAttachment = {
  fileName: String | null,
  id: ID,
  mimeType: String,
  size: Int,
  url: String    
};
		
export type AnnouncementFeedItem = {
  attachments: () => AnnouncementFeedAttachment[],
  body: String,
  editedAt: DateTime | null,
  id: ID,
  importance: AnnouncementimportanceEnum,
  pinned: Boolean,
  publishAt: DateTime,
  read: Boolean,
  signature: String | null,
  title: String    
};
		
export type AnnouncementOrderInputArgument = {
  authorId?: SortingParameter | null | undefined,
  body?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  editedAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  importance?: SortingParameter | null | undefined,
  mailIncludesText?: SortingParameter | null | undefined,
  mailRevision?: SortingParameter | null | undefined,
  mailSince?: SortingParameter | null | undefined,
  notifyByMail?: SortingParameter | null | undefined,
  pinned?: SortingParameter | null | undefined,
  publishAt?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  releaseAnnounced?: SortingParameter | null | undefined,
  signature?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  visibleUntil?: SortingParameter | null | undefined    
};
		
export type AnnouncementSearchFieldEnum = "authorId" | "body" | "conferenceId" | "id" | "publishedById" | "signature" | "title";
		
export type AnnouncementSearchInputArgument = {
  fields?: AnnouncementSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AnnouncementWhereInputArgument = {
  AND?: AnnouncementWhereInputArgument[] | undefined,
  NOT?: AnnouncementWhereInputArgument | null | undefined,
  OR?: AnnouncementWhereInputArgument[] | undefined,
  attachments?: AnnouncementattachmentWhereInputArgument | null | undefined,
  audiences?: AnnouncementaudienceWhereInputArgument | null | undefined,
  author?: UserWhereInputArgument | null | undefined,
  authorId?: IDWhereInputArgument | null | undefined,
  body?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  editedAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  importance?: AnnouncementimportanceEnum | null | undefined,
  mailIncludesText?: BooleanWhereInputArgument | null | undefined,
  mailRevision?: IntWhereInputArgument | null | undefined,
  mailSince?: DateTimeWhereInputArgument | null | undefined,
  notifyByMail?: BooleanWhereInputArgument | null | undefined,
  pinned?: BooleanWhereInputArgument | null | undefined,
  publishAt?: DateTimeWhereInputArgument | null | undefined,
  publishedBy?: UserWhereInputArgument | null | undefined,
  publishedById?: IDWhereInputArgument | null | undefined,
  releaseAnnounced?: BooleanWhereInputArgument | null | undefined,
  signature?: StringWhereInputArgument | null | undefined,
  status?: AnnouncementstatusEnum | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  visibleUntil?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Announcementattachment = {
  announcement: (p?: {
    orderBy?: AnnouncementOrderInputArgument | null | undefined,
    where?: AnnouncementWhereInputArgument | null | undefined
  }) => Announcement,
  announcementId: ID,
  createdAt: DateTime,
  file: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile,
  fileId: ID,
  id: ID,
  position: Int,
  search_distance: Float | null    
};
		
export type AnnouncementattachmentOrderInputArgument = {
  announcementId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  position?: SortingParameter | null | undefined    
};
		
export type AnnouncementattachmentSearchFieldEnum = "announcementId" | "fileId" | "id";
		
export type AnnouncementattachmentSearchInputArgument = {
  fields?: AnnouncementattachmentSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AnnouncementattachmentWhereInputArgument = {
  AND?: AnnouncementattachmentWhereInputArgument[] | undefined,
  NOT?: AnnouncementattachmentWhereInputArgument | null | undefined,
  OR?: AnnouncementattachmentWhereInputArgument[] | undefined,
  announcement?: AnnouncementWhereInputArgument | null | undefined,
  announcementId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  file?: StoredfileWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  position?: IntWhereInputArgument | null | undefined    
};
		
export type Announcementaudience = {
  announcement: (p?: {
    orderBy?: AnnouncementOrderInputArgument | null | undefined,
    where?: AnnouncementWhereInputArgument | null | undefined
  }) => Announcement,
  announcementId: ID,
  committee: (p?: {
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee | null,
  committeeId: ID | null,
  createdAt: DateTime,
  id: ID,
  kind: AnnouncementaudiencekindEnum,
  role: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  roleId: ID | null,
  search_distance: Float | null,
  surveyOption: (p?: {
    orderBy?: SurveyoptionOrderInputArgument | null | undefined,
    where?: SurveyoptionWhereInputArgument | null | undefined
  }) => Surveyoption | null,
  surveyOptionId: ID | null,
  teamRole: TeamroleEnum | null    
};
		
export type AnnouncementaudienceOrderInputArgument = {
  announcementId?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  surveyOptionId?: SortingParameter | null | undefined,
  teamRole?: SortingParameter | null | undefined    
};
		
export type AnnouncementaudienceSearchFieldEnum = "announcementId" | "committeeId" | "id" | "roleId" | "surveyOptionId";
		
export type AnnouncementaudienceSearchInputArgument = {
  fields?: AnnouncementaudienceSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AnnouncementaudienceWhereInputArgument = {
  AND?: AnnouncementaudienceWhereInputArgument[] | undefined,
  NOT?: AnnouncementaudienceWhereInputArgument | null | undefined,
  OR?: AnnouncementaudienceWhereInputArgument[] | undefined,
  announcement?: AnnouncementWhereInputArgument | null | undefined,
  announcementId?: IDWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: AnnouncementaudiencekindEnum | null | undefined,
  role?: ConferenceroleWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  surveyOption?: SurveyoptionWhereInputArgument | null | undefined,
  surveyOptionId?: IDWhereInputArgument | null | undefined,
  teamRole?: TeamroleEnum | null | undefined    
};
		
export type AnnouncementaudiencekindEnum = "ADULTS" | "APPLICANTS" | "COMMITTEE" | "DELEGATES" | "EVERYONE" | "MINORS" | "PAPERWORK_OPEN" | "PAYMENT_OPEN" | "ROLE" | "SEATED" | "SINGLE_PARTICIPANTS" | "SUPERVISORS" | "SURVEY_OPTION" | "TEAM" | "WAITING_LIST";
		
export type AnnouncementimportanceEnum = "IMPORTANT" | "NORMAL" | "URGENT";
		
export type AnnouncementstatusEnum = "ARCHIVED" | "DRAFT" | "PUBLISHED";
		
export type ApplicationBlocker = {
  ageIssue: AgeIssue | null,
  invalidFields: ProfileField[],
  user: () => User | null,
  userId: ID    
};
		
export type AssignmentSplitPartInput = {
  memberIds?: ID[] | undefined    
};
		
export type AssignmentexperienceeffectEnum = "SEATING_ONLY" | "WISHES_AND_SEATING";
		
export type AssignmentmarkeffectEnum = "SEATING_ONLY" | "WISHES_AND_SEATING";
		
export type Assignmentreview = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  delegation: (p?: {
    orderBy?: DelegationOrderInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation | null,
  delegationId: ID | null,
  disqualified: Boolean,
  evaluation: Float | null,
  flagged: Boolean,
  id: ID,
  note: String | null,
  prioritizedRole: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  prioritizedRoleId: ID | null,
  required: Boolean,
  search_distance: Float | null,
  singleParticipant: (p?: {
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant | null,
  singleParticipantId: ID | null,
  updatedAt: DateTime    
};
		
export type AssignmentreviewOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  disqualified?: SortingParameter | null | undefined,
  evaluation?: SortingParameter | null | undefined,
  flagged?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  note?: SortingParameter | null | undefined,
  prioritizedRoleId?: SortingParameter | null | undefined,
  required?: SortingParameter | null | undefined,
  singleParticipantId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type AssignmentreviewSearchFieldEnum = "conferenceId" | "delegationId" | "id" | "note" | "prioritizedRoleId" | "singleParticipantId";
		
export type AssignmentreviewSearchInputArgument = {
  fields?: AssignmentreviewSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AssignmentreviewWhereInputArgument = {
  AND?: AssignmentreviewWhereInputArgument[] | undefined,
  NOT?: AssignmentreviewWhereInputArgument | null | undefined,
  OR?: AssignmentreviewWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  disqualified?: BooleanWhereInputArgument | null | undefined,
  evaluation?: FloatWhereInputArgument | null | undefined,
  flagged?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  note?: StringWhereInputArgument | null | undefined,
  prioritizedRole?: ConferenceroleWhereInputArgument | null | undefined,
  prioritizedRoleId?: IDWhereInputArgument | null | undefined,
  required?: BooleanWhereInputArgument | null | undefined,
  singleParticipant?: SingleparticipantWhereInputArgument | null | undefined,
  singleParticipantId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Assignmentsinglerole = {
  createdAt: DateTime,
  id: ID,
  role: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  roleId: ID | null,
  search_distance: Float | null,
  singleParticipant: (p?: {
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant,
  singleParticipantId: ID,
  updatedAt: DateTime    
};
		
export type AssignmentsingleroleOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  singleParticipantId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type AssignmentsingleroleSearchFieldEnum = "id" | "roleId" | "singleParticipantId";
		
export type AssignmentsingleroleSearchInputArgument = {
  fields?: AssignmentsingleroleSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AssignmentsingleroleWhereInputArgument = {
  AND?: AssignmentsingleroleWhereInputArgument[] | undefined,
  NOT?: AssignmentsingleroleWhereInputArgument | null | undefined,
  OR?: AssignmentsingleroleWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  role?: ConferenceroleWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  singleParticipant?: SingleparticipantWhereInputArgument | null | undefined,
  singleParticipantId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Assignmentunit = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  id: ID,
  members: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentunitmemberOrderInputArgument | null | undefined,
    search?: AssignmentunitmemberSearchInputArgument | null | undefined,
    where?: AssignmentunitmemberWhereInputArgument | null | undefined
  }) => Assignmentunitmember[],
  role: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  roleId: ID | null,
  search_distance: Float | null,
  sourceDelegation: (p?: {
    orderBy?: DelegationOrderInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation | null,
  sourceDelegationId: ID | null,
  sourceSingleParticipant: (p?: {
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant | null,
  sourceSingleParticipantId: ID | null,
  updatedAt: DateTime    
};
		
export type AssignmentunitOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  sourceDelegationId?: SortingParameter | null | undefined,
  sourceSingleParticipantId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type AssignmentunitSearchFieldEnum = "conferenceId" | "id" | "roleId" | "sourceDelegationId" | "sourceSingleParticipantId";
		
export type AssignmentunitSearchInputArgument = {
  fields?: AssignmentunitSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AssignmentunitWhereInputArgument = {
  AND?: AssignmentunitWhereInputArgument[] | undefined,
  NOT?: AssignmentunitWhereInputArgument | null | undefined,
  OR?: AssignmentunitWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  members?: AssignmentunitmemberWhereInputArgument | null | undefined,
  role?: ConferenceroleWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  sourceDelegation?: DelegationWhereInputArgument | null | undefined,
  sourceDelegationId?: IDWhereInputArgument | null | undefined,
  sourceSingleParticipant?: SingleparticipantWhereInputArgument | null | undefined,
  sourceSingleParticipantId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Assignmentunitmember = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  createdAt: DateTime,
  delegationMember: (p?: {
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember,
  delegationMemberId: ID,
  id: ID,
  search_distance: Float | null,
  unit: (p?: {
    orderBy?: AssignmentunitOrderInputArgument | null | undefined,
    where?: AssignmentunitWhereInputArgument | null | undefined
  }) => Assignmentunit,
  unitId: ID,
  updatedAt: DateTime    
};
		
export type AssignmentunitmemberOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  delegationMemberId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  unitId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type AssignmentunitmemberSearchFieldEnum = "delegationMemberId" | "id" | "unitId";
		
export type AssignmentunitmemberSearchInputArgument = {
  fields?: AssignmentunitmemberSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AssignmentunitmemberWhereInputArgument = {
  AND?: AssignmentunitmemberWhereInputArgument[] | undefined,
  NOT?: AssignmentunitmemberWhereInputArgument | null | undefined,
  OR?: AssignmentunitmemberWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegationMember?: DelegationmemberWhereInputArgument | null | undefined,
  delegationMemberId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  unit?: AssignmentunitWhereInputArgument | null | undefined,
  unitId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Assignmentweights = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  experienceEffect: AssignmentexperienceeffectEnum,
  experienceModifier: Float,
  id: ID,
  markBonus: Float,
  markEffect: AssignmentmarkeffectEnum,
  nullRating: Float,
  ratingFactor: Float,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type AssignmentweightsOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  experienceEffect?: SortingParameter | null | undefined,
  experienceModifier?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  markBonus?: SortingParameter | null | undefined,
  markEffect?: SortingParameter | null | undefined,
  nullRating?: SortingParameter | null | undefined,
  ratingFactor?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type AssignmentweightsSearchFieldEnum = "conferenceId" | "id";
		
export type AssignmentweightsSearchInputArgument = {
  fields?: AssignmentweightsSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AssignmentweightsWhereInputArgument = {
  AND?: AssignmentweightsWhereInputArgument[] | undefined,
  NOT?: AssignmentweightsWhereInputArgument | null | undefined,
  OR?: AssignmentweightsWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  experienceEffect?: AssignmentexperienceeffectEnum | null | undefined,
  experienceModifier?: FloatWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  markBonus?: FloatWhereInputArgument | null | undefined,
  markEffect?: AssignmentmarkeffectEnum | null | undefined,
  nullRating?: FloatWhereInputArgument | null | undefined,
  ratingFactor?: FloatWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Attendanceentry = {
  checkPassed: Boolean | null,
  conferenceParticipant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  conferenceParticipantId: ID,
  createdAt: DateTime,
  id: ID,
  recordedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  recordedById: ID,
  search_distance: Float | null,
  session: (p?: {
    orderBy?: AttendancesessionOrderInputArgument | null | undefined,
    where?: AttendancesessionWhereInputArgument | null | undefined
  }) => Attendancesession,
  sessionId: ID,
  timestamp: DateTime,
  updatedAt: DateTime    
};
		
export type AttendanceentryOrderInputArgument = {
  checkPassed?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  recordedById?: SortingParameter | null | undefined,
  sessionId?: SortingParameter | null | undefined,
  timestamp?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type AttendanceentrySearchFieldEnum = "conferenceParticipantId" | "id" | "recordedById" | "sessionId";
		
export type AttendanceentrySearchInputArgument = {
  fields?: AttendanceentrySearchFieldEnum[] | undefined,
  term: String    
};
		
export type AttendanceentryWhereInputArgument = {
  AND?: AttendanceentryWhereInputArgument[] | undefined,
  NOT?: AttendanceentryWhereInputArgument | null | undefined,
  OR?: AttendanceentryWhereInputArgument[] | undefined,
  checkPassed?: BooleanWhereInputArgument | null | undefined,
  conferenceParticipant?: ConferenceparticipantWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  recordedBy?: UserWhereInputArgument | null | undefined,
  recordedById?: IDWhereInputArgument | null | undefined,
  session?: AttendancesessionWhereInputArgument | null | undefined,
  sessionId?: IDWhereInputArgument | null | undefined,
  timestamp?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Attendancesession = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  createdBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  createdById: ID,
  endedAt: DateTime | null,
  entries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendanceentryOrderInputArgument | null | undefined,
    search?: AttendanceentrySearchInputArgument | null | undefined,
    where?: AttendanceentryWhereInputArgument | null | undefined
  }) => Attendanceentry[],
  entryCount: Int,
  id: ID,
  mode: AttendancesessionmodeEnum,
  occasion: String,
  search_distance: Float | null,
  showOnCertificate: Boolean,
  startedAt: DateTime,
  surveyOptions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyoptionOrderInputArgument | null | undefined,
    search?: SurveyoptionSearchInputArgument | null | undefined,
    where?: SurveyoptionWhereInputArgument | null | undefined
  }) => Surveyoption[],
  updatedAt: DateTime    
};
		
export type AttendancesessionOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  createdById?: SortingParameter | null | undefined,
  endedAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  mode?: SortingParameter | null | undefined,
  occasion?: SortingParameter | null | undefined,
  showOnCertificate?: SortingParameter | null | undefined,
  startedAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type AttendancesessionSearchFieldEnum = "conferenceId" | "createdById" | "id" | "occasion";
		
export type AttendancesessionSearchInputArgument = {
  fields?: AttendancesessionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type AttendancesessionWhereInputArgument = {
  AND?: AttendancesessionWhereInputArgument[] | undefined,
  NOT?: AttendancesessionWhereInputArgument | null | undefined,
  OR?: AttendancesessionWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  createdBy?: UserWhereInputArgument | null | undefined,
  createdById?: IDWhereInputArgument | null | undefined,
  endedAt?: DateTimeWhereInputArgument | null | undefined,
  entries?: AttendanceentryWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  mode?: AttendancesessionmodeEnum | null | undefined,
  occasion?: StringWhereInputArgument | null | undefined,
  showOnCertificate?: BooleanWhereInputArgument | null | undefined,
  startedAt?: DateTimeWhereInputArgument | null | undefined,
  surveyOptions?: SurveyoptionWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type AttendancesessionmodeEnum = "BADGE" | "CHECK" | "RECORD";
		
export type Banktransfer = {
  amount: Float,
  bookedAt: DateTime,
  counterparty: String | null,
  createdAt: DateTime,
  externalId: Int,
  id: ID,
  paymentTransaction: (p?: {
    orderBy?: PaymenttransactionOrderInputArgument | null | undefined,
    where?: PaymenttransactionWhereInputArgument | null | undefined
  }) => Paymenttransaction,
  paymentTransactionId: ID,
  purpose: String | null,
  result: BanktransferresultEnum,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type BanktransferOrderInputArgument = {
  amount?: SortingParameter | null | undefined,
  bookedAt?: SortingParameter | null | undefined,
  counterparty?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  externalId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  paymentTransactionId?: SortingParameter | null | undefined,
  purpose?: SortingParameter | null | undefined,
  result?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type BanktransferSearchFieldEnum = "counterparty" | "id" | "paymentTransactionId" | "purpose";
		
export type BanktransferSearchInputArgument = {
  fields?: BanktransferSearchFieldEnum[] | undefined,
  term: String    
};
		
export type BanktransferWhereInputArgument = {
  AND?: BanktransferWhereInputArgument[] | undefined,
  NOT?: BanktransferWhereInputArgument | null | undefined,
  OR?: BanktransferWhereInputArgument[] | undefined,
  amount?: FloatWhereInputArgument | null | undefined,
  bookedAt?: DateTimeWhereInputArgument | null | undefined,
  counterparty?: StringWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  externalId?: IntWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  paymentTransaction?: PaymenttransactionWhereInputArgument | null | undefined,
  paymentTransactionId?: IDWhereInputArgument | null | undefined,
  purpose?: StringWhereInputArgument | null | undefined,
  result?: BanktransferresultEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type BanktransferresultEnum = "ALREADY_RECEIVED" | "AMOUNT_MISMATCH" | "RECEIVED";
		
export type BigInt = unknown;
		
export type BigIntWhereInputArgument = {
  AND?: BigIntWhereInputArgument[] | undefined,
  NOT?: BigIntWhereInputArgument | null | undefined,
  OR?: BigIntWhereInputArgument[] | undefined,
  eq?: BigInt | null | undefined,
  gt?: BigInt | null | undefined,
  gte?: BigInt | null | undefined,
  in?: BigInt[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  lt?: BigInt | null | undefined,
  lte?: BigInt | null | undefined,
  ne?: BigInt | null | undefined,
  notIn?: BigInt[] | undefined    
};
		
export type Boolean = boolean;
		
export type BooleanWhereInputArgument = {
  AND?: BooleanWhereInputArgument[] | undefined,
  NOT?: BooleanWhereInputArgument | null | undefined,
  OR?: BooleanWhereInputArgument[] | undefined,
  arrayContained?: Boolean[] | undefined,
  arrayContains?: Boolean[] | undefined,
  arrayOverlaps?: Boolean[] | undefined,
  eq?: Boolean | null | undefined,
  in?: Boolean[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  ne?: Boolean | null | undefined,
  notIn?: Boolean[] | undefined    
};
		
export type Bytes = unknown;
		
export type Calendarday = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  date: Date,
  entries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendarentryOrderInputArgument | null | undefined,
    search?: CalendarentrySearchInputArgument | null | undefined,
    where?: CalendarentryWhereInputArgument | null | undefined
  }) => Calendarentry[],
  id: ID,
  name: String,
  search_distance: Float | null,
  tracks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendartrackOrderInputArgument | null | undefined,
    search?: CalendartrackSearchInputArgument | null | undefined,
    where?: CalendartrackWhereInputArgument | null | undefined
  }) => Calendartrack[],
  updatedAt: DateTime    
};
		
export type CalendardayOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  date?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type CalendardaySearchFieldEnum = "conferenceId" | "id" | "name";
		
export type CalendardaySearchInputArgument = {
  fields?: CalendardaySearchFieldEnum[] | undefined,
  term: String    
};
		
export type CalendardayWhereInputArgument = {
  AND?: CalendardayWhereInputArgument[] | undefined,
  NOT?: CalendardayWhereInputArgument | null | undefined,
  OR?: CalendardayWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  date?: DateWhereInputArgument | null | undefined,
  entries?: CalendarentryWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  tracks?: CalendartrackWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Calendarentry = {
  calendarDay: (p?: {
    orderBy?: CalendardayOrderInputArgument | null | undefined,
    where?: CalendardayWhereInputArgument | null | undefined
  }) => Calendarday,
  calendarDayId: ID,
  color: CalendarentrycolorEnum,
  createdAt: DateTime,
  description: String | null,
  endTime: DateTime,
  icon: String | null,
  id: ID,
  name: String,
  place: (p?: {
    orderBy?: PlaceOrderInputArgument | null | undefined,
    where?: PlaceWhereInputArgument | null | undefined
  }) => Place | null,
  placeId: ID | null,
  room: String | null,
  search_distance: Float | null,
  startTime: DateTime,
  surveyOptions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyoptionOrderInputArgument | null | undefined,
    search?: SurveyoptionSearchInputArgument | null | undefined,
    where?: SurveyoptionWhereInputArgument | null | undefined
  }) => Surveyoption[],
  tracks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendartrackOrderInputArgument | null | undefined,
    search?: CalendartrackSearchInputArgument | null | undefined,
    where?: CalendartrackWhereInputArgument | null | undefined
  }) => Calendartrack[],
  updatedAt: DateTime    
};
		
export type CalendarentryOrderInputArgument = {
  calendarDayId?: SortingParameter | null | undefined,
  color?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  endTime?: SortingParameter | null | undefined,
  icon?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  placeId?: SortingParameter | null | undefined,
  room?: SortingParameter | null | undefined,
  startTime?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type CalendarentrySearchFieldEnum = "calendarDayId" | "description" | "icon" | "id" | "name" | "placeId" | "room";
		
export type CalendarentrySearchInputArgument = {
  fields?: CalendarentrySearchFieldEnum[] | undefined,
  term: String    
};
		
export type CalendarentryWhereInputArgument = {
  AND?: CalendarentryWhereInputArgument[] | undefined,
  NOT?: CalendarentryWhereInputArgument | null | undefined,
  OR?: CalendarentryWhereInputArgument[] | undefined,
  calendarDay?: CalendardayWhereInputArgument | null | undefined,
  calendarDayId?: IDWhereInputArgument | null | undefined,
  color?: CalendarentrycolorEnum | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  endTime?: DateTimeWhereInputArgument | null | undefined,
  icon?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  place?: PlaceWhereInputArgument | null | undefined,
  placeId?: IDWhereInputArgument | null | undefined,
  room?: StringWhereInputArgument | null | undefined,
  startTime?: DateTimeWhereInputArgument | null | undefined,
  surveyOptions?: SurveyoptionWhereInputArgument | null | undefined,
  tracks?: CalendartrackWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type CalendarentrycolorEnum = "BREAK" | "CEREMONY" | "HIGHLIGHT" | "INFO" | "LOGISTICS" | "SESSION" | "SOCIAL" | "WORKSHOP";
		
export type Calendartrack = {
  calendarDays: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendardayOrderInputArgument | null | undefined,
    search?: CalendardaySearchInputArgument | null | undefined,
    where?: CalendardayWhereInputArgument | null | undefined
  }) => Calendarday[],
  committees: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  conferenceRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    search?: ConferenceroleSearchInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole[],
  createdAt: DateTime,
  description: String | null,
  entries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendarentryOrderInputArgument | null | undefined,
    search?: CalendarentrySearchInputArgument | null | undefined,
    where?: CalendarentryWhereInputArgument | null | undefined
  }) => Calendarentry[],
  id: ID,
  name: String,
  search_distance: Float | null,
  sortOrder: Int,
  updatedAt: DateTime    
};
		
export type CalendartrackOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  sortOrder?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type CalendartrackSearchFieldEnum = "conferenceId" | "description" | "id" | "name";
		
export type CalendartrackSearchInputArgument = {
  fields?: CalendartrackSearchFieldEnum[] | undefined,
  term: String    
};
		
export type CalendartrackWhereInputArgument = {
  AND?: CalendartrackWhereInputArgument[] | undefined,
  NOT?: CalendartrackWhereInputArgument | null | undefined,
  OR?: CalendartrackWhereInputArgument[] | undefined,
  calendarDays?: CalendardayWhereInputArgument | null | undefined,
  committees?: CommitteeWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  conferenceRoles?: ConferenceroleWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  entries?: CalendarentryWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  sortOrder?: IntWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Certificate = {
  code: String | null,
  fullName: String | null,
  sessions: String[]    
};
		
export type ChasePresence = {
  conferenceId: ID,
  exportedAt: String,
  participants: () => ChasePresenceParticipant[]    
};
		
export type ChasePresenceEvent = {
  committeeId: ID,
  id: ID,
  present: Boolean,
  timestamp: String,
  type: String    
};
		
export type ChasePresenceParticipant = {
  committeeId: ID | null,
  email: String,
  events: () => ChasePresenceEvent[],
  kind: String,
  representation: () => ChasePresenceRepresentation | null    
};
		
export type ChasePresenceRepresentation = {
  alpha2Code: String | null,
  alpha3Code: String | null,
  icon: String | null,
  id: ID,
  name: String | null,
  type: String    
};
		
export type Chat = {
  archived: Boolean,
  blockedByMe: Boolean,
  committee: (p?: {
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee | null,
  committeeId: ID | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  contacts: () => ChatContact[],
  createdAt: DateTime,
  delegation: (p?: {
    orderBy?: DelegationOrderInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation | null,
  delegationId: ID | null,
  id: ID,
  inbox: ChatinboxEnum | null,
  kind: ChatkindEnum,
  lastMessageAt: DateTime | null,
  lastMessagePreview: String | null,
  lastParticipantMessageAt: DateTime | null,
  messages: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatmessageOrderInputArgument | null | undefined,
    search?: ChatmessageSearchInputArgument | null | undefined,
    where?: ChatmessageWhereInputArgument | null | undefined
  }) => Chatmessage[],
  muted: Boolean,
  otherParticipant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant | null,
  otherParticipantId: ID | null,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant | null,
  participantId: ID | null,
  people: () => ChatPerson[],
  reports: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatreportOrderInputArgument | null | undefined,
    search?: ChatreportSearchInputArgument | null | undefined,
    where?: ChatreportWhereInputArgument | null | undefined
  }) => Chatreport[],
  role: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  roleId: ID | null,
  search_distance: Float | null,
  side: String,
  teamArchivedAt: DateTime | null,
  teamReadAt: DateTime | null,
  trustedPersonName: String | null,
  trustedUserId: ID | null,
  underReview: Boolean,
  unreadCount: Int,
  updatedAt: DateTime,
  writeRefusal: String | null    
};
		
export type ChatContact = {
  committeeAbbreviation: String | null,
  committeeId: ID | null,
  committeeName: String | null,
  nationAlpha2Code: String | null,
  nationAlpha3Code: String | null,
  ordinal: Int | null,
  participantId: ID,
  roleAbbreviation: String | null,
  roleIcon: String | null,
  roleId: ID,
  roleKind: String,
  roleName: String | null,
  suspended: Boolean | null,
  userId: ID | null    
};
		
export type ChatGroupOption = {
  asTeam: Boolean,
  chatId: ID | null,
  committeeAbbreviation: String | null,
  committeeId: ID | null,
  committeeName: String | null,
  kind: String,
  roleIcon: String | null,
  roleId: ID | null,
  roleName: String | null    
};
		
export type ChatInboxOption = {
  chatId: ID | null,
  committeeAbbreviation: String | null,
  committeeId: ID | null,
  committeeName: String | null,
  inbox: ChatinboxEnum,
  personName: String | null,
  roleIcon: String | null,
  roleId: ID | null,
  roleName: String | null,
  trustedPersonId: ID | null    
};
		
export type ChatOrderInputArgument = {
  committeeId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  inbox?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  lastMessageAt?: SortingParameter | null | undefined,
  lastParticipantMessageAt?: SortingParameter | null | undefined,
  otherParticipantId?: SortingParameter | null | undefined,
  participantId?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  teamArchivedAt?: SortingParameter | null | undefined,
  teamReadAt?: SortingParameter | null | undefined,
  trustedUserId?: SortingParameter | null | undefined,
  underReview?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ChatPerson = {
  earlierReports: Int,
  name: String,
  participantId: ID,
  userId: ID    
};
		
export type ChatSearchFieldEnum = "committeeId" | "conferenceId" | "delegationId" | "id" | "otherParticipantId" | "participantId" | "roleId" | "trustedUserId";
		
export type ChatSearchInputArgument = {
  fields?: ChatSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ChatWhereInputArgument = {
  AND?: ChatWhereInputArgument[] | undefined,
  NOT?: ChatWhereInputArgument | null | undefined,
  OR?: ChatWhereInputArgument[] | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  inbox?: ChatinboxEnum | null | undefined,
  kind?: ChatkindEnum | null | undefined,
  lastMessageAt?: DateTimeWhereInputArgument | null | undefined,
  lastParticipantMessageAt?: DateTimeWhereInputArgument | null | undefined,
  messages?: ChatmessageWhereInputArgument | null | undefined,
  otherParticipant?: ConferenceparticipantWhereInputArgument | null | undefined,
  otherParticipantId?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  participantId?: IDWhereInputArgument | null | undefined,
  reports?: ChatreportWhereInputArgument | null | undefined,
  role?: ConferenceroleWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  teamArchivedAt?: DateTimeWhereInputArgument | null | undefined,
  teamReadAt?: DateTimeWhereInputArgument | null | undefined,
  trustedUserId?: IDWhereInputArgument | null | undefined,
  underReview?: BooleanWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type ChatinboxEnum = "CHAIR" | "CONSULTANT" | "PARTICIPANT_CARE" | "ROLE_SUPPORT" | "TRUSTED_PERSON";
		
export type ChatkindEnum = "COMMITTEE" | "DELEGATION" | "DIRECT" | "ROLE" | "TEAM";
		
export type Chatmessage = {
  authorName: String | null,
  authorParticipantId: ID | null,
  body: String | null,
  chat: (p?: {
    orderBy?: ChatOrderInputArgument | null | undefined,
    where?: ChatWhereInputArgument | null | undefined
  }) => Chat,
  chatId: ID,
  createdAt: DateTime,
  fromTeam: Boolean,
  hiddenAt: DateTime | null,
  hiddenById: ID | null,
  hiddenByName: String | null,
  hiddenReason: String | null,
  hiddenReportId: ID | null,
  id: ID,
  mine: Boolean,
  paper: (p?: {
    orderBy?: PaperOrderInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper | null,
  paperId: ID | null,
  search_distance: Float | null,
  teamAuthorUserId: ID | null    
};
		
export type ChatmessageOrderInputArgument = {
  authorParticipantId?: SortingParameter | null | undefined,
  body?: SortingParameter | null | undefined,
  chatId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  fromTeam?: SortingParameter | null | undefined,
  hiddenAt?: SortingParameter | null | undefined,
  hiddenById?: SortingParameter | null | undefined,
  hiddenReason?: SortingParameter | null | undefined,
  hiddenReportId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  paperId?: SortingParameter | null | undefined,
  teamAuthorUserId?: SortingParameter | null | undefined    
};
		
export type ChatmessageSearchFieldEnum = "authorParticipantId" | "body" | "chatId" | "hiddenById" | "hiddenReason" | "hiddenReportId" | "id" | "paperId" | "teamAuthorUserId";
		
export type ChatmessageSearchInputArgument = {
  fields?: ChatmessageSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ChatmessageWhereInputArgument = {
  AND?: ChatmessageWhereInputArgument[] | undefined,
  NOT?: ChatmessageWhereInputArgument | null | undefined,
  OR?: ChatmessageWhereInputArgument[] | undefined,
  authorParticipantId?: IDWhereInputArgument | null | undefined,
  body?: StringWhereInputArgument | null | undefined,
  chat?: ChatWhereInputArgument | null | undefined,
  chatId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  fromTeam?: BooleanWhereInputArgument | null | undefined,
  hiddenAt?: DateTimeWhereInputArgument | null | undefined,
  hiddenById?: IDWhereInputArgument | null | undefined,
  hiddenReason?: StringWhereInputArgument | null | undefined,
  hiddenReportId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  paper?: PaperWhereInputArgument | null | undefined,
  paperId?: IDWhereInputArgument | null | undefined,
  teamAuthorUserId?: IDWhereInputArgument | null | undefined    
};
		
export type Chatreport = {
  chat: (p?: {
    orderBy?: ChatOrderInputArgument | null | undefined,
    where?: ChatWhereInputArgument | null | undefined
  }) => Chat,
  chatId: ID,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  hiddenMessages: () => HiddenChatMessage[],
  id: ID,
  reason: String,
  reporterName: String | null,
  reporterParticipantId: ID | null,
  reporterUserId: ID,
  resolutionNote: String | null,
  resolvedAt: DateTime | null,
  resolvedById: ID | null,
  resolvedByName: String | null,
  search_distance: Float | null,
  status: ChatreportstatusEnum,
  updatedAt: DateTime    
};
		
export type ChatreportOrderInputArgument = {
  chatId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  reason?: SortingParameter | null | undefined,
  reporterUserId?: SortingParameter | null | undefined,
  resolutionNote?: SortingParameter | null | undefined,
  resolvedAt?: SortingParameter | null | undefined,
  resolvedById?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ChatreportSearchFieldEnum = "chatId" | "conferenceId" | "id" | "reason" | "reporterUserId" | "resolutionNote" | "resolvedById";
		
export type ChatreportSearchInputArgument = {
  fields?: ChatreportSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ChatreportWhereInputArgument = {
  AND?: ChatreportWhereInputArgument[] | undefined,
  NOT?: ChatreportWhereInputArgument | null | undefined,
  OR?: ChatreportWhereInputArgument[] | undefined,
  chat?: ChatWhereInputArgument | null | undefined,
  chatId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  reason?: StringWhereInputArgument | null | undefined,
  reporterUserId?: IDWhereInputArgument | null | undefined,
  resolutionNote?: StringWhereInputArgument | null | undefined,
  resolvedAt?: DateTimeWhereInputArgument | null | undefined,
  resolvedById?: IDWhereInputArgument | null | undefined,
  status?: ChatreportstatusEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type ChatreportstatusEnum = "OPEN" | "RESOLVED";
		
export type CollectiveGroup = {
  key: String,
  members: () => CollectiveGroupMember[],
  school: () => CollectiveGroupSchool,
  singleParticipantIds: ID[],
  size: Int,
  supervisorId: ID    
};
		
export type CollectiveGroupMember = {
  delegationId: ID,
  delegationMemberId: ID    
};
		
export type CollectiveGroupSchool = {
  id: ID,
  isForeignSchool: Boolean,
  name: String    
};
		
export type Committee = {
  abbreviation: String,
  agendaItems: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeagendaitemOrderInputArgument | null | undefined,
    search?: CommitteeagendaitemSearchInputArgument | null | undefined,
    where?: CommitteeagendaitemWhereInputArgument | null | undefined
  }) => Committeeagendaitem[],
  calendarTracks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendartrackOrderInputArgument | null | undefined,
    search?: CalendartrackSearchInputArgument | null | undefined,
    where?: CalendartrackWhereInputArgument | null | undefined
  }) => Calendartrack[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  delegationMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    search?: DelegationmemberSearchInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember[],
  id: ID,
  name: String,
  numOfSeatsPerDelegation: Int,
  regionalBaseline: RegionalbaselineEnum,
  regionalBaselineTargets: Int[],
  resolutionHeadline: String | null,
  resolutions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined,
    where?: ResolutionWhereInputArgument | null | undefined
  }) => Resolution[],
  roles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    search?: ConferenceroleSearchInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole[],
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type CommitteeAssignmentInput = {
  committeeId?: ID | null | undefined,
  delegationMemberId: ID    
};
		
export type CommitteeOrderInputArgument = {
  abbreviation?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  numOfSeatsPerDelegation?: SortingParameter | null | undefined,
  regionalBaseline?: SortingParameter | null | undefined,
  regionalBaselineTargets?: SortingParameter | null | undefined,
  resolutionHeadline?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type CommitteePaperGroup = {
  agendaItems: () => AgendaItemPaperGroup[],
  committee: () => Committee    
};
		
export type CommitteeSearchFieldEnum = "abbreviation" | "id" | "name";
		
export type CommitteeSearchInputArgument = {
  fields?: CommitteeSearchFieldEnum[] | undefined,
  term: String    
};
		
export type CommitteeWhereInputArgument = {
  AND?: CommitteeWhereInputArgument[] | undefined,
  NOT?: CommitteeWhereInputArgument | null | undefined,
  OR?: CommitteeWhereInputArgument[] | undefined,
  abbreviation?: StringWhereInputArgument | null | undefined,
  agendaItems?: CommitteeagendaitemWhereInputArgument | null | undefined,
  calendarTracks?: CalendartrackWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegationMembers?: DelegationmemberWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  numOfSeatsPerDelegation?: IntWhereInputArgument | null | undefined,
  regionalBaseline?: RegionalbaselineEnum | null | undefined,
  regionalBaselineTargets?: IntArrayWhereInputArgument | null | undefined,
  resolutionHeadline?: StringWhereInputArgument | null | undefined,
  resolutions?: ResolutionWhereInputArgument | null | undefined,
  roles?: ConferenceroleWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Committeeagendaitem = {
  committee: (p?: {
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee,
  committeeId: ID,
  createdAt: DateTime,
  discussionPoints: String[],
  id: ID,
  papers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    search?: PaperSearchInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper[],
  reviewHelpStatus: ReviewhelpstatusEnum,
  search_distance: Float | null,
  teaserText: String | null,
  title: String,
  updatedAt: DateTime    
};
		
export type CommitteeagendaitemOrderInputArgument = {
  committeeId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  discussionPoints?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  reviewHelpStatus?: SortingParameter | null | undefined,
  teaserText?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type CommitteeagendaitemSearchFieldEnum = "id" | "title";
		
export type CommitteeagendaitemSearchInputArgument = {
  fields?: CommitteeagendaitemSearchFieldEnum[] | undefined,
  term: String    
};
		
export type CommitteeagendaitemWhereInputArgument = {
  AND?: CommitteeagendaitemWhereInputArgument[] | undefined,
  NOT?: CommitteeagendaitemWhereInputArgument | null | undefined,
  OR?: CommitteeagendaitemWhereInputArgument[] | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  discussionPoints?: StringArrayWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  reviewHelpStatus?: ReviewhelpstatusEnum | null | undefined,
  teaserText?: StringWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Conference = {
  WaitingListEntry: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: WaitinglistentryOrderInputArgument | null | undefined,
    search?: WaitinglistentrySearchInputArgument | null | undefined,
    where?: WaitinglistentryWhereInputArgument | null | undefined
  }) => Waitinglistentry[],
  ageOfMajority: Int,
  applicationDeadline: DateTime,
  assignmentReleased: Boolean,
  assignmentReleasedAt: DateTime | null,
  bankAccountHolder: String | null,
  bankName: String | null,
  bic: String | null,
  calendarDays: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendardayOrderInputArgument | null | undefined,
    search?: CalendardaySearchInputArgument | null | undefined,
    where?: CalendardayWhereInputArgument | null | undefined
  }) => Calendarday[],
  calendarTracks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendartrackOrderInputArgument | null | undefined,
    search?: CalendartrackSearchInputArgument | null | undefined,
    where?: CalendartrackWhereInputArgument | null | undefined
  }) => Calendartrack[],
  certificateFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  certificateFileId: ID | null,
  committees: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee[],
  conferenceParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    search?: ConferenceparticipantSearchInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant[],
  conferenceSupervisors: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    search?: ConferencesupervisorSearchInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor[],
  createdAt: DateTime,
  currency: String | null,
  delegationMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    search?: DelegationmemberSearchInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember[],
  delegations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation[],
  documentLayouts: JSON | null,
  documents: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencedocumentOrderInputArgument | null | undefined,
    search?: ConferencedocumentSearchInputArgument | null | undefined,
    where?: ConferencedocumentWhereInputArgument | null | undefined
  }) => Conferencedocument[],
  emailsPerSecond: Int | null,
  emblemFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  emblemFileId: ID | null,
  endConference: DateTime,
  feeAmount: Float | null,
  groupChatsEnabled: Boolean,
  guideOutline: (p?: {
    orderBy?: GuideoutlineOrderInputArgument | null | undefined,
    where?: GuideoutlineWhereInputArgument | null | undefined
  }) => Guideoutline | null,
  guidePublished: Boolean,
  iban: String | null,
  id: ID,
  imageFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  imageFileId: ID | null,
  isOpenPaperSubmission: Boolean,
  language: String | null,
  linkToPaperInbox: String | null,
  linkToPreparationGuide: String | null,
  linkToServicesPage: String | null,
  linkToTeamWiki: String | null,
  location: String | null,
  logoFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  logoFileId: ID | null,
  longTitle: String | null,
  maxCollectiveGroupSize: Int | null,
  maxForeignGuaranteedSeatsPercent: Int | null,
  maxGuaranteedSeatsPerForeignSchool: Int | null,
  mcpEnabled: Boolean,
  messagingEnabled: Boolean,
  nametagBinCount: Int,
  nationPositionPapers: Boolean,
  nationWorkingPapers: Boolean,
  nsaIntroductionPapers: Boolean,
  nsaPositionPapers: Boolean,
  nsaWorkingPapers: Boolean,
  papers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    search?: PaperSearchInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper[],
  participantMaxAge: Int | null,
  participantMinAge: Int | null,
  paymentDeadline: DateTime | null,
  paymentTransactions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaymenttransactionOrderInputArgument | null | undefined,
    search?: PaymenttransactionSearchInputArgument | null | undefined,
    where?: PaymenttransactionWhereInputArgument | null | undefined
  }) => Paymenttransaction[],
  places: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined,
    where?: PlaceWhereInputArgument | null | undefined
  }) => Place[],
  postalApartment: String | null,
  postalCity: String | null,
  postalCountry: String | null,
  postalDeadline: DateTime | null,
  postalLostAfterDays: Int,
  postalName: String | null,
  postalStreet: String | null,
  postalZip: String | null,
  qrCorporateDesign: Boolean,
  registrationDeadlineGracePeriodMinutes: Int,
  resolutions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined,
    where?: ResolutionWhereInputArgument | null | undefined
  }) => Resolution[],
  roles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    search?: ConferenceroleSearchInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole[],
  schools: () => ConferenceSchools[],
  search_distance: Float | null,
  series: (p?: {
    orderBy?: ConferenceseriesOrderInputArgument | null | undefined,
    where?: ConferenceseriesWhereInputArgument | null | undefined
  }) => Conferenceseries | null,
  seriesId: ID | null,
  showCalendar: Boolean,
  singleParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    search?: SingleparticipantSearchInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant[],
  startConference: DateTime,
  state: ConferencestateEnum,
  supervisorMinAge: Int | null,
  surveyQuestions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyquestionOrderInputArgument | null | undefined,
    search?: SurveyquestionSearchInputArgument | null | undefined,
    where?: SurveyquestionWhereInputArgument | null | undefined
  }) => Surveyquestion[],
  teamMemberInvitations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberinvitationOrderInputArgument | null | undefined,
    search?: TeammemberinvitationSearchInputArgument | null | undefined,
    where?: TeammemberinvitationWhereInputArgument | null | undefined
  }) => Teammemberinvitation[],
  teamMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberOrderInputArgument | null | undefined,
    search?: TeammemberSearchInputArgument | null | undefined,
    where?: TeammemberWhereInputArgument | null | undefined
  }) => Teammember[],
  timezone: String,
  title: String,
  totalParticipants: Int,
  totalSeats: Int,
  unlockDocuments: Boolean,
  unlockPayments: Boolean,
  updatedAt: DateTime,
  waitingListLength: Int,
  website: String | null    
};
		
export type ConferenceFeatureContent = {
  hasAgendaItem: Boolean,
  hasCalendarDay: Boolean,
  hasPublishedDocument: Boolean,
  hasPublishedGuide: Boolean    
};
		
export type ConferenceNotificationSettings = {
  canFollowAgendaItems: Boolean,
  conferenceId: ID,
  conferenceTitle: String,
  id: ID,
  settings: () => NotificationSetting[],
  slackWorkspaceName: String | null    
};
		
export type ConferenceOrderInputArgument = {
  ageOfMajority?: SortingParameter | null | undefined,
  applicationDeadline?: SortingParameter | null | undefined,
  assignmentReleased?: SortingParameter | null | undefined,
  assignmentReleasedAt?: SortingParameter | null | undefined,
  bankAccountHolder?: SortingParameter | null | undefined,
  bankName?: SortingParameter | null | undefined,
  bic?: SortingParameter | null | undefined,
  certificateFileId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  currency?: SortingParameter | null | undefined,
  documentLayouts?: SortingParameter | null | undefined,
  emailsPerSecond?: SortingParameter | null | undefined,
  emblemFileId?: SortingParameter | null | undefined,
  endConference?: SortingParameter | null | undefined,
  feeAmount?: SortingParameter | null | undefined,
  groupChatsEnabled?: SortingParameter | null | undefined,
  guidePublished?: SortingParameter | null | undefined,
  iban?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  imageFileId?: SortingParameter | null | undefined,
  isOpenPaperSubmission?: SortingParameter | null | undefined,
  language?: SortingParameter | null | undefined,
  linkToPaperInbox?: SortingParameter | null | undefined,
  linkToPreparationGuide?: SortingParameter | null | undefined,
  linkToServicesPage?: SortingParameter | null | undefined,
  linkToTeamWiki?: SortingParameter | null | undefined,
  location?: SortingParameter | null | undefined,
  logoFileId?: SortingParameter | null | undefined,
  longTitle?: SortingParameter | null | undefined,
  maxCollectiveGroupSize?: SortingParameter | null | undefined,
  maxForeignGuaranteedSeatsPercent?: SortingParameter | null | undefined,
  maxGuaranteedSeatsPerForeignSchool?: SortingParameter | null | undefined,
  mcpEnabled?: SortingParameter | null | undefined,
  messagingEnabled?: SortingParameter | null | undefined,
  nametagBinCount?: SortingParameter | null | undefined,
  nationPositionPapers?: SortingParameter | null | undefined,
  nationWorkingPapers?: SortingParameter | null | undefined,
  nsaIntroductionPapers?: SortingParameter | null | undefined,
  nsaPositionPapers?: SortingParameter | null | undefined,
  nsaWorkingPapers?: SortingParameter | null | undefined,
  participantMaxAge?: SortingParameter | null | undefined,
  participantMinAge?: SortingParameter | null | undefined,
  paymentDeadline?: SortingParameter | null | undefined,
  postalApartment?: SortingParameter | null | undefined,
  postalCity?: SortingParameter | null | undefined,
  postalCountry?: SortingParameter | null | undefined,
  postalDeadline?: SortingParameter | null | undefined,
  postalLostAfterDays?: SortingParameter | null | undefined,
  postalName?: SortingParameter | null | undefined,
  postalStreet?: SortingParameter | null | undefined,
  postalZip?: SortingParameter | null | undefined,
  qrCorporateDesign?: SortingParameter | null | undefined,
  registrationDeadlineGracePeriodMinutes?: SortingParameter | null | undefined,
  seriesId?: SortingParameter | null | undefined,
  showCalendar?: SortingParameter | null | undefined,
  startConference?: SortingParameter | null | undefined,
  state?: SortingParameter | null | undefined,
  supervisorMinAge?: SortingParameter | null | undefined,
  timezone?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  unlockDocuments?: SortingParameter | null | undefined,
  unlockPayments?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  website?: SortingParameter | null | undefined    
};
		
export type ConferenceSchools = {
  delegationCount: Int,
  delegationMembers: Int,
  school: String,
  schoolId: ID,
  singleParticipants: Int,
  sumParticipants: Int    
};
		
export type ConferenceSearchFieldEnum = "bankAccountHolder" | "bankName" | "bic" | "certificateFileId" | "currency" | "emblemFileId" | "iban" | "id" | "imageFileId" | "language" | "linkToPaperInbox" | "linkToPreparationGuide" | "linkToServicesPage" | "linkToTeamWiki" | "location" | "logoFileId" | "longTitle" | "postalApartment" | "postalCity" | "postalCountry" | "postalName" | "postalStreet" | "postalZip" | "seriesId" | "timezone" | "title" | "website";
		
export type ConferenceSearchInputArgument = {
  fields?: ConferenceSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferenceWhereInputArgument = {
  AND?: ConferenceWhereInputArgument[] | undefined,
  NOT?: ConferenceWhereInputArgument | null | undefined,
  OR?: ConferenceWhereInputArgument[] | undefined,
  WaitingListEntry?: WaitinglistentryWhereInputArgument | null | undefined,
  ageOfMajority?: IntWhereInputArgument | null | undefined,
  applicationDeadline?: DateTimeWhereInputArgument | null | undefined,
  assignmentReleased?: BooleanWhereInputArgument | null | undefined,
  assignmentReleasedAt?: DateTimeWhereInputArgument | null | undefined,
  bankAccountHolder?: StringWhereInputArgument | null | undefined,
  bankName?: StringWhereInputArgument | null | undefined,
  bic?: StringWhereInputArgument | null | undefined,
  calendarDays?: CalendardayWhereInputArgument | null | undefined,
  calendarTracks?: CalendartrackWhereInputArgument | null | undefined,
  certificateFile?: StoredfileWhereInputArgument | null | undefined,
  certificateFileId?: IDWhereInputArgument | null | undefined,
  committees?: CommitteeWhereInputArgument | null | undefined,
  conferenceParticipants?: ConferenceparticipantWhereInputArgument | null | undefined,
  conferenceSupervisors?: ConferencesupervisorWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  currency?: StringWhereInputArgument | null | undefined,
  delegationMembers?: DelegationmemberWhereInputArgument | null | undefined,
  delegations?: DelegationWhereInputArgument | null | undefined,
  documentLayouts?: JSONWhereInputArgument | null | undefined,
  documents?: ConferencedocumentWhereInputArgument | null | undefined,
  emailsPerSecond?: IntWhereInputArgument | null | undefined,
  emblemFile?: StoredfileWhereInputArgument | null | undefined,
  emblemFileId?: IDWhereInputArgument | null | undefined,
  endConference?: DateTimeWhereInputArgument | null | undefined,
  feeAmount?: FloatWhereInputArgument | null | undefined,
  groupChatsEnabled?: BooleanWhereInputArgument | null | undefined,
  guideOutline?: GuideoutlineWhereInputArgument | null | undefined,
  guidePublished?: BooleanWhereInputArgument | null | undefined,
  iban?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  imageFile?: StoredfileWhereInputArgument | null | undefined,
  imageFileId?: IDWhereInputArgument | null | undefined,
  isOpenPaperSubmission?: BooleanWhereInputArgument | null | undefined,
  language?: StringWhereInputArgument | null | undefined,
  linkToPaperInbox?: StringWhereInputArgument | null | undefined,
  linkToPreparationGuide?: StringWhereInputArgument | null | undefined,
  linkToServicesPage?: StringWhereInputArgument | null | undefined,
  linkToTeamWiki?: StringWhereInputArgument | null | undefined,
  location?: StringWhereInputArgument | null | undefined,
  logoFile?: StoredfileWhereInputArgument | null | undefined,
  logoFileId?: IDWhereInputArgument | null | undefined,
  longTitle?: StringWhereInputArgument | null | undefined,
  maxCollectiveGroupSize?: IntWhereInputArgument | null | undefined,
  maxForeignGuaranteedSeatsPercent?: IntWhereInputArgument | null | undefined,
  maxGuaranteedSeatsPerForeignSchool?: IntWhereInputArgument | null | undefined,
  mcpEnabled?: BooleanWhereInputArgument | null | undefined,
  messagingEnabled?: BooleanWhereInputArgument | null | undefined,
  nametagBinCount?: IntWhereInputArgument | null | undefined,
  nationPositionPapers?: BooleanWhereInputArgument | null | undefined,
  nationWorkingPapers?: BooleanWhereInputArgument | null | undefined,
  nsaIntroductionPapers?: BooleanWhereInputArgument | null | undefined,
  nsaPositionPapers?: BooleanWhereInputArgument | null | undefined,
  nsaWorkingPapers?: BooleanWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  participantMaxAge?: IntWhereInputArgument | null | undefined,
  participantMinAge?: IntWhereInputArgument | null | undefined,
  paymentDeadline?: DateTimeWhereInputArgument | null | undefined,
  paymentTransactions?: PaymenttransactionWhereInputArgument | null | undefined,
  places?: PlaceWhereInputArgument | null | undefined,
  postalApartment?: StringWhereInputArgument | null | undefined,
  postalCity?: StringWhereInputArgument | null | undefined,
  postalCountry?: StringWhereInputArgument | null | undefined,
  postalDeadline?: DateTimeWhereInputArgument | null | undefined,
  postalLostAfterDays?: IntWhereInputArgument | null | undefined,
  postalName?: StringWhereInputArgument | null | undefined,
  postalStreet?: StringWhereInputArgument | null | undefined,
  postalZip?: StringWhereInputArgument | null | undefined,
  qrCorporateDesign?: BooleanWhereInputArgument | null | undefined,
  registrationDeadlineGracePeriodMinutes?: IntWhereInputArgument | null | undefined,
  resolutions?: ResolutionWhereInputArgument | null | undefined,
  roles?: ConferenceroleWhereInputArgument | null | undefined,
  series?: ConferenceseriesWhereInputArgument | null | undefined,
  seriesId?: IDWhereInputArgument | null | undefined,
  showCalendar?: BooleanWhereInputArgument | null | undefined,
  singleParticipants?: SingleparticipantWhereInputArgument | null | undefined,
  startConference?: DateTimeWhereInputArgument | null | undefined,
  state?: ConferencestateEnum | null | undefined,
  supervisorMinAge?: IntWhereInputArgument | null | undefined,
  surveyQuestions?: SurveyquestionWhereInputArgument | null | undefined,
  teamMemberInvitations?: TeammemberinvitationWhereInputArgument | null | undefined,
  teamMembers?: TeammemberWhereInputArgument | null | undefined,
  timezone?: StringWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  unlockDocuments?: BooleanWhereInputArgument | null | undefined,
  unlockPayments?: BooleanWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  website?: StringWhereInputArgument | null | undefined    
};
		
export type Conferencedocument = {
  audience: DocumentparticipationEnum[],
  conditionFacts: String[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  currentVersion: (p?: {
    orderBy?: ConferencedocumentversionOrderInputArgument | null | undefined,
    where?: ConferencedocumentversionWhereInputArgument | null | undefined
  }) => Conferencedocumentversion | null,
  currentVersionId: ID | null,
  draftContent: JSON,
  draftUpdatedAt: DateTime,
  draftUpdatedById: ID | null,
  guardiansSign: Boolean,
  id: ID,
  kind: DocumentkindEnum,
  needsGuardianSignature: Boolean,
  paperOnly: Boolean,
  search_distance: Float | null,
  signatures: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    search?: DocumentsignatureSearchInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature[],
  sortOrder: Int,
  step: DocumentstepEnum | null,
  template: (p?: {
    orderBy?: DocumenttemplateOrderInputArgument | null | undefined,
    where?: DocumenttemplateWhereInputArgument | null | undefined
  }) => Documenttemplate | null,
  templateId: ID | null,
  title: String,
  updatedAt: DateTime,
  validSignatureCount: Int | null,
  versions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencedocumentversionOrderInputArgument | null | undefined,
    search?: ConferencedocumentversionSearchInputArgument | null | undefined,
    where?: ConferencedocumentversionWhereInputArgument | null | undefined
  }) => Conferencedocumentversion[]    
};
		
export type ConferencedocumentOrderInputArgument = {
  audience?: SortingParameter | null | undefined,
  conditionFacts?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  currentVersionId?: SortingParameter | null | undefined,
  draftContent?: SortingParameter | null | undefined,
  draftUpdatedAt?: SortingParameter | null | undefined,
  draftUpdatedById?: SortingParameter | null | undefined,
  guardiansSign?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  needsGuardianSignature?: SortingParameter | null | undefined,
  paperOnly?: SortingParameter | null | undefined,
  sortOrder?: SortingParameter | null | undefined,
  step?: SortingParameter | null | undefined,
  templateId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ConferencedocumentSearchFieldEnum = "conditionFacts" | "conferenceId" | "currentVersionId" | "draftUpdatedById" | "id" | "templateId" | "title";
		
export type ConferencedocumentSearchInputArgument = {
  fields?: ConferencedocumentSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferencedocumentWhereInputArgument = {
  AND?: ConferencedocumentWhereInputArgument[] | undefined,
  NOT?: ConferencedocumentWhereInputArgument | null | undefined,
  OR?: ConferencedocumentWhereInputArgument[] | undefined,
  audience?: DocumentparticipationEnumWhereInputArgument | null | undefined,
  conditionFacts?: StringArrayWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  currentVersion?: ConferencedocumentversionWhereInputArgument | null | undefined,
  currentVersionId?: IDWhereInputArgument | null | undefined,
  draftContent?: JSONWhereInputArgument | null | undefined,
  draftUpdatedAt?: DateTimeWhereInputArgument | null | undefined,
  draftUpdatedById?: IDWhereInputArgument | null | undefined,
  guardiansSign?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: DocumentkindEnum | null | undefined,
  needsGuardianSignature?: BooleanWhereInputArgument | null | undefined,
  paperOnly?: BooleanWhereInputArgument | null | undefined,
  signatures?: DocumentsignatureWhereInputArgument | null | undefined,
  sortOrder?: IntWhereInputArgument | null | undefined,
  step?: DocumentstepEnum | null | undefined,
  template?: DocumenttemplateWhereInputArgument | null | undefined,
  templateId?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  versions?: ConferencedocumentversionWhereInputArgument | null | undefined    
};
		
export type Conferencedocumentversion = {
  content: JSON,
  createdAt: DateTime,
  document: (p?: {
    orderBy?: ConferencedocumentOrderInputArgument | null | undefined,
    where?: ConferencedocumentWhereInputArgument | null | undefined
  }) => Conferencedocument,
  documentId: ID,
  hash: String,
  id: ID,
  needsGuardianSignature: Boolean,
  number: Int,
  publishedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  publishedById: ID | null,
  referencedVersionIds: String[],
  requiresResign: Boolean,
  search_distance: Float | null,
  title: String    
};
		
export type ConferencedocumentversionOrderInputArgument = {
  content?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  documentId?: SortingParameter | null | undefined,
  hash?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  needsGuardianSignature?: SortingParameter | null | undefined,
  number?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  referencedVersionIds?: SortingParameter | null | undefined,
  requiresResign?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined    
};
		
export type ConferencedocumentversionSearchFieldEnum = "documentId" | "hash" | "id" | "publishedById" | "referencedVersionIds" | "title";
		
export type ConferencedocumentversionSearchInputArgument = {
  fields?: ConferencedocumentversionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferencedocumentversionWhereInputArgument = {
  AND?: ConferencedocumentversionWhereInputArgument[] | undefined,
  NOT?: ConferencedocumentversionWhereInputArgument | null | undefined,
  OR?: ConferencedocumentversionWhereInputArgument[] | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  document?: ConferencedocumentWhereInputArgument | null | undefined,
  documentId?: IDWhereInputArgument | null | undefined,
  hash?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  needsGuardianSignature?: BooleanWhereInputArgument | null | undefined,
  number?: IntWhereInputArgument | null | undefined,
  publishedBy?: UserWhereInputArgument | null | undefined,
  publishedById?: IDWhereInputArgument | null | undefined,
  referencedVersionIds?: StringArrayWhereInputArgument | null | undefined,
  requiresResign?: BooleanWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined    
};
		
export type Conferenceemailfooter = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  id: ID,
  locale: String,
  search_distance: Float | null,
  text: String,
  updatedAt: DateTime    
};
		
export type ConferenceemailfooterOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  locale?: SortingParameter | null | undefined,
  text?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ConferenceemailfooterSearchFieldEnum = "conferenceId" | "id" | "locale" | "text";
		
export type ConferenceemailfooterSearchInputArgument = {
  fields?: ConferenceemailfooterSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferenceemailfooterWhereInputArgument = {
  AND?: ConferenceemailfooterWhereInputArgument[] | undefined,
  NOT?: ConferenceemailfooterWhereInputArgument | null | undefined,
  OR?: ConferenceemailfooterWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  locale?: StringWhereInputArgument | null | undefined,
  text?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Conferenceemailsetting = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  enabled: Boolean,
  id: ID,
  kind: EmailkindEnum,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type ConferenceemailsettingOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  enabled?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ConferenceemailsettingSearchFieldEnum = "conferenceId" | "id";
		
export type ConferenceemailsettingSearchInputArgument = {
  fields?: ConferenceemailsettingSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferenceemailsettingWhereInputArgument = {
  AND?: ConferenceemailsettingWhereInputArgument[] | undefined,
  NOT?: ConferenceemailsettingWhereInputArgument | null | undefined,
  OR?: ConferenceemailsettingWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  enabled?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: EmailkindEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Conferenceemailtext = {
  body: String | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  heading: String | null,
  id: ID,
  kind: EmailkindEnum,
  locale: String,
  search_distance: Float | null,
  subject: String | null,
  updatedAt: DateTime    
};
		
export type ConferenceemailtextOrderInputArgument = {
  body?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  heading?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  locale?: SortingParameter | null | undefined,
  subject?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ConferenceemailtextSearchFieldEnum = "body" | "conferenceId" | "heading" | "id" | "locale" | "subject";
		
export type ConferenceemailtextSearchInputArgument = {
  fields?: ConferenceemailtextSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferenceemailtextWhereInputArgument = {
  AND?: ConferenceemailtextWhereInputArgument[] | undefined,
  NOT?: ConferenceemailtextWhereInputArgument | null | undefined,
  OR?: ConferenceemailtextWhereInputArgument[] | undefined,
  body?: StringWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  heading?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: EmailkindEnum | null | undefined,
  locale?: StringWhereInputArgument | null | undefined,
  subject?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Conferenceparticipant = {
  accessCardId: ID | null,
  assignedDocumentNumber: Int | null,
  attendanceEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendanceentryOrderInputArgument | null | undefined,
    search?: AttendanceentrySearchInputArgument | null | undefined,
    where?: AttendanceentryWhereInputArgument | null | undefined
  }) => Attendanceentry[],
  checkIssues: ScanIssue[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  conferenceSupervisor: (p?: {
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor | null,
  createdAt: DateTime,
  delegationMember: (p?: {
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember | null,
  didAttend: Boolean,
  documentProgress: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentprogressOrderInputArgument | null | undefined,
    search?: DocumentprogressSearchInputArgument | null | undefined,
    where?: DocumentprogressWhereInputArgument | null | undefined
  }) => Documentprogress[],
  documentReviews: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ParticipantdocumentreviewOrderInputArgument | null | undefined,
    search?: ParticipantdocumentreviewSearchInputArgument | null | undefined,
    where?: ParticipantdocumentreviewWhereInputArgument | null | undefined
  }) => Participantdocumentreview[],
  documentSignatures: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    search?: DocumentsignatureSearchInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature[],
  guardianSheets: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuardiansheetOrderInputArgument | null | undefined,
    search?: GuardiansheetSearchInputArgument | null | undefined,
    where?: GuardiansheetWhereInputArgument | null | undefined
  }) => Guardiansheet[],
  id: ID,
  kioskSessions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: KiosksessionOrderInputArgument | null | undefined,
    search?: KiosksessionSearchInputArgument | null | undefined,
    where?: KiosksessionWhereInputArgument | null | undefined
  }) => Kiosksession[],
  messagingSuspended: Boolean,
  nsaCardNumber: Int,
  ofAgeAtConference: Boolean,
  paymentInfoRead: Boolean,
  paymentStatus: AdministrativestatusEnum,
  postalArrivedAt: DateTime | null,
  postalConfirmedDetails: String | null,
  postalConfirmedOfAge: Boolean | null,
  postalInfoRead: Boolean,
  postalScans: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PostalscanOrderInputArgument | null | undefined,
    search?: PostalscanSearchInputArgument | null | undefined,
    where?: PostalscanWhereInputArgument | null | undefined
  }) => Postalscan[],
  postalSentAt: DateTime | null,
  postalSentById: ID | null,
  school: (p?: {
    orderBy?: SchoolOrderInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School | null,
  schoolId: ID | null,
  search_distance: Float | null,
  singleParticipant: (p?: {
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant | null,
  supervisors: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    search?: ConferencesupervisorSearchInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor[],
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  userId: ID    
};
		
export type ConferenceparticipantOrderInputArgument = {
  accessCardId?: SortingParameter | null | undefined,
  assignedDocumentNumber?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  didAttend?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  messagingSuspended?: SortingParameter | null | undefined,
  nsaCardNumber?: SortingParameter | null | undefined,
  paymentInfoRead?: SortingParameter | null | undefined,
  paymentStatus?: SortingParameter | null | undefined,
  postalArrivedAt?: SortingParameter | null | undefined,
  postalConfirmedDetails?: SortingParameter | null | undefined,
  postalConfirmedOfAge?: SortingParameter | null | undefined,
  postalInfoRead?: SortingParameter | null | undefined,
  postalSentAt?: SortingParameter | null | undefined,
  postalSentById?: SortingParameter | null | undefined,
  schoolId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type ConferenceparticipantSearchFieldEnum = "accessCardId" | "conferenceId" | "id" | "postalConfirmedDetails" | "postalSentById" | "schoolId" | "userId";
		
export type ConferenceparticipantSearchInputArgument = {
  fields?: ConferenceparticipantSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferenceparticipantWhereInputArgument = {
  AND?: ConferenceparticipantWhereInputArgument[] | undefined,
  NOT?: ConferenceparticipantWhereInputArgument | null | undefined,
  OR?: ConferenceparticipantWhereInputArgument[] | undefined,
  accessCardId?: IDWhereInputArgument | null | undefined,
  assignedDocumentNumber?: IntWhereInputArgument | null | undefined,
  attendanceEntries?: AttendanceentryWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  conferenceSupervisor?: ConferencesupervisorWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegationMember?: DelegationmemberWhereInputArgument | null | undefined,
  didAttend?: BooleanWhereInputArgument | null | undefined,
  documentProgress?: DocumentprogressWhereInputArgument | null | undefined,
  documentReviews?: ParticipantdocumentreviewWhereInputArgument | null | undefined,
  documentSignatures?: DocumentsignatureWhereInputArgument | null | undefined,
  guardianSheets?: GuardiansheetWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kioskSessions?: KiosksessionWhereInputArgument | null | undefined,
  messagingSuspended?: BooleanWhereInputArgument | null | undefined,
  nsaCardNumber?: IntWhereInputArgument | null | undefined,
  paymentInfoRead?: BooleanWhereInputArgument | null | undefined,
  paymentStatus?: AdministrativestatusEnum | null | undefined,
  postalArrivedAt?: DateTimeWhereInputArgument | null | undefined,
  postalConfirmedDetails?: StringWhereInputArgument | null | undefined,
  postalConfirmedOfAge?: BooleanWhereInputArgument | null | undefined,
  postalInfoRead?: BooleanWhereInputArgument | null | undefined,
  postalScans?: PostalscanWhereInputArgument | null | undefined,
  postalSentAt?: DateTimeWhereInputArgument | null | undefined,
  postalSentById?: IDWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  schoolId?: IDWhereInputArgument | null | undefined,
  singleParticipant?: SingleparticipantWhereInputArgument | null | undefined,
  supervisors?: ConferencesupervisorWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type Conferencerole = {
  abbreviation: String | null,
  appliedSingleParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    search?: SingleparticipantSearchInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant[],
  assignedDelegations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation[],
  assignedSingleParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    search?: SingleparticipantSearchInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant[],
  calendarTracks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendartrackOrderInputArgument | null | undefined,
    search?: CalendartrackSearchInputArgument | null | undefined,
    where?: CalendartrackWhereInputArgument | null | undefined
  }) => Calendartrack[],
  committees: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  description: String | null,
  icon: String | null,
  id: ID,
  kind: ConferencerolekindEnum,
  name: String | null,
  nation: (p?: {
    orderBy?: NationOrderInputArgument | null | undefined,
    where?: NationWhereInputArgument | null | undefined
  }) => Nation | null,
  nationAlpha3Code: String | null,
  roleApplications: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: RoleapplicationOrderInputArgument | null | undefined,
    search?: RoleapplicationSearchInputArgument | null | undefined,
    where?: RoleapplicationWhereInputArgument | null | undefined
  }) => Roleapplication[],
  search_distance: Float | null,
  seatAmount: Int | null,
  updatedAt: DateTime    
};
		
export type ConferenceroleOrderInputArgument = {
  abbreviation?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  icon?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  nationAlpha3Code?: SortingParameter | null | undefined,
  seatAmount?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ConferenceroleSearchFieldEnum = "abbreviation" | "conferenceId" | "description" | "icon" | "id" | "name" | "nationAlpha3Code";
		
export type ConferenceroleSearchInputArgument = {
  fields?: ConferenceroleSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferenceroleWhereInputArgument = {
  AND?: ConferenceroleWhereInputArgument[] | undefined,
  NOT?: ConferenceroleWhereInputArgument | null | undefined,
  OR?: ConferenceroleWhereInputArgument[] | undefined,
  abbreviation?: StringWhereInputArgument | null | undefined,
  appliedSingleParticipants?: SingleparticipantWhereInputArgument | null | undefined,
  assignedDelegations?: DelegationWhereInputArgument | null | undefined,
  assignedSingleParticipants?: SingleparticipantWhereInputArgument | null | undefined,
  calendarTracks?: CalendartrackWhereInputArgument | null | undefined,
  committees?: CommitteeWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  icon?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: ConferencerolekindEnum | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  nation?: NationWhereInputArgument | null | undefined,
  nationAlpha3Code?: StringWhereInputArgument | null | undefined,
  roleApplications?: RoleapplicationWhereInputArgument | null | undefined,
  seatAmount?: IntWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type ConferencerolekindEnum = "CUSTOM" | "NATION" | "NON_STATE_ACTOR";
		
export type Conferenceseries = {
  abbreviation: String,
  conferences: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference[],
  createdAt: DateTime,
  id: ID,
  name: String,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type ConferenceseriesOrderInputArgument = {
  abbreviation?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ConferenceseriesWhereInputArgument = {
  AND?: ConferenceseriesWhereInputArgument[] | undefined,
  NOT?: ConferenceseriesWhereInputArgument | null | undefined,
  OR?: ConferenceseriesWhereInputArgument[] | undefined,
  abbreviation?: StringWhereInputArgument | null | undefined,
  conferences?: ConferenceWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type ConferencestateEnum = "ACTIVE" | "PARTICIPANT_REGISTRATION" | "POST" | "PRE" | "PREPARATION";
		
export type Conferencesupervisor = {
  applicationBlockers: () => ApplicationBlocker[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceParticipantId: ID,
  connectionCode: String,
  createdAt: DateTime,
  id: ID,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  plansOwnAttendenceAtConference: Boolean,
  school: (p?: {
    orderBy?: SchoolOrderInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School | null,
  search_distance: Float | null,
  supervised: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    search?: ConferenceparticipantSearchInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant[],
  supervisedDelegationMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    search?: DelegationmemberSearchInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember[],
  supervisedSingleParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    search?: SingleparticipantSearchInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant[],
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User    
};
		
export type ConferencesupervisorOrderInputArgument = {
  conferenceParticipantId?: SortingParameter | null | undefined,
  connectionCode?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  plansOwnAttendenceAtConference?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ConferencesupervisorSearchFieldEnum = "conferenceParticipantId" | "connectionCode" | "id";
		
export type ConferencesupervisorSearchInputArgument = {
  fields?: ConferencesupervisorSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ConferencesupervisorWhereInputArgument = {
  AND?: ConferencesupervisorWhereInputArgument[] | undefined,
  NOT?: ConferencesupervisorWhereInputArgument | null | undefined,
  OR?: ConferencesupervisorWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  connectionCode?: StringWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  plansOwnAttendenceAtConference?: BooleanWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  supervised?: ConferenceparticipantWhereInputArgument | null | undefined,
  supervisedDelegationMembers?: DelegationmemberWhereInputArgument | null | undefined,
  supervisedSingleParticipants?: SingleparticipantWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined    
};
		
export type CountryComparisonIndicator = {
  countries: () => CountryStanding[],
  group: CountryIndicatorGroup,
  id: ID,
  indicator: String,
  worldCount: Int,
  worldMedian: Float | null    
};
		
export type CountryIndicator = {
  alpha3Code: String,
  id: ID,
  indicator: String,
  value: Float | null,
  year: Int | null    
};
		
export type CountryIndicatorGroup = "climateSecurity" | "economy" | "governance" | "society";
		
export type CountryStanding = {
  alpha3Code: String,
  id: ID,
  regionCount: Int | null,
  regionMedian: Float | null,
  regionRank: Int | null,
  regionalGroup: String | null,
  value: Float | null,
  worldRank: Int | null,
  year: Int | null    
};
		
export type CreateInvitationInput = {
  email: String,
  role: TeamroleEnum    
};
		
export type CreateInvitationsResult = {
  created: () => CreatedInvitation[],
  errors: () => InvitationError[]    
};
		
export type CreatePaperReviewResult = {
  pieceUnlocked: Boolean,
  reviewId: String,
  unlockedPieceData: () => UnlockedPieceData | null    
};
		
export type CreatedInvitation = {
  addedDirectly: Boolean,
  email: String,
  expiresAt: DateTime,
  id: ID,
  role: TeamroleEnum,
  token: String | null    
};
		
export type DataTableGroup = {
  count: Int,
  value: String | null    
};
		
export type DataTablePage = {
  hasMore: Boolean,
  ids: ID[],
  total: Int,
  values: JSON[]    
};
		
export type DateTime = Date;
		
export type DateTimeWhereInputArgument = {
  AND?: DateTimeWhereInputArgument[] | undefined,
  NOT?: DateTimeWhereInputArgument | null | undefined,
  OR?: DateTimeWhereInputArgument[] | undefined,
  arrayContained?: DateTime[] | undefined,
  arrayContains?: DateTime[] | undefined,
  arrayOverlaps?: DateTime[] | undefined,
  eq?: DateTime | null | undefined,
  gt?: DateTime | null | undefined,
  gte?: DateTime | null | undefined,
  in?: DateTime[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  lt?: DateTime | null | undefined,
  lte?: DateTime | null | undefined,
  ne?: DateTime | null | undefined,
  notIn?: DateTime[] | undefined    
};
		
export type DateWhereInputArgument = {
  AND?: DateWhereInputArgument[] | undefined,
  NOT?: DateWhereInputArgument | null | undefined,
  OR?: DateWhereInputArgument[] | undefined,
  arrayContained?: Date[] | undefined,
  arrayContains?: Date[] | undefined,
  arrayOverlaps?: Date[] | undefined,
  eq?: Date | null | undefined,
  gt?: Date | null | undefined,
  gte?: Date | null | undefined,
  ilike?: String | null | undefined,
  in?: Date[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  like?: String | null | undefined,
  lt?: Date | null | undefined,
  lte?: Date | null | undefined,
  ne?: Date | null | undefined,
  notIlike?: String | null | undefined,
  notIn?: Date[] | undefined,
  notLike?: String | null | undefined    
};
		
export type Delegation = {
  applicationBlockers: () => ApplicationBlocker[],
  applied: Boolean,
  appliedForRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: RoleapplicationOrderInputArgument | null | undefined,
    search?: RoleapplicationSearchInputArgument | null | undefined,
    where?: RoleapplicationWhereInputArgument | null | undefined
  }) => Roleapplication[],
  assignedRole: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  assignedRoleId: ID | null,
  assignmentReview: (p?: {
    orderBy?: AssignmentreviewOrderInputArgument | null | undefined,
    where?: AssignmentreviewWhereInputArgument | null | undefined
  }) => Assignmentreview | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  entryCode: String,
  experience: String | null,
  id: ID,
  memberCount: Int,
  members: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    search?: DelegationmemberSearchInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember[],
  motivation: String | null,
  papers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    search?: PaperSearchInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper[],
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type DelegationOrderInputArgument = {
  applied?: SortingParameter | null | undefined,
  assignedRoleId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  entryCode?: SortingParameter | null | undefined,
  experience?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  memberCount?: SortingParameter | null | undefined,
  motivation?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type DelegationPreview = {
  applied: Boolean,
  conferenceId: String,
  conferenceTitle: String,
  entryCode: String,
  headDelegateFullName: String,
  headDelegateSchoolId: String | null,
  headDelegateSchoolName: String | null,
  id: String,
  memberCount: Int,
  schools: String[]    
};
		
export type DelegationSearchFieldEnum = "assignedRoleId" | "conferenceId" | "entryCode" | "experience" | "id" | "motivation";
		
export type DelegationSearchInputArgument = {
  fields?: DelegationSearchFieldEnum[] | undefined,
  term: String    
};
		
export type DelegationWhereInputArgument = {
  AND?: DelegationWhereInputArgument[] | undefined,
  NOT?: DelegationWhereInputArgument | null | undefined,
  OR?: DelegationWhereInputArgument[] | undefined,
  applied?: BooleanWhereInputArgument | null | undefined,
  appliedForRoles?: RoleapplicationWhereInputArgument | null | undefined,
  assignedRole?: ConferenceroleWhereInputArgument | null | undefined,
  assignedRoleId?: IDWhereInputArgument | null | undefined,
  assignmentReview?: AssignmentreviewWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  entryCode?: StringWhereInputArgument | null | undefined,
  experience?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  memberCount?: IntWhereInputArgument | null | undefined,
  members?: DelegationmemberWhereInputArgument | null | undefined,
  motivation?: StringWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Delegationmember = {
  assignedCommittee: (p?: {
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee | null,
  assignedCommitteeId: ID | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceParticipantId: ID,
  createdAt: DateTime,
  delegation: (p?: {
    orderBy?: DelegationOrderInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation,
  delegationId: ID,
  id: ID,
  isHeadDelegate: Boolean,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  school: (p?: {
    orderBy?: SchoolOrderInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School | null,
  search_distance: Float | null,
  supervisors: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    search?: ConferencesupervisorSearchInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor[],
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User    
};
		
export type DelegationmemberOrderInputArgument = {
  assignedCommitteeId?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  isHeadDelegate?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type DelegationmemberSearchFieldEnum = "assignedCommitteeId" | "conferenceParticipantId" | "delegationId" | "id";
		
export type DelegationmemberSearchInputArgument = {
  fields?: DelegationmemberSearchFieldEnum[] | undefined,
  term: String    
};
		
export type DelegationmemberWhereInputArgument = {
  AND?: DelegationmemberWhereInputArgument[] | undefined,
  NOT?: DelegationmemberWhereInputArgument | null | undefined,
  OR?: DelegationmemberWhereInputArgument[] | undefined,
  assignedCommittee?: CommitteeWhereInputArgument | null | undefined,
  assignedCommitteeId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  isHeadDelegate?: BooleanWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  supervisors?: ConferencesupervisorWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined    
};
		
export type DigestPreviewResult = "NOTHING" | "SENT" | "UNAVAILABLE";
		
export type DocumentSituation = {
  birthdayKnown: Boolean,
  minor: Boolean | null,
  participation: String | null,
  placeholders: JSON,
  unlocked: Boolean    
};
		
export type DocumentStatusEntry = {
  documentId: ID,
  participantId: ID,
  status: String    
};
		
export type DocumentTodo = {
  failedDocumentPdfs: Int,
  unclearGuardianSheets: Int    
};
		
export type DocumentinvalidationEnum = "DETAILS_CHANGED" | "NEW_VERSION" | "RESET" | "TEAM";
		
export type DocumentkindEnum = "REFERENCE" | "SIGNED";
		
export type DocumentparticipationEnum = "DELEGATE" | "SINGLE" | "SUPERVISOR";
		
export type DocumentparticipationEnumWhereInputArgument = {
  AND?: DocumentparticipationEnumWhereInputArgument[] | undefined,
  NOT?: DocumentparticipationEnumWhereInputArgument | null | undefined,
  OR?: DocumentparticipationEnumWhereInputArgument[] | undefined,
  arrayContained?: DocumentparticipationEnum[] | undefined,
  arrayContains?: DocumentparticipationEnum[] | undefined,
  arrayOverlaps?: DocumentparticipationEnum[] | undefined,
  eq?: DocumentparticipationEnum[] | undefined,
  in?: DocumentparticipationEnum[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  ne?: DocumentparticipationEnum[] | undefined,
  notIn?: DocumentparticipationEnum[] | undefined    
};
		
export type Documentprogress = {
  answers: JSON,
  createdAt: DateTime,
  document: (p?: {
    orderBy?: ConferencedocumentOrderInputArgument | null | undefined,
    where?: ConferencedocumentWhereInputArgument | null | undefined
  }) => Conferencedocument,
  documentId: ID,
  id: ID,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  participantId: ID,
  search_distance: Float | null,
  updatedAt: DateTime,
  version: (p?: {
    orderBy?: ConferencedocumentversionOrderInputArgument | null | undefined,
    where?: ConferencedocumentversionWhereInputArgument | null | undefined
  }) => Conferencedocumentversion,
  versionId: ID    
};
		
export type DocumentprogressOrderInputArgument = {
  answers?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  documentId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  participantId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  versionId?: SortingParameter | null | undefined    
};
		
export type DocumentprogressSearchFieldEnum = "documentId" | "id" | "participantId" | "versionId";
		
export type DocumentprogressSearchInputArgument = {
  fields?: DocumentprogressSearchFieldEnum[] | undefined,
  term: String    
};
		
export type DocumentprogressWhereInputArgument = {
  AND?: DocumentprogressWhereInputArgument[] | undefined,
  NOT?: DocumentprogressWhereInputArgument | null | undefined,
  OR?: DocumentprogressWhereInputArgument[] | undefined,
  answers?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  document?: ConferencedocumentWhereInputArgument | null | undefined,
  documentId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  participantId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  version?: ConferencedocumentversionWhereInputArgument | null | undefined,
  versionId?: IDWhereInputArgument | null | undefined    
};
		
export type DocumentreviewEnum = "PROBLEM";
		
export type Documentsignature = {
  answers: JSON,
  changes: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentsignaturechangeOrderInputArgument | null | undefined,
    search?: DocumentsignaturechangeSearchInputArgument | null | undefined,
    where?: DocumentsignaturechangeWhereInputArgument | null | undefined
  }) => Documentsignaturechange[],
  createdAt: DateTime,
  detailsSnapshot: JSON,
  document: (p?: {
    orderBy?: ConferencedocumentOrderInputArgument | null | undefined,
    where?: ConferencedocumentWhereInputArgument | null | undefined
  }) => Conferencedocument,
  documentId: ID,
  id: ID,
  invalidatedAt: DateTime | null,
  invalidatedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  invalidatedById: ID | null,
  invalidatedReason: DocumentinvalidationEnum | null,
  ip: String | null,
  kioskSession: (p?: {
    orderBy?: KiosksessionOrderInputArgument | null | undefined,
    where?: KiosksessionWhereInputArgument | null | undefined
  }) => Kiosksession | null,
  kioskSessionId: ID | null,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  participantId: ID,
  pdfFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  pdfFileId: ID | null,
  recordedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  recordedById: ID | null,
  scans: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentsignaturescanOrderInputArgument | null | undefined,
    search?: DocumentsignaturescanSearchInputArgument | null | undefined,
    where?: DocumentsignaturescanWhereInputArgument | null | undefined
  }) => Documentsignaturescan[],
  search_distance: Float | null,
  signatureFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  signatureFileId: ID | null,
  signedAt: DateTime,
  signerName: String | null,
  updatedAt: DateTime,
  userAgent: String | null,
  version: (p?: {
    orderBy?: ConferencedocumentversionOrderInputArgument | null | undefined,
    where?: ConferencedocumentversionWhereInputArgument | null | undefined
  }) => Conferencedocumentversion,
  versionId: ID,
  via: DocumentsignatureviaEnum    
};
		
export type DocumentsignatureOrderInputArgument = {
  answers?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  detailsSnapshot?: SortingParameter | null | undefined,
  documentId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  invalidatedAt?: SortingParameter | null | undefined,
  invalidatedById?: SortingParameter | null | undefined,
  invalidatedReason?: SortingParameter | null | undefined,
  ip?: SortingParameter | null | undefined,
  kioskSessionId?: SortingParameter | null | undefined,
  participantId?: SortingParameter | null | undefined,
  pdfFileId?: SortingParameter | null | undefined,
  recordedById?: SortingParameter | null | undefined,
  signatureFileId?: SortingParameter | null | undefined,
  signedAt?: SortingParameter | null | undefined,
  signerName?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userAgent?: SortingParameter | null | undefined,
  versionId?: SortingParameter | null | undefined,
  via?: SortingParameter | null | undefined    
};
		
export type DocumentsignatureSearchFieldEnum = "documentId" | "id" | "invalidatedById" | "ip" | "kioskSessionId" | "participantId" | "pdfFileId" | "recordedById" | "signatureFileId" | "signerName" | "userAgent" | "versionId";
		
export type DocumentsignatureSearchInputArgument = {
  fields?: DocumentsignatureSearchFieldEnum[] | undefined,
  term: String    
};
		
export type DocumentsignatureWhereInputArgument = {
  AND?: DocumentsignatureWhereInputArgument[] | undefined,
  NOT?: DocumentsignatureWhereInputArgument | null | undefined,
  OR?: DocumentsignatureWhereInputArgument[] | undefined,
  answers?: JSONWhereInputArgument | null | undefined,
  changes?: DocumentsignaturechangeWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  detailsSnapshot?: JSONWhereInputArgument | null | undefined,
  document?: ConferencedocumentWhereInputArgument | null | undefined,
  documentId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  invalidatedAt?: DateTimeWhereInputArgument | null | undefined,
  invalidatedBy?: UserWhereInputArgument | null | undefined,
  invalidatedById?: IDWhereInputArgument | null | undefined,
  invalidatedReason?: DocumentinvalidationEnum | null | undefined,
  ip?: StringWhereInputArgument | null | undefined,
  kioskSession?: KiosksessionWhereInputArgument | null | undefined,
  kioskSessionId?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  participantId?: IDWhereInputArgument | null | undefined,
  pdfFile?: StoredfileWhereInputArgument | null | undefined,
  pdfFileId?: IDWhereInputArgument | null | undefined,
  recordedBy?: UserWhereInputArgument | null | undefined,
  recordedById?: IDWhereInputArgument | null | undefined,
  scans?: DocumentsignaturescanWhereInputArgument | null | undefined,
  signatureFile?: StoredfileWhereInputArgument | null | undefined,
  signatureFileId?: IDWhereInputArgument | null | undefined,
  signedAt?: DateTimeWhereInputArgument | null | undefined,
  signerName?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  userAgent?: StringWhereInputArgument | null | undefined,
  version?: ConferencedocumentversionWhereInputArgument | null | undefined,
  versionId?: IDWhereInputArgument | null | undefined,
  via?: DocumentsignatureviaEnum | null | undefined    
};
		
export type Documentsignaturechange = {
  after: JSON | null,
  before: JSON | null,
  changedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  changedById: ID | null,
  createdAt: DateTime,
  fieldId: ID,
  id: ID,
  reason: String,
  search_distance: Float | null,
  signature: (p?: {
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature,
  signatureId: ID    
};
		
export type DocumentsignaturechangeOrderInputArgument = {
  after?: SortingParameter | null | undefined,
  before?: SortingParameter | null | undefined,
  changedById?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  fieldId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  reason?: SortingParameter | null | undefined,
  signatureId?: SortingParameter | null | undefined    
};
		
export type DocumentsignaturechangeSearchFieldEnum = "changedById" | "fieldId" | "id" | "reason" | "signatureId";
		
export type DocumentsignaturechangeSearchInputArgument = {
  fields?: DocumentsignaturechangeSearchFieldEnum[] | undefined,
  term: String    
};
		
export type DocumentsignaturechangeWhereInputArgument = {
  AND?: DocumentsignaturechangeWhereInputArgument[] | undefined,
  NOT?: DocumentsignaturechangeWhereInputArgument | null | undefined,
  OR?: DocumentsignaturechangeWhereInputArgument[] | undefined,
  after?: JSONWhereInputArgument | null | undefined,
  before?: JSONWhereInputArgument | null | undefined,
  changedBy?: UserWhereInputArgument | null | undefined,
  changedById?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  fieldId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  reason?: StringWhereInputArgument | null | undefined,
  signature?: DocumentsignatureWhereInputArgument | null | undefined,
  signatureId?: IDWhereInputArgument | null | undefined    
};
		
export type Documentsignaturescan = {
  createdAt: DateTime,
  id: ID,
  scan: (p?: {
    orderBy?: PostalscanOrderInputArgument | null | undefined,
    where?: PostalscanWhereInputArgument | null | undefined
  }) => Postalscan,
  scanId: ID,
  search_distance: Float | null,
  signature: (p?: {
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature,
  signatureId: ID    
};
		
export type DocumentsignaturescanOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  scanId?: SortingParameter | null | undefined,
  signatureId?: SortingParameter | null | undefined    
};
		
export type DocumentsignaturescanSearchFieldEnum = "id" | "scanId" | "signatureId";
		
export type DocumentsignaturescanSearchInputArgument = {
  fields?: DocumentsignaturescanSearchFieldEnum[] | undefined,
  term: String    
};
		
export type DocumentsignaturescanWhereInputArgument = {
  AND?: DocumentsignaturescanWhereInputArgument[] | undefined,
  NOT?: DocumentsignaturescanWhereInputArgument | null | undefined,
  OR?: DocumentsignaturescanWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  scan?: PostalscanWhereInputArgument | null | undefined,
  scanId?: IDWhereInputArgument | null | undefined,
  signature?: DocumentsignatureWhereInputArgument | null | undefined,
  signatureId?: IDWhereInputArgument | null | undefined    
};
		
export type DocumentsignatureviaEnum = "DIGITAL" | "PAPER";
		
export type DocumentstepEnum = "AGE" | "DETAILS" | "DONE" | "GUARDIAN_POST" | "GUARDIAN_SHEET" | "INFO";
		
export type Documenttemplate = {
  content: JSON,
  createdAt: DateTime,
  guardiansSign: Boolean,
  id: ID,
  kind: DocumentkindEnum,
  search_distance: Float | null,
  sortOrder: Int,
  title: String,
  updatedAt: DateTime,
  updatedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  updatedById: ID | null    
};
		
export type DocumenttemplateOrderInputArgument = {
  content?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  guardiansSign?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  sortOrder?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  updatedById?: SortingParameter | null | undefined    
};
		
export type DocumenttemplateWhereInputArgument = {
  AND?: DocumenttemplateWhereInputArgument[] | undefined,
  NOT?: DocumenttemplateWhereInputArgument | null | undefined,
  OR?: DocumenttemplateWhereInputArgument[] | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  guardiansSign?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: DocumentkindEnum | null | undefined,
  sortOrder?: IntWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  updatedBy?: UserWhereInputArgument | null | undefined,
  updatedById?: IDWhereInputArgument | null | undefined    
};
		
export type EmailAddress = string;
		
export type EmailKindStats = {
  failed: Int,
  kind: EmailkindEnum,
  sent: Int,
  skipped: Int    
};
		
export type EmailPreview = {
  html: String,
  subject: String    
};
		
export type EmailStatusResult = {
  email: String,
  status: TeamInvitationEmailStatus    
};
		
export type EmailkindEnum = "ACCOUNT_CHANGED" | "ANNOUNCEMENT" | "APPLICATION_DEADLINE_REMINDER" | "APPLICATION_SENT" | "ASSIGNMENT_ACCEPTED" | "ASSIGNMENT_REJECTED" | "BADGE_FOUND" | "CERTIFICATE_AVAILABLE" | "CHASE_INTRO_REMINDER" | "CHAT_REPORTED" | "DELEGATION_CREATED" | "DELEGATION_JOINED" | "DELEGATION_MEMBER_JOINED" | "DOCUMENTS_SIGNED" | "OPEN_ISSUES_REMINDER" | "PAPERWORK_PROBLEM" | "PAPER_REVIEWED" | "PAPER_SUBMITTED" | "PAYMENT_DEADLINE_REMINDER" | "PAYMENT_RECEIVED" | "PAYMENT_UNLOCKED" | "PHONE_READY_REMINDER" | "POSTAL_DEADLINE_REMINDER" | "POSTAL_RECEIVED" | "POSTAL_UNLOCKED" | "SCAN_PROBLEM" | "SUPERVISOR_ASSIGNMENT_SUMMARY" | "SUPERVISOR_CONNECTED" | "SUPERVISOR_STUDENT_LINKED" | "SURVEY_PUBLISHED" | "SURVEY_REMINDER" | "TEAM_INVITATION" | "TEAM_KICKOFF" | "TEAM_WELCOME" | "UNREAD_MESSAGES" | "WAITING_LIST_REGISTERED" | "WAITING_LIST_SEATED";
		
export type Emaillog = {
  attempts: Int,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  email: String | null,
  error: String | null,
  id: ID,
  kind: EmailkindEnum,
  search_distance: Float | null,
  sentAt: DateTime | null,
  sentBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  sentById: ID | null,
  status: EmailstatusEnum,
  subjectKey: String,
  trigger: EmailtriggerEnum,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  userId: ID | null    
};
		
export type EmaillogOrderInputArgument = {
  attempts?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  email?: SortingParameter | null | undefined,
  error?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  sentAt?: SortingParameter | null | undefined,
  sentById?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  subjectKey?: SortingParameter | null | undefined,
  trigger?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type EmaillogSearchFieldEnum = "conferenceId" | "email" | "error" | "id" | "sentById" | "subjectKey" | "userId";
		
export type EmaillogSearchInputArgument = {
  fields?: EmaillogSearchFieldEnum[] | undefined,
  term: String    
};
		
export type EmaillogWhereInputArgument = {
  AND?: EmaillogWhereInputArgument[] | undefined,
  NOT?: EmaillogWhereInputArgument | null | undefined,
  OR?: EmaillogWhereInputArgument[] | undefined,
  attempts?: IntWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  email?: StringWhereInputArgument | null | undefined,
  error?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: EmailkindEnum | null | undefined,
  sentAt?: DateTimeWhereInputArgument | null | undefined,
  sentBy?: UserWhereInputArgument | null | undefined,
  sentById?: IDWhereInputArgument | null | undefined,
  status?: EmailstatusEnum | null | undefined,
  subjectKey?: StringWhereInputArgument | null | undefined,
  trigger?: EmailtriggerEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type EmailstatusEnum = "FAILED" | "SENDING" | "SENT" | "SKIPPED";
		
export type EmailtriggerEnum = "AUTOMATIC" | "MANUAL";
		
export type EntranceSummary = {
  checkedIn: Int,
  expected: Int,
  minorsWithoutConsent: Int    
};
		
export type FlagCollectionData = {
  flags: () => FlagProgress[],
  stats: () => FlagCollectionStats    
};
		
export type FlagCollectionStats = {
  completedFlags: Int,
  foundPieces: Int,
  totalFlags: Int,
  totalPieces: Int,
  unlockedPieces: Int    
};
		
export type FlagPiece = {
  agendaItemId: String | null,
  agendaItemTitle: String | null,
  committeeAbbreviation: String | null,
  id: String,
  state: FlagPieceState    
};
		
export type FlagPieceState = "FOUND" | "LOCKED" | "UNLOCKED";
		
export type FlagProgress = {
  abbreviation: String | null,
  alpha2Code: String | null,
  alpha3Code: String | null,
  foundPieces: Int,
  icon: String | null,
  id: String,
  isComplete: Boolean,
  name: String,
  pieces: () => FlagPiece[],
  totalPieces: Int,
  type: FlagType,
  unlockedPieces: Int    
};
		
export type FlagType = "NATION" | "NSA";
		
export type FlagTypeForUnlock = "NATION" | "NSA";
		
export type Float = number;
		
export type FloatWhereInputArgument = {
  AND?: FloatWhereInputArgument[] | undefined,
  NOT?: FloatWhereInputArgument | null | undefined,
  OR?: FloatWhereInputArgument[] | undefined,
  arrayContained?: Float[] | undefined,
  arrayContains?: Float[] | undefined,
  arrayOverlaps?: Float[] | undefined,
  eq?: Float | null | undefined,
  gt?: Float | null | undefined,
  gte?: Float | null | undefined,
  ilike?: String | null | undefined,
  in?: Float[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  like?: String | null | undefined,
  lt?: Float | null | undefined,
  lte?: Float | null | undefined,
  ne?: Float | null | undefined,
  notIlike?: String | null | undefined,
  notIn?: Float[] | undefined,
  notLike?: String | null | undefined    
};
		
export type FollowableAgendaItem = {
  committeeAbbreviation: String,
  committeeId: ID,
  committeeName: String,
  digest: Boolean,
  email: Boolean,
  following: Boolean,
  id: ID,
  ownCommittee: Boolean,
  slack: Boolean,
  title: String,
  webhookId: ID | null    
};
		
export type FoodpreferenceEnum = "OMNIVORE" | "VEGAN" | "VEGETARIAN";
		
export type GenderEnum = "DIVERSE" | "FEMALE" | "MALE" | "NO_STATEMENT";
		
export type GuardianSheetDownloader = "OWN" | "TEAM";
		
export type GuardianreadingsourceEnum = "MANUAL" | "SCAN";
		
export type GuardianreadingvalueEnum = "NO" | "UNCLEAR" | "YES";
		
export type Guardiansheet = {
  createdAt: DateTime,
  downloadedAt: DateTime | null,
  guardianNames: String[],
  id: ID,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  participantId: ID,
  readings: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuardiansheetreadingOrderInputArgument | null | undefined,
    search?: GuardiansheetreadingSearchInputArgument | null | undefined,
    where?: GuardiansheetreadingWhereInputArgument | null | undefined
  }) => Guardiansheetreading[],
  search_distance: Float | null,
  signatures: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuardiansheetsignatureOrderInputArgument | null | undefined,
    search?: GuardiansheetsignatureSearchInputArgument | null | undefined,
    where?: GuardiansheetsignatureWhereInputArgument | null | undefined
  }) => Guardiansheetsignature[],
  supersededAt: DateTime | null    
};
		
export type GuardiansheetOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  downloadedAt?: SortingParameter | null | undefined,
  guardianNames?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  participantId?: SortingParameter | null | undefined,
  supersededAt?: SortingParameter | null | undefined    
};
		
export type GuardiansheetSearchFieldEnum = "guardianNames" | "id" | "participantId";
		
export type GuardiansheetSearchInputArgument = {
  fields?: GuardiansheetSearchFieldEnum[] | undefined,
  term: String    
};
		
export type GuardiansheetWhereInputArgument = {
  AND?: GuardiansheetWhereInputArgument[] | undefined,
  NOT?: GuardiansheetWhereInputArgument | null | undefined,
  OR?: GuardiansheetWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  downloadedAt?: DateTimeWhereInputArgument | null | undefined,
  guardianNames?: StringArrayWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  participantId?: IDWhereInputArgument | null | undefined,
  readings?: GuardiansheetreadingWhereInputArgument | null | undefined,
  signatures?: GuardiansheetsignatureWhereInputArgument | null | undefined,
  supersededAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Guardiansheetreading = {
  createdAt: DateTime,
  document: (p?: {
    orderBy?: ConferencedocumentOrderInputArgument | null | undefined,
    where?: ConferencedocumentWhereInputArgument | null | undefined
  }) => Conferencedocument,
  documentId: ID,
  guardianIndex: Int,
  id: ID,
  placeDate: GuardianreadingvalueEnum,
  readBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  readById: ID | null,
  scan: (p?: {
    orderBy?: PostalscanOrderInputArgument | null | undefined,
    where?: PostalscanWhereInputArgument | null | undefined
  }) => Postalscan | null,
  scanId: ID | null,
  search_distance: Float | null,
  sheet: (p?: {
    orderBy?: GuardiansheetOrderInputArgument | null | undefined,
    where?: GuardiansheetWhereInputArgument | null | undefined
  }) => Guardiansheet,
  sheetId: ID,
  signed: GuardianreadingvalueEnum,
  source: GuardianreadingsourceEnum,
  updatedAt: DateTime    
};
		
export type GuardiansheetreadingOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  documentId?: SortingParameter | null | undefined,
  guardianIndex?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  placeDate?: SortingParameter | null | undefined,
  readById?: SortingParameter | null | undefined,
  scanId?: SortingParameter | null | undefined,
  sheetId?: SortingParameter | null | undefined,
  signed?: SortingParameter | null | undefined,
  source?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type GuardiansheetreadingSearchFieldEnum = "documentId" | "id" | "readById" | "scanId" | "sheetId";
		
export type GuardiansheetreadingSearchInputArgument = {
  fields?: GuardiansheetreadingSearchFieldEnum[] | undefined,
  term: String    
};
		
export type GuardiansheetreadingWhereInputArgument = {
  AND?: GuardiansheetreadingWhereInputArgument[] | undefined,
  NOT?: GuardiansheetreadingWhereInputArgument | null | undefined,
  OR?: GuardiansheetreadingWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  document?: ConferencedocumentWhereInputArgument | null | undefined,
  documentId?: IDWhereInputArgument | null | undefined,
  guardianIndex?: IntWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  placeDate?: GuardianreadingvalueEnum | null | undefined,
  readBy?: UserWhereInputArgument | null | undefined,
  readById?: IDWhereInputArgument | null | undefined,
  scan?: PostalscanWhereInputArgument | null | undefined,
  scanId?: IDWhereInputArgument | null | undefined,
  sheet?: GuardiansheetWhereInputArgument | null | undefined,
  sheetId?: IDWhereInputArgument | null | undefined,
  signed?: GuardianreadingvalueEnum | null | undefined,
  source?: GuardianreadingsourceEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Guardiansheetsignature = {
  createdAt: DateTime,
  id: ID,
  search_distance: Float | null,
  sheet: (p?: {
    orderBy?: GuardiansheetOrderInputArgument | null | undefined,
    where?: GuardiansheetWhereInputArgument | null | undefined
  }) => Guardiansheet,
  sheetId: ID,
  signature: (p?: {
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature,
  signatureId: ID    
};
		
export type GuardiansheetsignatureOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  sheetId?: SortingParameter | null | undefined,
  signatureId?: SortingParameter | null | undefined    
};
		
export type GuardiansheetsignatureSearchFieldEnum = "id" | "sheetId" | "signatureId";
		
export type GuardiansheetsignatureSearchInputArgument = {
  fields?: GuardiansheetsignatureSearchFieldEnum[] | undefined,
  term: String    
};
		
export type GuardiansheetsignatureWhereInputArgument = {
  AND?: GuardiansheetsignatureWhereInputArgument[] | undefined,
  NOT?: GuardiansheetsignatureWhereInputArgument | null | undefined,
  OR?: GuardiansheetsignatureWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  sheet?: GuardiansheetWhereInputArgument | null | undefined,
  sheetId?: IDWhereInputArgument | null | undefined,
  signature?: DocumentsignatureWhereInputArgument | null | undefined,
  signatureId?: IDWhereInputArgument | null | undefined    
};
		
export type GuideAudienceInput = {
  roleIds?: ID[] | undefined,
  type: GuideAudienceType    
};
		
export type GuideAudienceType = "customRoles" | "delegates" | "everyone" | "nonStateActors" | "supervisors";
		
export type GuideCommitteeMatrixView = {
  committees: () => GuideMatrixCommittee[],
  hasTemplate: Boolean,
  rows: () => GuideMatrixRow[]    
};
		
export type GuideConferenceTitle = {
  id: ID,
  title: String    
};
		
export type GuideEntryView = {
  indent: Int,
  key: String,
  pageId: ID,
  title: String    
};
		
export type GuideFileUrl = {
  fileId: ID,
  fileName: String | null,
  url: String    
};
		
export type GuideHeadingView = {
  anchor: String,
  level: Int,
  text: String    
};
		
export type GuideMarkdown = {
  markdown: String,
  omittedBlocks: String[]    
};
		
export type GuideMatrixCell = {
  agendaItemId: ID | null,
  committeeId: ID | null,
  kind: String,
  pageId: ID | null,
  state: GuidePageState | null,
  title: String | null    
};
		
export type GuideMatrixCommittee = {
  abbreviation: String,
  id: ID,
  name: String,
  published: Int,
  total: Int    
};
		
export type GuideMatrixPage = {
  id: ID,
  state: GuidePageState,
  title: String    
};
		
export type GuideMatrixRow = {
  cells: () => GuideMatrixCell[],
  key: String,
  kind: String,
  label: String | null,
  number: Int | null,
  page: () => GuideMatrixPage | null    
};
		
export type GuideOutlineDraftChange = {
  draft: JSON,
  draftUpdatedAt: DateTime,
  sectionId: String | null    
};
		
export type GuidePagePublishPreview = {
  firstPublish: Boolean,
  reaches: () => GuideConferenceTitle[],
  scope: GuideScopeKind,
  scopeChanges: Boolean,
  stopsReaching: () => GuideConferenceTitle[],
  textChanges: Boolean,
  titleChanges: Boolean    
};
		
export type GuidePageState = "CHANGED" | "DRAFT" | "PUBLISHED";
		
export type GuidePendingChanges = {
  pages: () => GuidePendingPage[],
  sidebarChanged: Boolean,
  sidebarPublished: Boolean    
};
		
export type GuidePendingPage = {
  id: ID,
  kind: String,
  state: GuidePageState,
  title: String    
};
		
export type GuidePreviewAudience = "CUSTOM_ROLE" | "DELEGATE" | "EVERYTHING" | "NON_STATE_ACTOR" | "SUPERVISOR";
		
export type GuidePublishedChanges = {
  publishedPageIds: ID[],
  sidebarPublished: Boolean    
};
		
export type GuideReaderGroupView = {
  roleId: ID | null,
  roleName: String | null,
  type: String    
};
		
export type GuideReaderPage = {
  content: JSON,
  entryKey: String,
  headings: () => GuideHeadingView[],
  next: () => GuideEntryView | null,
  pageId: ID,
  pdfUrl: String | null,
  previous: () => GuideEntryView | null,
  sectionTitle: String,
  title: String,
  updatedAt: DateTime    
};
		
export type GuideScopeKind = "CONFERENCE" | "EVERYWHERE" | "SERIES" | "YEAR";
		
export type GuideSectionView = {
  entries: () => GuideEntryView[],
  key: String,
  title: String    
};
		
export type GuideTemplateSlotInput = {
  label?: String | null | undefined,
  pageId?: ID | null | undefined,
  type: GuideTemplateSlotType    
};
		
export type GuideTemplateSlotType = "agendaItemPages" | "committeePage" | "page";
		
export type GuideView = {
  preview: Boolean,
  sections: () => GuideSectionView[]    
};
		
export type GuideVisibility = "all" | "none" | "own" | "some";
		
export type GuideVisibilityRow = {
  cells: GuideVisibility[],
  key: String,
  kind: String,
  sectionId: String | null,
  title: String    
};
		
export type GuideVisibilityView = {
  groups: () => GuideReaderGroupView[],
  rows: () => GuideVisibilityRow[]    
};
		
export type Guideoutline = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  draft: JSON,
  draftUpdatedAt: DateTime,
  draftUpdatedById: ID | null,
  id: ID,
  published: JSON | null,
  publishedAt: DateTime | null,
  publishedById: ID | null,
  search_distance: Float | null,
  updatedAt: DateTime,
  versions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuideoutlineversionOrderInputArgument | null | undefined,
    search?: GuideoutlineversionSearchInputArgument | null | undefined,
    where?: GuideoutlineversionWhereInputArgument | null | undefined
  }) => Guideoutlineversion[]    
};
		
export type GuideoutlineOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  draft?: SortingParameter | null | undefined,
  draftUpdatedAt?: SortingParameter | null | undefined,
  draftUpdatedById?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  published?: SortingParameter | null | undefined,
  publishedAt?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type GuideoutlineWhereInputArgument = {
  AND?: GuideoutlineWhereInputArgument[] | undefined,
  NOT?: GuideoutlineWhereInputArgument | null | undefined,
  OR?: GuideoutlineWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  draft?: JSONWhereInputArgument | null | undefined,
  draftUpdatedAt?: DateTimeWhereInputArgument | null | undefined,
  draftUpdatedById?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  published?: JSONWhereInputArgument | null | undefined,
  publishedAt?: DateTimeWhereInputArgument | null | undefined,
  publishedById?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  versions?: GuideoutlineversionWhereInputArgument | null | undefined    
};
		
export type Guideoutlineversion = {
  createdAt: DateTime,
  guideOutline: (p?: {
    orderBy?: GuideoutlineOrderInputArgument | null | undefined,
    where?: GuideoutlineWhereInputArgument | null | undefined
  }) => Guideoutline,
  id: ID,
  number: Int,
  outline: JSON,
  outlineId: ID,
  publishedById: ID | null,
  search_distance: Float | null    
};
		
export type GuideoutlineversionOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  number?: SortingParameter | null | undefined,
  outline?: SortingParameter | null | undefined,
  outlineId?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined    
};
		
export type GuideoutlineversionSearchFieldEnum = "id" | "outlineId" | "publishedById";
		
export type GuideoutlineversionSearchInputArgument = {
  fields?: GuideoutlineversionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type GuideoutlineversionWhereInputArgument = {
  AND?: GuideoutlineversionWhereInputArgument[] | undefined,
  NOT?: GuideoutlineversionWhereInputArgument | null | undefined,
  OR?: GuideoutlineversionWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  guideOutline?: GuideoutlineWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  number?: IntWhereInputArgument | null | undefined,
  outline?: JSONWhereInputArgument | null | undefined,
  outlineId?: IDWhereInputArgument | null | undefined,
  publishedById?: IDWhereInputArgument | null | undefined    
};
		
export type Guidepage = {
  agendaItem: (p?: {
    orderBy?: CommitteeagendaitemOrderInputArgument | null | undefined,
    where?: CommitteeagendaitemWhereInputArgument | null | undefined
  }) => Committeeagendaitem | null,
  agendaItemId: ID | null,
  committee: (p?: {
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee | null,
  committeeId: ID | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference | null,
  conferenceId: ID | null,
  content: JSON,
  createdAt: DateTime,
  draftMarkdown: () => GuideMarkdown,
  draftUpdatedAt: DateTime,
  draftUpdatedById: ID | null,
  id: ID,
  kind: GuidepagekindEnum,
  publishedConference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference | null,
  publishedConferenceId: ID | null,
  publishedScope: GuideScopeKind | null,
  publishedSeries: (p?: {
    orderBy?: ConferenceseriesOrderInputArgument | null | undefined,
    where?: ConferenceseriesWhereInputArgument | null | undefined
  }) => Conferenceseries | null,
  publishedSeriesId: ID | null,
  publishedVersion: (p?: {
    orderBy?: GuidepageversionOrderInputArgument | null | undefined,
    where?: GuidepageversionWhereInputArgument | null | undefined
  }) => Guidepageversion | null,
  publishedVersionId: ID | null,
  publishedYear: Int | null,
  scope: GuideScopeKind,
  search_distance: Float | null,
  series: (p?: {
    orderBy?: ConferenceseriesOrderInputArgument | null | undefined,
    where?: ConferenceseriesWhereInputArgument | null | undefined
  }) => Conferenceseries | null,
  seriesId: ID | null,
  title: String,
  updatedAt: DateTime,
  usedInSidebars: String[],
  versions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuidepageversionOrderInputArgument | null | undefined,
    search?: GuidepageversionSearchInputArgument | null | undefined,
    where?: GuidepageversionWhereInputArgument | null | undefined
  }) => Guidepageversion[],
  year: Int | null    
};
		
export type GuidepageOrderInputArgument = {
  agendaItemId?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  content?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  draftUpdatedAt?: SortingParameter | null | undefined,
  draftUpdatedById?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  publishedConferenceId?: SortingParameter | null | undefined,
  publishedSeriesId?: SortingParameter | null | undefined,
  publishedVersionId?: SortingParameter | null | undefined,
  publishedYear?: SortingParameter | null | undefined,
  seriesId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  year?: SortingParameter | null | undefined    
};
		
export type GuidepageSearchFieldEnum = "title";
		
export type GuidepageSearchInputArgument = {
  fields?: GuidepageSearchFieldEnum[] | undefined,
  term: String    
};
		
export type GuidepageWhereInputArgument = {
  AND?: GuidepageWhereInputArgument[] | undefined,
  NOT?: GuidepageWhereInputArgument | null | undefined,
  OR?: GuidepageWhereInputArgument[] | undefined,
  agendaItem?: CommitteeagendaitemWhereInputArgument | null | undefined,
  agendaItemId?: IDWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  draftUpdatedAt?: DateTimeWhereInputArgument | null | undefined,
  draftUpdatedById?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: GuidepagekindEnum | null | undefined,
  publishedConference?: ConferenceWhereInputArgument | null | undefined,
  publishedConferenceId?: IDWhereInputArgument | null | undefined,
  publishedSeries?: ConferenceseriesWhereInputArgument | null | undefined,
  publishedSeriesId?: IDWhereInputArgument | null | undefined,
  publishedVersion?: GuidepageversionWhereInputArgument | null | undefined,
  publishedVersionId?: IDWhereInputArgument | null | undefined,
  publishedYear?: IntWhereInputArgument | null | undefined,
  series?: ConferenceseriesWhereInputArgument | null | undefined,
  seriesId?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  versions?: GuidepageversionWhereInputArgument | null | undefined,
  year?: IntWhereInputArgument | null | undefined    
};
		
export type Guidepagefile = {
  createdAt: DateTime,
  file: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile,
  fileId: ID,
  id: ID,
  page: (p?: {
    orderBy?: GuidepageOrderInputArgument | null | undefined,
    where?: GuidepageWhereInputArgument | null | undefined
  }) => Guidepage,
  pageId: ID,
  search_distance: Float | null    
};
		
export type GuidepagefileOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  pageId?: SortingParameter | null | undefined    
};
		
export type GuidepagefileSearchFieldEnum = "fileId" | "id" | "pageId";
		
export type GuidepagefileSearchInputArgument = {
  fields?: GuidepagefileSearchFieldEnum[] | undefined,
  term: String    
};
		
export type GuidepagefileWhereInputArgument = {
  AND?: GuidepagefileWhereInputArgument[] | undefined,
  NOT?: GuidepagefileWhereInputArgument | null | undefined,
  OR?: GuidepagefileWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  file?: StoredfileWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  page?: GuidepageWhereInputArgument | null | undefined,
  pageId?: IDWhereInputArgument | null | undefined    
};
		
export type GuidepagekindEnum = "AGENDA_ITEM" | "COMMITTEE" | "GENERAL";
		
export type Guidepageversion = {
  conferenceId: ID | null,
  content: JSON,
  createdAt: DateTime,
  id: ID,
  markdown: () => GuideMarkdown,
  number: Int,
  page: (p?: {
    orderBy?: GuidepageOrderInputArgument | null | undefined,
    where?: GuidepageWhereInputArgument | null | undefined
  }) => Guidepage,
  pageId: ID,
  pdfFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  pdfFileId: ID | null,
  pdfUrl: String | null,
  publishedById: ID | null,
  scope: GuideScopeKind,
  search_distance: Float | null,
  seriesId: ID | null,
  title: String,
  year: Int | null    
};
		
export type GuidepageversionOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  content?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  number?: SortingParameter | null | undefined,
  pageId?: SortingParameter | null | undefined,
  pdfFileId?: SortingParameter | null | undefined,
  publishedById?: SortingParameter | null | undefined,
  seriesId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  year?: SortingParameter | null | undefined    
};
		
export type GuidepageversionSearchFieldEnum = "conferenceId" | "id" | "pageId" | "pdfFileId" | "publishedById" | "seriesId" | "title";
		
export type GuidepageversionSearchInputArgument = {
  fields?: GuidepageversionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type GuidepageversionWhereInputArgument = {
  AND?: GuidepageversionWhereInputArgument[] | undefined,
  NOT?: GuidepageversionWhereInputArgument | null | undefined,
  OR?: GuidepageversionWhereInputArgument[] | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  number?: IntWhereInputArgument | null | undefined,
  page?: GuidepageWhereInputArgument | null | undefined,
  pageId?: IDWhereInputArgument | null | undefined,
  pdfFile?: StoredfileWhereInputArgument | null | undefined,
  pdfFileId?: IDWhereInputArgument | null | undefined,
  publishedById?: IDWhereInputArgument | null | undefined,
  seriesId?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  year?: IntWhereInputArgument | null | undefined    
};
		
export type HiddenChatMessage = {
  authorName: String | null,
  authorParticipantId: ID | null,
  body: String,
  createdAt: DateTime,
  hiddenAt: DateTime,
  hiddenByName: String | null,
  hiddenReason: String,
  id: ID    
};
		
export type ID = string;
		
export type IDWhereInputArgument = {
  AND?: IDWhereInputArgument[] | undefined,
  NOT?: IDWhereInputArgument | null | undefined,
  OR?: IDWhereInputArgument[] | undefined,
  arrayContained?: ID[] | undefined,
  arrayContains?: ID[] | undefined,
  arrayOverlaps?: ID[] | undefined,
  eq?: ID | null | undefined,
  gt?: ID | null | undefined,
  gte?: ID | null | undefined,
  ilike?: String | null | undefined,
  in?: ID[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  like?: String | null | undefined,
  lt?: ID | null | undefined,
  lte?: ID | null | undefined,
  ne?: ID | null | undefined,
  notIlike?: String | null | undefined,
  notIn?: ID[] | undefined,
  notLike?: String | null | undefined    
};
		
export type ImpersonationStatus = {
  impersonatedUser: () => ImpersonationUser | null,
  isImpersonating: Boolean,
  originalUser: () => ImpersonationUser | null    
};
		
export type ImpersonationUser = {
  email: String,
  family_name: String | null,
  given_name: String | null,
  preferred_username: String | null,
  sub: String    
};
		
export type ImportedGuideFile = {
  fileName: String,
  id: ID,
  mimeType: String,
  size: Int    
};
		
export type Instancelink = {
  createdAt: DateTime,
  id: ID,
  lastError: String | null,
  lastEventAt: DateTime | null,
  lastReconcileAt: DateTime | null,
  remoteUrl: String,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type InstancelinkOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  lastError?: SortingParameter | null | undefined,
  lastEventAt?: SortingParameter | null | undefined,
  lastReconcileAt?: SortingParameter | null | undefined,
  remoteUrl?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type InstancelinkSearchFieldEnum = "id" | "lastError" | "remoteUrl";
		
export type InstancelinkSearchInputArgument = {
  fields?: InstancelinkSearchFieldEnum[] | undefined,
  term: String    
};
		
export type InstancelinkWhereInputArgument = {
  AND?: InstancelinkWhereInputArgument[] | undefined,
  NOT?: InstancelinkWhereInputArgument | null | undefined,
  OR?: InstancelinkWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  lastError?: StringWhereInputArgument | null | undefined,
  lastEventAt?: DateTimeWhereInputArgument | null | undefined,
  lastReconcileAt?: DateTimeWhereInputArgument | null | undefined,
  remoteUrl?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Int = number;
		
export type IntArrayWhereInputArgument = {
  AND?: IntArrayWhereInputArgument[] | undefined,
  NOT?: IntArrayWhereInputArgument | null | undefined,
  OR?: IntArrayWhereInputArgument[] | undefined,
  arrayContained?: Int[] | undefined,
  arrayContains?: Int[] | undefined,
  arrayOverlaps?: Int[] | undefined,
  eq?: Int[] | undefined,
  in?: Int[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  ne?: Int[] | undefined,
  notIn?: Int[] | undefined    
};
		
export type IntWhereInputArgument = {
  AND?: IntWhereInputArgument[] | undefined,
  NOT?: IntWhereInputArgument | null | undefined,
  OR?: IntWhereInputArgument[] | undefined,
  arrayContained?: Int[] | undefined,
  arrayContains?: Int[] | undefined,
  arrayOverlaps?: Int[] | undefined,
  eq?: Int | null | undefined,
  gt?: Int | null | undefined,
  gte?: Int | null | undefined,
  ilike?: String | null | undefined,
  in?: Int[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  like?: String | null | undefined,
  lt?: Int | null | undefined,
  lte?: Int | null | undefined,
  ne?: Int | null | undefined,
  notIlike?: String | null | undefined,
  notIn?: Int[] | undefined,
  notLike?: String | null | undefined    
};
		
export type InvitationError = {
  email: String,
  error: String    
};
		
export type JSON = any;
		
export type JSONWhereInputArgument = {
  AND?: JSONWhereInputArgument[] | undefined,
  NOT?: JSONWhereInputArgument | null | undefined,
  OR?: JSONWhereInputArgument[] | undefined,
  arrayContained?: JSON[] | undefined,
  arrayContains?: JSON[] | undefined,
  arrayOverlaps?: JSON[] | undefined,
  eq?: JSON | null | undefined,
  in?: JSON[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  ne?: JSON | null | undefined,
  notIn?: JSON[] | undefined    
};
		
export type JWK = {
  alg: String | null,
  e: String | null,
  kty: String | null,
  n: String | null,
  use: String | null    
};
		
export type KioskDevice = {
  conferenceId: ID,
  hasPin: Boolean,
  sessionId: ID,
  state: KioskState,
  userId: ID    
};
		
export type KioskStart = {
  claimExpiresAt: DateTime,
  claimUrl: String,
  sessionId: ID    
};
		
export type KioskState = "ENDED" | "EXPIRED" | "OPEN" | "WAITING";
		
export type KioskendreasonEnum = "DONE" | "EXPIRED" | "IDLE" | "REPLACED" | "STAFF";
		
export type Kiosksession = {
  claimExpiresAt: DateTime,
  claimedAt: DateTime | null,
  createdAt: DateTime,
  endedAt: DateTime | null,
  endedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  endedById: ID | null,
  endedReason: KioskendreasonEnum | null,
  id: ID,
  lastSeenAt: DateTime | null,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  participantId: ID,
  pinAttempts: Int,
  pinHash: String | null,
  search_distance: Float | null,
  signatures: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    search?: DocumentsignatureSearchInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature[],
  startedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  startedById: ID | null,
  updatedAt: DateTime    
};
		
export type KiosksessionOrderInputArgument = {
  claimExpiresAt?: SortingParameter | null | undefined,
  claimedAt?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  endedAt?: SortingParameter | null | undefined,
  endedById?: SortingParameter | null | undefined,
  endedReason?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  lastSeenAt?: SortingParameter | null | undefined,
  participantId?: SortingParameter | null | undefined,
  pinAttempts?: SortingParameter | null | undefined,
  pinHash?: SortingParameter | null | undefined,
  startedById?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type KiosksessionSearchFieldEnum = "endedById" | "id" | "participantId" | "pinHash" | "startedById";
		
export type KiosksessionSearchInputArgument = {
  fields?: KiosksessionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type KiosksessionWhereInputArgument = {
  AND?: KiosksessionWhereInputArgument[] | undefined,
  NOT?: KiosksessionWhereInputArgument | null | undefined,
  OR?: KiosksessionWhereInputArgument[] | undefined,
  claimExpiresAt?: DateTimeWhereInputArgument | null | undefined,
  claimedAt?: DateTimeWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  endedAt?: DateTimeWhereInputArgument | null | undefined,
  endedBy?: UserWhereInputArgument | null | undefined,
  endedById?: IDWhereInputArgument | null | undefined,
  endedReason?: KioskendreasonEnum | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  lastSeenAt?: DateTimeWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  participantId?: IDWhereInputArgument | null | undefined,
  pinAttempts?: IntWhereInputArgument | null | undefined,
  pinHash?: StringWhereInputArgument | null | undefined,
  signatures?: DocumentsignatureWhereInputArgument | null | undefined,
  startedBy?: UserWhereInputArgument | null | undefined,
  startedById?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type LayoutDocument = "certificate";
		
export type Locale = string;
		
export type ManagedAccount = {
  configured: Boolean,
  createdAt: DateTime | null,
  email: String | null,
  factors: () => AccountFactor[],
  hasPassword: Boolean | null,
  identities: String[],
  isSuspended: Boolean | null,
  lastSignInAt: DateTime | null,
  signIns: () => AccountSignIn[],
  ssoIdentities: String[],
  temporaryPasswords: Boolean | null,
  username: String | null    
};
		
export type Mcpauditentry = {
  arguments: JSON,
  clientId: ID | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  durationMs: Int,
  id: ID,
  message: String | null,
  outcome: McpcalloutcomeEnum,
  search_distance: Float | null,
  tool: String,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  userId: ID | null    
};
		
export type McpauditentryOrderInputArgument = {
  arguments?: SortingParameter | null | undefined,
  clientId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  durationMs?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  message?: SortingParameter | null | undefined,
  outcome?: SortingParameter | null | undefined,
  tool?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type McpauditentrySearchFieldEnum = "clientId" | "conferenceId" | "id" | "message" | "tool" | "userId";
		
export type McpauditentrySearchInputArgument = {
  fields?: McpauditentrySearchFieldEnum[] | undefined,
  term: String    
};
		
export type McpauditentryWhereInputArgument = {
  AND?: McpauditentryWhereInputArgument[] | undefined,
  NOT?: McpauditentryWhereInputArgument | null | undefined,
  OR?: McpauditentryWhereInputArgument[] | undefined,
  arguments?: JSONWhereInputArgument | null | undefined,
  clientId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  durationMs?: IntWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  message?: StringWhereInputArgument | null | undefined,
  outcome?: McpcalloutcomeEnum | null | undefined,
  tool?: StringWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type McpcalloutcomeEnum = "ERROR" | "OK" | "REFUSED";
		
export type MessagingTerms = {
  confirmations: () => MessagingTermsConfirmation[],
  contentHash: String,
  id: ID,
  intro: String,
  locale: String,
  revision: Int,
  sections: () => MessagingTermsSection[],
  version: Int    
};
		
export type MessagingTermsConfirmation = {
  id: ID,
  key: String,
  text: String    
};
		
export type MessagingTermsSection = {
  callout: String | null,
  icon: String,
  id: ID,
  key: String,
  paragraphs: String[],
  summary: String,
  title: String    
};
		
export type Mutation = {
  acceptMessagingTerms: (p: {
    confirmationIds: String[],
    contentHash: String,
    revision: Int,
    version: Int
  }) => Boolean,
  addConferenceDocumentsFromTemplates: (p: {
    conferenceId: ID,
    templateIds: ID[]
  }) => Conferencedocument[],
  addGuideEntry: (p: {
    audience?: GuideAudienceInput | null | undefined,
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    label?: String | null | undefined,
    pageId: ID,
    position?: Int | null | undefined,
    sectionId: ID
  }) => GuideOutlineDraftChange,
  addGuideSection: (p: {
    audience?: GuideAudienceInput | null | undefined,
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    position?: Int | null | undefined,
    title: String
  }) => GuideOutlineDraftChange,
  analyzeSchoolSuggestions: (p: {
    conferenceId: ID
  }) => Boolean,
  applyAssignment: (p: {
    conferenceId: ID
  }) => Boolean,
  assignAssignmentUnit: (p: {
    roleId?: ID | null | undefined,
    unitId: ID
  }) => Boolean,
  assignCommitteesToDelegationMembers: (p: {
    assignments: CommitteeAssignmentInput[],
    conferenceId: ID
  }) => Delegationmember[],
  assignDelegation: (p: {
    delegationId: ID,
    roleId?: ID | null | undefined
  }) => Boolean,
  assignSingleParticipantRole: (p: {
    roleId?: ID | null | undefined,
    singleParticipantId: ID
  }) => Boolean,
  autoAssignDelegations: (p: {
    conferenceId: ID,
    size: Int
  }) => Int,
  autoAssignSingleParticipants: (p: {
    conferenceId: ID
  }) => Int,
  calendarFeedUrl: (p: {
    conferenceId: ID
  }) => String,
  completePaymentGuide: () => User,
  completePostalGuide: () => User,
  connectToConferenceSupervisor: (p: {
    conferenceId: ID,
    connectionCode: String,
    userId?: ID | null | undefined
  }) => Conferencesupervisor,
  convertSingleParticipant: (p: {
    singleParticipantId: ID
  }) => Boolean,
  copyTableView: (p: {
    conferenceId: ID,
    global?: Boolean | null | undefined,
    id: ID,
    isDefault?: Boolean | null | undefined,
    name: String,
    shared: Boolean
  }) => Tableview,
  createAgendaItem: (p: {
    committeeId: ID,
    discussionPoints?: String[] | null | undefined,
    teaserText?: String | null | undefined,
    title: String
  }) => Committeeagendaitem,
  createAnnouncement: (p: {
    attachmentFileIds?: ID[] | null | undefined,
    audiences: AnnouncementAudienceInput[],
    body: String,
    conferenceId: ID,
    importance?: AnnouncementimportanceEnum | null | undefined,
    mailIncludesText?: Boolean | null | undefined,
    notifyByMail?: Boolean | null | undefined,
    pinned?: Boolean | null | undefined,
    signature?: String | null | undefined,
    title: String,
    visibleUntil?: DateTime | null | undefined
  }) => Announcement,
  createAppliedDelegationMember: (p: {
    assignedCommitteeId?: ID | null | undefined,
    assignedRoleId: ID,
    conferenceId: ID,
    userId: ID
  }) => Delegationmember,
  createAppliedSingleParticipant: (p: {
    conferenceId: ID,
    roleId: ID,
    userId: ID
  }) => Singleparticipant,
  createAttendanceEntry: (p: {
    accessCardId?: String | null | undefined,
    conferenceId: ID,
    sessionId: ID,
    userId: ID
  }) => Attendanceentry,
  createCalendarDay: (p: {
    conferenceId: ID,
    date: Date,
    name: String
  }) => Calendarday,
  createCalendarEntry: (p: {
    calendarDayId: ID,
    calendarTrackIds: ID[],
    color?: CalendarentrycolorEnum | null | undefined,
    description?: String | null | undefined,
    endTime: DateTime,
    icon?: String | null | undefined,
    name: String,
    placeId?: ID | null | undefined,
    room?: String | null | undefined,
    startTime: DateTime,
    surveyOptionIds?: ID[] | null | undefined
  }) => Calendarentry,
  createCalendarTrack: (p: {
    calendarDayIds?: ID[] | null | undefined,
    committeeIds?: ID[] | null | undefined,
    conferenceId: ID,
    conferenceRoleIds?: ID[] | null | undefined,
    description?: String | null | undefined,
    name: String,
    sortOrder: Int
  }) => Calendartrack,
  createCommittee: (p: {
    abbreviation: String,
    conferenceId: ID,
    name: String,
    numOfSeatsPerDelegation: Int
  }) => Committee,
  createConferenceDocument: (p: {
    conferenceId: ID,
    kind: DocumentkindEnum,
    title: String
  }) => Conferencedocument,
  createConferenceSeries: (p: {
    abbreviation: String,
    name: String
  }) => Conferenceseries,
  createConferenceSupervisor: (p: {
    conferenceId: ID,
    plansOwnAttendenceAtConference?: Boolean | null | undefined,
    schoolId?: ID | null | undefined,
    schoolName?: String | null | undefined,
    userId?: ID | null | undefined
  }) => Conferencesupervisor,
  createCustomRole: (p: {
    conferenceId: ID,
    description?: String | null | undefined,
    icon?: String | null | undefined,
    name: String,
    seatAmount: Int
  }) => Conferencerole,
  createDelegation: (p: {
    conferenceId: ID,
    experience?: String | null | undefined,
    motivation?: String | null | undefined,
    schoolId?: ID | null | undefined,
    schoolName?: String | null | undefined
  }) => Delegation,
  createDelegationMember: (p: {
    conferenceId: ID,
    entryCode: String,
    schoolId?: ID | null | undefined,
    schoolName?: String | null | undefined
  }) => Delegationmember,
  createDocumentTemplate: (p: {
    kind: DocumentkindEnum,
    title: String
  }) => Documenttemplate,
  createGuidePage: (p: {
    conferenceId: ID,
    content?: JSON | null | undefined,
    markdown?: String | null | undefined,
    scope: GuideScopeKind,
    title: String
  }) => Guidepage,
  createNonStateActor: (p: {
    abbreviation: String,
    conferenceId: ID,
    description: String,
    icon?: String | null | undefined,
    name: String,
    seatAmount: Int
  }) => Conferencerole,
  createNotificationWebhook: (p: {
    kind: NotificationwebhookkindEnum,
    name: String,
    token: String,
    url: String
  }) => ID,
  createPaper: (p: {
    agendaItemId?: ID | null | undefined,
    content: JSON,
    delegationId: ID,
    status: PaperstatusEnum,
    type: PapertypeEnum
  }) => Paper,
  createPaperReview: (p: {
    anonymousAs?: PaperreviewanonymousasEnum | null | undefined,
    anonymousName?: String | null | undefined,
    comments: JSON,
    newStatus: PaperstatusEnum,
    paperId: ID
  }) => CreatePaperReviewResult,
  createPaymentTransaction: (p: {
    conferenceId: ID,
    paymentFor: ID[],
    userId: ID
  }) => Paymenttransaction,
  createPlace: (p: {
    address?: String | null | undefined,
    conferenceId: ID,
    directions?: String | null | undefined,
    info?: String | null | undefined,
    latitude?: Float | null | undefined,
    longitude?: Float | null | undefined,
    name: String,
    sitePlanFileId?: ID | null | undefined,
    websiteUrl?: String | null | undefined
  }) => Place,
  createResolution: (p: {
    committeeId?: ID | null | undefined,
    conferenceId: ID,
    fileId: ID,
    title?: String | null | undefined
  }) => Resolution,
  createReviewerSnippet: (p: {
    content: JSON,
    name: String
  }) => Reviewersnippet,
  createRoleApplication: (p: {
    delegationId: ID,
    roleId: ID
  }) => Roleapplication,
  createScannerAccess: (p: {
    name: String
  }) => NewScannerAccess,
  createSingleParticipant: (p: {
    conferenceId: ID,
    experience?: String | null | undefined,
    motivation?: String | null | undefined,
    roleId: ID,
    schoolId?: ID | null | undefined,
    schoolName?: String | null | undefined
  }) => Singleparticipant,
  createSlackWorkspace: (p: {
    botToken: String,
    name: String
  }) => ID,
  createSurveyOption: (p: {
    description: String,
    questionId: ID,
    title: String,
    upperLimit: Int
  }) => Surveyoption,
  createSurveyQuestion: (p: {
    conferenceId: ID,
    deadline: DateTime,
    description: String,
    draft?: Boolean | null | undefined,
    hidden?: Boolean | null | undefined,
    showSelectionOnDashboard?: Boolean | null | undefined,
    title: String
  }) => Surveyquestion,
  createTableView: (p: {
    conferenceId: ID,
    global?: Boolean | null | undefined,
    isDefault?: Boolean | null | undefined,
    name: String,
    shared: Boolean,
    state: JSON,
    tableKey: String
  }) => Tableview,
  createTeamMemberInvitations: (p: {
    conferenceId: ID,
    invitations: CreateInvitationInput[]
  }) => CreateInvitationsResult,
  createWaitingListEntry: (p: {
    conferenceId: ID,
    experience: String,
    motivation: String,
    requests?: String | null | undefined,
    schoolId?: ID | null | undefined,
    schoolName?: String | null | undefined
  }) => Waitinglistentry,
  decidePossibleDuplicate: (p: {
    id: ID,
    status: PossibleduplicatestatusEnum
  }) => Possibleduplicate,
  deleteAgendaItem: (p: {
    id: ID
  }) => Boolean,
  deleteAnnouncement: (p: {
    id: ID
  }) => Boolean,
  deleteAttendanceEntry: (p: {
    id: ID
  }) => Boolean,
  deleteCalendarDay: (p: {
    id: ID
  }) => Boolean,
  deleteCalendarEntry: (p: {
    id: ID
  }) => Boolean,
  deleteCalendarTrack: (p: {
    id: ID
  }) => Boolean,
  deleteCommittee: (p: {
    id: ID
  }) => Boolean,
  deleteConferenceDocument: (p: {
    id: ID
  }) => Boolean,
  deleteConferenceSeries: (p: {
    id: ID
  }) => Boolean,
  deleteCustomRole: (p: {
    id: ID
  }) => Boolean,
  deleteDelegation: (p: {
    id: ID
  }) => Boolean,
  deleteDelegationMember: (p: {
    id: ID
  }) => Boolean,
  deleteDocumentTemplate: (p: {
    id: ID
  }) => Boolean,
  deleteGuidePage: (p: {
    id: ID
  }) => Boolean,
  deleteNonStateActor: (p: {
    id: ID
  }) => Boolean,
  deleteNotificationWebhook: (p: {
    id: ID
  }) => Boolean,
  deletePaper: (p: {
    id: ID
  }) => Boolean,
  deletePaperReviewDraft: (p: {
    overwriteAppEdits?: Boolean | null | undefined,
    paperId: ID
  }) => Boolean,
  deletePlace: (p: {
    id: ID
  }) => Boolean,
  deletePostalScan: (p: {
    id: ID
  }) => Boolean,
  deleteResolution: (p: {
    id: ID
  }) => Boolean,
  deleteReviewerSnippet: (p: {
    id: ID
  }) => Boolean,
  deleteRoleApplication: (p: {
    id: ID
  }) => Boolean,
  deleteScannerAccess: (p: {
    id: ID
  }) => Boolean,
  deleteSchool: (p: {
    id: ID
  }) => Boolean,
  deleteSingleParticipant: (p: {
    id: ID
  }) => Boolean,
  deleteSlackWorkspace: (p: {
    id: ID
  }) => Boolean,
  deleteSurveyAnswer: (p: {
    questionId: ID,
    userId?: ID | null | undefined
  }) => Boolean,
  deleteSurveyOption: (p: {
    id: ID
  }) => Boolean,
  deleteSurveyQuestion: (p: {
    id: ID
  }) => Boolean,
  deleteTableView: (p: {
    id: ID
  }) => Boolean,
  deleteTeamMember: (p: {
    id: ID
  }) => Boolean,
  deleteWaitingListEntry: (p: {
    id: ID
  }) => Boolean,
  discardAssignmentDraft: (p: {
    conferenceId: ID
  }) => Boolean,
  discardPaymentTransaction: (p: {
    id: ID
  }) => Paymenttransaction,
  disconnectFromConferenceSupervisor: (p: {
    supervisorId: ID,
    userId: ID
  }) => Boolean,
  dismissSchoolSuggestion: (p: {
    id: ID
  }) => Boolean,
  distributeUnansweredSurvey: (p: {
    questionId: ID
  }) => Int,
  duplicateAnnouncement: (p: {
    id: ID
  }) => Announcement,
  endAttendanceSession: (p: {
    id: ID
  }) => Boolean,
  endKioskSession: (p: {
    id: ID
  }) => Boolean,
  ensureGuidePageOf: (p?: {
    agendaItemId?: ID | null | undefined,
    committeeId?: ID | null | undefined
  }) => Guidepage,
  finishKioskSession: Boolean,
  followAgendaItem: (p: {
    agendaItemId: ID
  }) => Boolean,
  giveTeamFunction: (p: {
    committeeId?: ID | null | undefined,
    kind: TeamfunctionkindEnum,
    roleId?: ID | null | undefined,
    teamMemberId: ID
  }) => Teamfunction,
  hideChatMessage: (p: {
    id: ID,
    reason: String
  }) => Boolean,
  hideChatMessagesOf: (p: {
    chatId: ID,
    participantId: ID,
    reason: String
  }) => Int,
  importGuideFile: (p: {
    conferenceId: ID,
    url: String
  }) => ImportedGuideFile,
  importPostalScan: (p: {
    code?: String | null | undefined,
    conferenceId: ID,
    contentKey: String,
    fileId?: ID | null | undefined,
    readings?: PaperReadingInput[] | null | undefined,
    source: PostalscansourceEnum,
    userId: ID
  }) => PostalScanOutcome | null,
  invalidateDocumentSignature: (p: {
    signatureId: ID
  }) => Documentsignature,
  issueGuardianSheet: (p: {
    conferenceId: ID,
    guardianNames: PersonName[]
  }) => Guardiansheet,
  issueNametagCode: (p: {
    conferenceId: ID
  }) => SignedCode,
  issueNsaCards: (p: {
    conferenceId: ID,
    conferenceParticipantIds?: ID[] | null | undefined
  }) => NsaCard[],
  kioskHeartbeat: Boolean,
  makeDelegationMemberSupervisor: (p: {
    delegationMemberId: ID
  }) => Conferencesupervisor,
  markAnnouncementsRead: (p: {
    conferenceId: ID,
    ids?: ID[] | null | undefined
  }) => AnnouncementFeedItem[],
  markChatRead: (p: {
    chatId: ID
  }) => Boolean,
  mergeSchools: (p: {
    name?: String | null | undefined,
    sourceIds: ID[],
    targetId: ID
  }) => School,
  moveGuideEntry: (p: {
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    pageId: ID,
    position?: Int | null | undefined,
    sectionId: ID,
    toSectionId?: ID | null | undefined,
    toTemplate?: Boolean | null | undefined
  }) => GuideOutlineDraftChange,
  moveGuideSection: (p: {
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    position: Int,
    sectionId?: ID | null | undefined,
    template?: Boolean | null | undefined,
    topicOverview?: Boolean | null | undefined
  }) => GuideOutlineDraftChange,
  moveGuideTemplateSlot: (p: {
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    from: Int,
    to: Int
  }) => GuideOutlineDraftChange,
  notifyBadgeFound: (p: {
    id: ID
  }) => SendPersonEmailResult,
  openDelegationChat: (p: {
    conferenceId: ID
  }) => Chat,
  openDirectChat: (p: {
    conferenceId: ID,
    participantId: ID
  }) => Chat,
  openGroupChat: (p: {
    committeeId?: ID | null | undefined,
    conferenceId: ID,
    roleId?: ID | null | undefined
  }) => Chat,
  openTeamChat: (p: {
    committeeId?: ID | null | undefined,
    conferenceId: ID,
    inbox: ChatinboxEnum,
    participantId?: ID | null | undefined,
    roleId?: ID | null | undefined,
    trustedPersonId?: ID | null | undefined
  }) => Chat,
  personalDataExportDownloadUrl: (p: {
    id: ID
  }) => String,
  publishAnnouncement: (p: {
    id: ID,
    publishAt?: DateTime | null | undefined
  }) => Announcement,
  publishConferenceDocument: (p: {
    id: ID,
    requiresResign: Boolean
  }) => Conferencedocument,
  publishGuideChanges: (p: {
    conferenceId: ID,
    pageIds?: ID[] | null | undefined
  }) => GuidePublishedChanges,
  publishGuideOutline: (p: {
    conferenceId: ID
  }) => Boolean,
  publishGuidePage: (p: {
    id: ID
  }) => Guidepage,
  receivePaymentFor: (p: {
    id: ID,
    paidFor: ID[],
    recievedAt?: DateTime | null | undefined
  }) => Paymenttransaction,
  recordPaperSignature: (p: {
    answers: JSON,
    documentId: ID,
    participantId: ID,
    signedAt: Date
  }) => Documentsignature,
  recordSearch: (p: {
    conferenceId: ID,
    label: String,
    originId: String,
    resultId: String
  }) => Boolean,
  regenerateTeamMemberInvitation: (p: {
    invitationId: ID,
    sendEmail?: Boolean | null | undefined
  }) => RegeneratedInvitation,
  removeAccountFactor: (p: {
    conferenceId: ID,
    factorId: ID,
    reason: String,
    userId: ID
  }) => AccountActionResult,
  removeGuideEntry: (p: {
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    pageId: ID,
    sectionId: ID
  }) => GuideOutlineDraftChange,
  removeGuideSection: (p: {
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID
  }) => GuideOutlineDraftChange,
  removeTeamFunction: (p: {
    id: ID
  }) => Boolean,
  renameAttendanceSession: (p: {
    id: ID,
    occasion: String
  }) => Boolean,
  renewScannerAccess: (p: {
    id: ID
  }) => Boolean,
  renotifyAnnouncement: (p: {
    id: ID
  }) => Boolean,
  reopenAttendanceSession: (p: {
    id: ID
  }) => Boolean,
  reorderConferenceDocuments: (p: {
    conferenceId: ID,
    ids: ID[]
  }) => Boolean,
  reorderDocumentTemplates: (p: {
    ids: ID[]
  }) => Boolean,
  reportChat: (p: {
    chatId: ID,
    reason: String
  }) => Boolean,
  reportPaymentTransfer: (p: {
    id: ID,
    reported: Boolean
  }) => Paymenttransaction,
  reportPostalSent: (p: {
    conferenceId: ID,
    participantIds?: ID[] | null | undefined,
    sent: Boolean
  }) => Int,
  reprintNsaCard: (p: {
    conferenceParticipantId: ID
  }) => NsaCard,
  requestFileUpload: (p: {
    conferenceId: ID,
    field: String,
    fileName: String,
    kind: String,
    mimeType: String,
    size: Int
  }) => Storedfile,
  requestLinkSync: Boolean,
  requestPersonalDataExport: (p: {
    locale: String,
    userId: ID
  }) => ID,
  requestRemoteLinkSync: Boolean,
  resetAccountPassword: (p: {
    byLink?: Boolean | null | undefined,
    conferenceId: ID,
    reason: String,
    userId: ID
  }) => AccountActionResult,
  resetAssignmentSize: (p: {
    conferenceId: ID,
    seats: Int
  }) => Boolean,
  resetCalendarFeedUrl: (p: {
    conferenceId: ID
  }) => String,
  resetConferenceDocumentToTemplate: (p: {
    id: ID
  }) => Conferencedocument,
  resetMyDocuments: (p: {
    conferenceId: ID
  }) => Conferenceparticipant,
  resolveChatReports: (p: {
    chatId: ID,
    note?: String | null | undefined
  }) => Int,
  restoreGuideOutlineVersion: (p: {
    conferenceId: ID,
    versionId: ID
  }) => Boolean,
  restoreGuidePageVersion: (p: {
    id: ID,
    versionId: ID
  }) => Guidepage,
  revertSingleParticipantConversion: (p: {
    singleParticipantId: ID
  }) => Boolean,
  revokeTeamMemberInvitation: (p: {
    invitationId: ID
  }) => Boolean,
  rotateSupervisorConnectionCode: (p: {
    id: ID
  }) => Conferencesupervisor,
  saveDocumentProgress: (p: {
    answers: JSON,
    documentId: ID,
    versionId: ID
  }) => Documentprogress,
  savePaperReviewDraft: (p: {
    comments: JSON,
    expectedUpdatedAt?: DateTime | null | undefined,
    paperId: ID,
    paperVersion?: Int | null | undefined,
    statusAfter: PaperstatusEnum
  }) => PaperReviewDraftSave,
  scanPossibleDuplicates: (p: {
    conferenceId: ID
  }) => Int,
  seedNewConference: (p: {
    data: JSON
  }) => Conference,
  sendAgendaItemNotificationTest: (p: {
    agendaItemId: ID,
    channel: NotificationchannelEnum
  }) => NotificationTestResult,
  sendAnnouncementTestMail: (p: {
    id: ID
  }) => Boolean,
  sendChatMessage: (p: {
    body: String,
    chatId: ID,
    paperId?: ID | null | undefined
  }) => Chatmessage,
  sendDigestPreview: DigestPreviewResult,
  sendNotificationTest: (p: {
    channel: NotificationchannelEnum,
    conferenceId: ID,
    teamFunctionId?: ID | null | undefined,
    topic: NotificationtopicEnum
  }) => NotificationTestResult,
  sendOpenEmails: (p: {
    conferenceId: ID,
    kinds: EmailkindEnum[]
  }) => Int,
  sendPersonEmail: (p: {
    conferenceId: ID,
    kind: EmailkindEnum,
    subjectKey: String,
    userId: ID
  }) => SendPersonEmailResult,
  sendSlackTestMessage: (p: {
    conferenceId: ID
  }) => SlackConnection,
  sendTeamKickoff: (p: {
    conferenceId: ID,
    teamMemberIds: ID[]
  }) => TeamKickoffCounts,
  setAccountSuspended: (p: {
    conferenceId: ID,
    reason: String,
    suspended: Boolean,
    userId: ID
  }) => AccountActionResult,
  setAgendaItemDiscussionPoints: (p: {
    agendaItemId: ID,
    discussionPoints: String[]
  }) => Committeeagendaitem,
  setAgendaItemReviewHelpStatus: (p: {
    agendaItemId: ID,
    status: ReviewhelpstatusEnum
  }) => Committeeagendaitem,
  setAllNotificationPreferences: (p: {
    conferenceId?: ID | null | undefined,
    enabled: Boolean
  }) => Boolean,
  setAssignmentReleased: (p: {
    conferenceId: ID,
    released: Boolean
  }) => Boolean,
  setAttendanceSessionOnCertificate: (p: {
    id: ID,
    show: Boolean
  }) => Boolean,
  setCalendarTrackOnDay: (p: {
    calendarDayId: ID,
    id: ID,
    runs: Boolean
  }) => Boolean,
  setChatArchived: (p: {
    archived: Boolean,
    chatId: ID
  }) => Boolean,
  setChatBlocked: (p: {
    blocked: Boolean,
    chatId: ID
  }) => Boolean,
  setChatMuted: (p: {
    chatId: ID,
    muted: Boolean
  }) => Boolean,
  setCommitteeNationSeat: (p: {
    committeeId: ID,
    enabled: Boolean,
    nationAlpha3Code: String
  }) => Committee,
  setCommitteeRegionalBaseline: (p: {
    baseline: RegionalbaselineEnum,
    committeeId: ID,
    targets?: Int[] | null | undefined
  }) => Committee,
  setConferenceEmailEnabled: (p: {
    conferenceId: ID,
    enabled: Boolean,
    kind: EmailkindEnum,
    notifyExisting?: Boolean | null | undefined
  }) => Boolean,
  setConferenceEmailFooter: (p: {
    conferenceId: ID,
    locale: String,
    text: String
  }) => Boolean,
  setConferenceEmailsPerSecond: (p: {
    conferenceId: ID,
    emailsPerSecond?: Int | null | undefined
  }) => Boolean,
  setConferenceMcpEnabled: (p: {
    conferenceId: ID,
    enabled: Boolean
  }) => Boolean,
  setConferenceSlackWorkspace: (p: {
    conferenceId: ID,
    slackWorkspaceId?: ID | null | undefined
  }) => Boolean,
  setDocumentLayout: (p: {
    conferenceId: ID,
    document: LayoutDocument,
    layout?: JSON | null | undefined
  }) => Conference,
  setDocumentReview: (p: {
    documentId: ID,
    participantId: ID,
    review?: DocumentreviewEnum | null | undefined
  }) => Boolean,
  setGroupMessageNotificationEmails: (p: {
    enabled: Boolean
  }) => Boolean,
  setGuardianReading: (p: {
    documentId: ID,
    guardianIndex: Int,
    placeDate: GuardianreadingvalueEnum,
    sheetId: ID,
    signed: GuardianreadingvalueEnum
  }) => Guardiansheetreading,
  setGuidePageScope: (p: {
    conferenceId: ID,
    id: ID,
    scope: GuideScopeKind
  }) => Guidepage,
  setGuideTemplate: (p: {
    conferenceId: ID,
    enabled: Boolean,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    slots?: GuideTemplateSlotInput[] | null | undefined
  }) => GuideOutlineDraftChange,
  setGuideTopicOverview: (p: {
    conferenceId: ID,
    enabled: Boolean,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    nonStateActors?: Boolean | null | undefined,
    roleIds?: ID[] | null | undefined,
    supervisors?: Boolean | null | undefined,
    title?: String | null | undefined
  }) => GuideOutlineDraftChange,
  setMessageNotificationEmails: (p: {
    enabled: Boolean
  }) => Boolean,
  setMessagingSuspended: (p: {
    participantId: ID,
    suspended: Boolean
  }) => Boolean,
  setMyTableViewDefault: (p: {
    conferenceId: ID,
    tableKey: String,
    viewId?: ID | null | undefined
  }) => Boolean,
  setNotificationPreference: (p: {
    channel: NotificationchannelEnum,
    conferenceId: ID,
    enabled: Boolean,
    teamFunctionId?: ID | null | undefined,
    topic: NotificationtopicEnum
  }) => Boolean,
  setParticipantSchool: (p: {
    conferenceId: ID,
    id?: ID | null | undefined,
    schoolId?: ID | null | undefined,
    schoolName?: String | null | undefined
  }) => Conferenceparticipant,
  setTableViewDefault: (p: {
    id: ID,
    isDefault: Boolean
  }) => Tableview,
  signDocument: (p: {
    answers: JSON,
    documentId: ID,
    signerName: String,
    strokes?: JSON | null | undefined,
    versionId: ID
  }) => Documentsignature,
  signOutAccountEverywhere: (p: {
    conferenceId: ID,
    reason: String,
    userId: ID
  }) => AccountActionResult,
  skipOpenEmails: (p: {
    conferenceId: ID,
    kinds: EmailkindEnum[]
  }) => Int,
  splitDelegation: (p: {
    delegationId: ID,
    parts: AssignmentSplitPartInput[]
  }) => Boolean,
  startAttendanceSession: (p: {
    conferenceId: ID,
    id: ID,
    mode: AttendancesessionmodeEnum,
    occasion: String,
    surveyOptionIds?: ID[] | null | undefined
  }) => Attendancesession,
  startImpersonation: (p: {
    targetUserId: ID
  }) => Boolean,
  startKioskSession: (p: {
    conferenceId: ID,
    pin?: String | null | undefined,
    userId: ID
  }) => KioskStart,
  stopImpersonation: Boolean,
  swapRoleApplicationRanks: (p: {
    firstRoleApplicationId: ID,
    secondRoleApplicationId: ID
  }) => Roleapplication[],
  switchDelegationMemberSeats: (p: {
    conferenceId: ID,
    headDelegateMemberIds?: ID[] | null | undefined,
    memberId: ID,
    otherMemberId?: ID | null | undefined,
    targetCommitteeId?: ID | null | undefined,
    targetRoleId?: ID | null | undefined
  }) => Delegationmember[],
  testNotificationWebhook: (p: {
    id: ID
  }) => WebhookTestResult,
  undoDelegationSplit: (p: {
    delegationId: ID
  }) => Boolean,
  unfollowAgendaItem: (p: {
    agendaItemId: ID
  }) => Boolean,
  unlinkAccountIdentity: (p: {
    conferenceId: ID,
    reason: String,
    target: String,
    userId: ID
  }) => AccountActionResult,
  unregisterParticipant: (p: {
    conferenceId: ID,
    userId: ID
  }) => User,
  updateAgendaItem: (p: {
    discussionPoints?: String[] | null | undefined,
    id: ID,
    teaserText?: String | null | undefined,
    title?: String | null | undefined
  }) => Committeeagendaitem,
  updateAgendaItemSubscription: (p: {
    agendaItemId: ID,
    digest?: Boolean | null | undefined,
    email?: Boolean | null | undefined,
    slack?: Boolean | null | undefined,
    webhookId?: ID | null | undefined
  }) => Boolean,
  updateAllConferenceParticipants: (p: {
    conferenceId: ID,
    didAttend?: Boolean | null | undefined
  }) => UpdateAllConferenceParticipantsResponse,
  updateAnnouncement: (p: {
    attachmentFileIds?: ID[] | null | undefined,
    audiences?: AnnouncementAudienceInput[] | null | undefined,
    body?: String | null | undefined,
    id: ID,
    importance?: AnnouncementimportanceEnum | null | undefined,
    mailIncludesText?: Boolean | null | undefined,
    notifyByMail?: Boolean | null | undefined,
    pinned?: Boolean | null | undefined,
    signature?: String | null | undefined,
    title?: String | null | undefined,
    visibleUntil?: DateTime | null | undefined
  }) => Announcement,
  updateCalendarDay: (p: {
    date?: Date | null | undefined,
    id: ID,
    name?: String | null | undefined
  }) => Calendarday,
  updateCalendarEntry: (p: {
    calendarDayId?: ID | null | undefined,
    calendarTrackIds?: ID[] | null | undefined,
    color?: CalendarentrycolorEnum | null | undefined,
    description?: String | null | undefined,
    endTime?: DateTime | null | undefined,
    icon?: String | null | undefined,
    id: ID,
    name?: String | null | undefined,
    placeId?: ID | null | undefined,
    room?: String | null | undefined,
    startTime?: DateTime | null | undefined,
    surveyOptionIds?: ID[] | null | undefined
  }) => Calendarentry,
  updateCalendarTrack: (p: {
    committeeIds?: ID[] | null | undefined,
    conferenceRoleIds?: ID[] | null | undefined,
    description?: String | null | undefined,
    id: ID,
    name?: String | null | undefined,
    sortOrder?: Int | null | undefined
  }) => Calendartrack,
  updateCommittee: (p: {
    abbreviation?: String | null | undefined,
    id: ID,
    name?: String | null | undefined,
    numOfSeatsPerDelegation?: Int | null | undefined,
    resolutionHeadline?: String | null | undefined
  }) => Committee,
  updateConference: (p: {
    ageOfMajority?: Int | null | undefined,
    applicationDeadline?: DateTime | null | undefined,
    bankAccountHolder?: String | null | undefined,
    bankName?: String | null | undefined,
    bic?: String | null | undefined,
    certificateFileId?: ID | null | undefined,
    currency?: String | null | undefined,
    emblemFileId?: ID | null | undefined,
    endConference?: DateTime | null | undefined,
    feeAmount?: Float | null | undefined,
    groupChatsEnabled?: Boolean | null | undefined,
    guidePublished?: Boolean | null | undefined,
    iban?: String | null | undefined,
    id: ID,
    imageFileId?: ID | null | undefined,
    isOpenPaperSubmission?: Boolean | null | undefined,
    language?: String | null | undefined,
    linkToPaperInbox?: String | null | undefined,
    linkToPreparationGuide?: String | null | undefined,
    linkToServicesPage?: String | null | undefined,
    linkToTeamWiki?: String | null | undefined,
    location?: String | null | undefined,
    logoFileId?: ID | null | undefined,
    longTitle?: String | null | undefined,
    maxCollectiveGroupSize?: Int | null | undefined,
    maxForeignGuaranteedSeatsPercent?: Int | null | undefined,
    maxGuaranteedSeatsPerForeignSchool?: Int | null | undefined,
    messagingEnabled?: Boolean | null | undefined,
    nametagBinCount?: Int | null | undefined,
    nationPositionPapers?: Boolean | null | undefined,
    nationWorkingPapers?: Boolean | null | undefined,
    nsaIntroductionPapers?: Boolean | null | undefined,
    nsaPositionPapers?: Boolean | null | undefined,
    nsaWorkingPapers?: Boolean | null | undefined,
    participantMaxAge?: Int | null | undefined,
    participantMinAge?: Int | null | undefined,
    paymentDeadline?: DateTime | null | undefined,
    postalApartment?: String | null | undefined,
    postalCity?: String | null | undefined,
    postalCountry?: String | null | undefined,
    postalDeadline?: DateTime | null | undefined,
    postalLostAfterDays?: Int | null | undefined,
    postalName?: String | null | undefined,
    postalStreet?: String | null | undefined,
    postalZip?: String | null | undefined,
    qrCorporateDesign?: Boolean | null | undefined,
    registrationDeadlineGracePeriodMinutes?: Int | null | undefined,
    seriesId?: ID | null | undefined,
    showCalendar?: Boolean | null | undefined,
    startConference?: DateTime | null | undefined,
    state?: ConferencestateEnum | null | undefined,
    supervisorMinAge?: Int | null | undefined,
    timezone?: String | null | undefined,
    title?: String | null | undefined,
    unlockDocuments?: Boolean | null | undefined,
    unlockPayments?: Boolean | null | undefined,
    website?: String | null | undefined
  }) => Conference,
  updateConferenceDocument: (p: {
    draftContent?: JSON | null | undefined,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    guardiansSign?: Boolean | null | undefined,
    id: ID,
    title?: String | null | undefined
  }) => Conferencedocument,
  updateConferenceSeries: (p: {
    abbreviation?: String | null | undefined,
    id: ID,
    name?: String | null | undefined
  }) => Conferenceseries,
  updateConferenceSupervisor: (p: {
    id: ID,
    plansOwnAttendenceAtConference: Boolean
  }) => Conferencesupervisor,
  updateCustomRole: (p: {
    description?: String | null | undefined,
    icon?: String | null | undefined,
    id: ID,
    name?: String | null | undefined,
    seatAmount?: Int | null | undefined
  }) => Conferencerole,
  updateDelegation: (p: {
    applied?: Boolean | null | undefined,
    experience?: String | null | undefined,
    id: ID,
    motivation?: String | null | undefined,
    newHeadDelegateUserId?: ID | null | undefined,
    resetEntryCode?: Boolean | null | undefined
  }) => Delegation,
  updateDelegationMemberCommittee: (p: {
    assignedCommitteeId: ID,
    id: ID
  }) => Delegationmember,
  updateDocumentTemplate: (p: {
    content?: JSON | null | undefined,
    guardiansSign?: Boolean | null | undefined,
    id: ID,
    title?: String | null | undefined
  }) => Documenttemplate,
  updateGuideEntry: (p: {
    audience?: GuideAudienceInput | null | undefined,
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    label?: String | null | undefined,
    pageId: ID,
    sectionId: ID
  }) => GuideOutlineDraftChange,
  updateGuideOutlineDraft: (p: {
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    outline: JSON
  }) => GuideOutlineDraftChange,
  updateGuidePageDraft: (p: {
    content?: JSON | null | undefined,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    id: ID,
    markdown?: String | null | undefined,
    replaceRichBlocks?: Boolean | null | undefined,
    title?: String | null | undefined
  }) => Guidepage,
  updateGuideSection: (p: {
    audience?: GuideAudienceInput | null | undefined,
    conferenceId: ID,
    expectedDraftUpdatedAt?: DateTime | null | undefined,
    sectionId: ID,
    title?: String | null | undefined
  }) => GuideOutlineDraftChange,
  updateNonStateActor: (p: {
    abbreviation?: String | null | undefined,
    description?: String | null | undefined,
    icon?: String | null | undefined,
    id: ID,
    name?: String | null | undefined,
    seatAmount?: Int | null | undefined
  }) => Conferencerole,
  updateNotificationSchedule: (p?: {
    cooldownMinutes?: Int | null | undefined,
    delayMinutes?: Int | null | undefined,
    digestEmail?: Boolean | null | undefined,
    digestHour?: Int | null | undefined,
    digestIntervalDays?: Int | null | undefined,
    digestSlack?: Boolean | null | undefined
  }) => Boolean,
  updateNotificationWebhook: (p: {
    enabled?: Boolean | null | undefined,
    id: ID,
    name?: String | null | undefined,
    token?: String | null | undefined,
    url?: String | null | undefined
  }) => Boolean,
  updatePaper: (p: {
    content: JSON,
    paperId: ID,
    status?: PaperstatusEnum | null | undefined
  }) => Paper,
  updatePaymentProgress: (p: {
    conferenceId: ID,
    infoRead?: Boolean | null | undefined
  }) => Conferenceparticipant,
  updatePaymentTransaction: (p: {
    assignedStatus: AdministrativestatusEnum,
    id: ID,
    recievedAt?: DateTime | null | undefined
  }) => Paymenttransaction,
  updatePlace: (p: {
    address?: String | null | undefined,
    directions?: String | null | undefined,
    id: ID,
    info?: String | null | undefined,
    latitude?: Float | null | undefined,
    longitude?: Float | null | undefined,
    name?: String | null | undefined,
    sitePlanFileId?: ID | null | undefined,
    websiteUrl?: String | null | undefined
  }) => Place,
  updatePostalProgress: (p: {
    conferenceId: ID,
    confirmedDetails?: String | null | undefined,
    confirmedOfAge?: Boolean | null | undefined,
    infoRead?: Boolean | null | undefined
  }) => Conferenceparticipant,
  updateResolution: (p: {
    committeeId?: ID | null | undefined,
    id: ID,
    title?: String | null | undefined
  }) => Resolution,
  updateReviewerSnippet: (p: {
    content?: JSON | null | undefined,
    id: ID,
    name?: String | null | undefined
  }) => Reviewersnippet,
  updateSchool: (p: {
    apartment?: String | null | undefined,
    city?: String | null | undefined,
    contactEmail?: EmailAddress | null | undefined,
    contactName?: PersonName | null | undefined,
    contactPhone?: PhoneNumber | null | undefined,
    country?: String | null | undefined,
    id: ID,
    isForeignSchool?: Boolean | null | undefined,
    name?: String | null | undefined,
    notes?: String | null | undefined,
    region?: String | null | undefined,
    street?: String | null | undefined,
    website?: String | null | undefined,
    zip?: String | null | undefined
  }) => School,
  updateSingleParticipant: (p: {
    applied?: Boolean | null | undefined,
    applyForRolesIdList?: ID[] | null | undefined,
    experience?: String | null | undefined,
    id: ID,
    motivation?: String | null | undefined,
    unApplyForRolesIdList?: ID[] | null | undefined
  }) => Singleparticipant,
  updateSlackWorkspace: (p: {
    botToken?: String | null | undefined,
    id: ID,
    name?: String | null | undefined
  }) => Boolean,
  updateSurveyOption: (p: {
    description?: String | null | undefined,
    id: ID,
    title?: String | null | undefined,
    upperLimit?: Int | null | undefined
  }) => Surveyoption,
  updateSurveyQuestion: (p: {
    deadline?: DateTime | null | undefined,
    description?: String | null | undefined,
    draft?: Boolean | null | undefined,
    hidden?: Boolean | null | undefined,
    id: ID,
    showSelectionOnDashboard?: Boolean | null | undefined,
    title?: String | null | undefined
  }) => Surveyquestion,
  updateTableView: (p: {
    id: ID,
    name?: String | null | undefined,
    state?: JSON | null | undefined
  }) => Tableview,
  updateTeamMemberRole: (p: {
    id: ID,
    role: TeamroleEnum
  }) => Teammember,
  updateUser: (p: {
    address?: AddressInput | null | undefined,
    apartment?: String | null | undefined,
    birthday?: Date | null | undefined,
    emergencyContacts?: String | null | undefined,
    familyName?: PersonName | null | undefined,
    foodPreference?: FoodpreferenceEnum | null | undefined,
    gender?: GenderEnum | null | undefined,
    givenName?: PersonName | null | undefined,
    id: ID,
    phone?: PhoneNumber | null | undefined,
    pronouns?: String | null | undefined,
    wantsJoinTeamInformation?: Boolean | null | undefined,
    wantsToReceiveGeneralInformation?: Boolean | null | undefined
  }) => User,
  updateUsersGlobalNotes: (p: {
    globalNotes: String,
    id: ID
  }) => User,
  updateUsersIdentityInfo: (p: {
    birthday?: Date | null | undefined,
    familyName?: PersonName | null | undefined,
    givenName?: PersonName | null | undefined,
    id: ID
  }) => User,
  updateUsersNewsletterPreferences: (p: {
    email: EmailAddress,
    wantsJoinTeamInformation?: Boolean | null | undefined,
    wantsToReceiveGeneralInformation?: Boolean | null | undefined
  }) => Boolean,
  updateWaitingListEntry: (p: {
    experience?: String | null | undefined,
    hidden?: Boolean | null | undefined,
    id: ID,
    motivation?: String | null | undefined,
    requests?: String | null | undefined,
    schoolId?: ID | null | undefined,
    schoolName?: String | null | undefined
  }) => Waitinglistentry,
  upsertAssignmentReview: (p?: {
    delegationId?: ID | null | undefined,
    disqualified?: Boolean | null | undefined,
    evaluation?: Float | null | undefined,
    flagged?: Boolean | null | undefined,
    note?: String | null | undefined,
    prioritizedRoleId?: ID | null | undefined,
    required?: Boolean | null | undefined,
    singleParticipantId?: ID | null | undefined
  }) => Assignmentreview,
  upsertAssignmentWeights: (p: {
    conferenceId: ID,
    experienceEffect?: AssignmentexperienceeffectEnum | null | undefined,
    experienceModifier?: Float | null | undefined,
    markBonus?: Float | null | undefined,
    markEffect?: AssignmentmarkeffectEnum | null | undefined,
    nullRating?: Float | null | undefined,
    ratingFactor?: Float | null | undefined
  }) => Assignmentweights,
  upsertConferenceEmailText: (p: {
    body?: String | null | undefined,
    conferenceId: ID,
    heading?: String | null | undefined,
    kind: EmailkindEnum,
    locale: String,
    subject?: String | null | undefined
  }) => Boolean,
  upsertConferenceParticipant: (p: {
    accessCardId?: String | null | undefined,
    assignNextDocumentNumber?: Boolean | null | undefined,
    assignedDocumentNumber?: Int | null | undefined,
    conferenceId: ID,
    didAttend?: Boolean | null | undefined,
    id?: ID | null | undefined,
    paymentStatus?: AdministrativestatusEnum | null | undefined,
    userEmail?: EmailAddress | null | undefined,
    userId?: ID | null | undefined
  }) => Conferenceparticipant,
  upsertPaperReviewDraft: (p: {
    content: String,
    overwriteAppEdits?: Boolean | null | undefined,
    paperId: ID,
    statusAfter: PaperstatusEnum
  }) => SavedPaperReviewDraft,
  upsertSurveyAnswer: (p: {
    optionId: ID,
    userId?: ID | null | undefined
  }) => Surveyanswer,
  withdrawAnnouncement: (p: {
    archive?: Boolean | null | undefined,
    id: ID
  }) => Announcement    
};
		
export type MyReviewStats = {
  firstReviews: Int,
  followUpReviews: Int,
  totalReviews: Int    
};
		
export type MyScanners = {
  accesses: () => ScannerAccess[],
  allowed: Boolean    
};
		
export type NametagBin = {
  fromLetter: String | null,
  index: Int,
  letters: String[],
  nationParticipants: Int,
  otherParticipants: Int,
  participants: Int,
  toLetter: String | null    
};
		
export type NametagBinGroup = {
  icon: String | null,
  nationAlpha2Code: String | null,
  nationAlpha3Code: String | null,
  participants: Int,
  roleName: String | null,
  sortName: String    
};
		
export type Nation = {
  alpha2Code: String,
  alpha3Code: String,
  conferenceRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    search?: ConferenceroleSearchInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole[],
  createdAt: DateTime,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type NationOrderInputArgument = {
  alpha2Code?: SortingParameter | null | undefined,
  alpha3Code?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type NationSearchFieldEnum = "alpha2Code" | "alpha3Code";
		
export type NationSearchInputArgument = {
  fields?: NationSearchFieldEnum[] | undefined,
  term: String    
};
		
export type NationWhereInputArgument = {
  AND?: NationWhereInputArgument[] | undefined,
  NOT?: NationWhereInputArgument | null | undefined,
  OR?: NationWhereInputArgument[] | undefined,
  alpha2Code?: StringWhereInputArgument | null | undefined,
  alpha3Code?: StringWhereInputArgument | null | undefined,
  conferenceRoles?: ConferenceroleWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type NewScannerAccess = {
  id: ID,
  name: String,
  password: String,
  username: String    
};
		
export type NotificationSchedule = {
  cooldownMinutes: Int,
  delayMinutes: Int,
  digestEmail: Boolean,
  digestHour: Int,
  digestIntervalDays: Int | null,
  digestSlack: Boolean,
  id: ID,
  lastDigestAt: DateTime | null    
};
		
export type NotificationSetting = {
  committeeAbbreviation: String | null,
  committeeName: String | null,
  digest: Boolean | null,
  email: Boolean | null,
  functionKind: String | null,
  id: ID,
  roleName: String | null,
  slack: Boolean | null,
  teamFunctionId: ID | null,
  topic: NotificationtopicEnum    
};
		
export type NotificationTestResult = "NOT_FOUND" | "SENT" | "UNAVAILABLE";
		
export type NotificationWebhook = {
  disabledAt: DateTime | null,
  disabledReason: String | null,
  id: ID,
  kind: NotificationwebhookkindEnum,
  lastFiredAt: DateTime | null,
  lastStatus: Int | null,
  name: String,
  retryAfter: DateTime | null,
  url: String    
};
		
export type NotificationchannelEnum = "DIGEST" | "EMAIL" | "SLACK";
		
export type NotificationtopicEnum = "CHAT_GROUP" | "CHAT_REPORT" | "COMMITTEE_INBOX" | "COMMITTEE_PAPERS" | "PARTICIPANT_CARE" | "ROLE_INBOX" | "SCAN_PROBLEM" | "TEAM_MAILS" | "TRUSTED_PERSONAL" | "TRUSTED_SHARED";
		
export type NotificationwebhookkindEnum = "CLAUDE_ROUTINE" | "GENERIC";
		
export type NsaCard = {
  cardNumber: Int,
  code: String,
  conferenceParticipantId: ID,
  familyName: String,
  givenName: String,
  nsaIcon: String | null,
  nsaName: String | null    
};
		
export type OIDCRolesEnum = "admin" | "chase" | "member" | "service_user";
		
export type OfflineUser = {
  email: String,
  family_name: String | null,
  given_name: String | null,
  hasPassword: Boolean | null,
  locale: String | null,
  mfaVerificationFactors: String[],
  phone: String | null,
  preferred_username: String | null,
  socialIdentities: String[],
  ssoIdentities: () => OfflineUserSsoIdentity[],
  sub: String    
};
		
export type OfflineUserRefresh = {
  user: () => OfflineUser | null    
};
		
export type OfflineUserSsoIdentity = {
  identityId: String,
  issuer: String    
};
		
export type OpenEmailCount = {
  kind: EmailkindEnum,
  open: Int    
};
		
export type OwnNametagTable = {
  fromLetter: String | null,
  index: Int,
  others: Boolean,
  toLetter: String | null    
};
		
export type Paper = {
  agendaItem: (p?: {
    orderBy?: CommitteeagendaitemOrderInputArgument | null | undefined,
    where?: CommitteeagendaitemWhereInputArgument | null | undefined
  }) => Committeeagendaitem | null,
  agendaItemId: ID | null,
  author: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  authorConferenceNumber: Int | null,
  authorParticipant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  authorParticipantId: ID,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  createdAt: DateTime,
  delegation: (p?: {
    orderBy?: DelegationOrderInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation,
  delegationId: ID,
  firstSubmittedAt: DateTime | null,
  id: ID,
  search_distance: Float | null,
  status: PaperstatusEnum,
  type: PapertypeEnum,
  updatedAt: DateTime,
  versions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperversionOrderInputArgument | null | undefined,
    search?: PaperversionSearchInputArgument | null | undefined,
    where?: PaperversionWhereInputArgument | null | undefined
  }) => Paperversion[]    
};
		
export type PaperOrderInputArgument = {
  agendaItemId?: SortingParameter | null | undefined,
  authorParticipantId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  firstSubmittedAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  type?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type PaperReadingInput = {
  field: String,
  state: ReadingState    
};
		
export type PaperReviewDraftSave = {
  paperVersion: Int,
  updatedAt: DateTime    
};
		
export type PaperSearchFieldEnum = "agendaItemId" | "authorParticipantId" | "delegationId" | "id";
		
export type PaperSearchInputArgument = {
  fields?: PaperSearchFieldEnum[] | undefined,
  term: String    
};
		
export type PaperWhereInputArgument = {
  AND?: PaperWhereInputArgument[] | undefined,
  NOT?: PaperWhereInputArgument | null | undefined,
  OR?: PaperWhereInputArgument[] | undefined,
  agendaItem?: CommitteeagendaitemWhereInputArgument | null | undefined,
  agendaItemId?: IDWhereInputArgument | null | undefined,
  author?: UserWhereInputArgument | null | undefined,
  authorParticipant?: ConferenceparticipantWhereInputArgument | null | undefined,
  authorParticipantId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  firstSubmittedAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  status?: PaperstatusEnum | null | undefined,
  type?: PapertypeEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  versions?: PaperversionWhereInputArgument | null | undefined    
};
		
export type Paperreview = {
  anonymousAs: PaperreviewanonymousasEnum | null,
  anonymousName: String | null,
  comments: JSON,
  createdAt: DateTime,
  id: ID,
  maskedComments: JSON,
  paperVersion: (p?: {
    orderBy?: PaperversionOrderInputArgument | null | undefined,
    where?: PaperversionWhereInputArgument | null | undefined
  }) => Paperversion,
  paperVersionId: ID,
  reviewer: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  reviewerId: ID,
  search_distance: Float | null,
  statusAfter: PaperstatusEnum | null,
  statusBefore: PaperstatusEnum | null    
};
		
export type PaperreviewOrderInputArgument = {
  anonymousAs?: SortingParameter | null | undefined,
  anonymousName?: SortingParameter | null | undefined,
  comments?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  paperVersionId?: SortingParameter | null | undefined,
  reviewerId?: SortingParameter | null | undefined,
  statusAfter?: SortingParameter | null | undefined,
  statusBefore?: SortingParameter | null | undefined    
};
		
export type PaperreviewSearchFieldEnum = "anonymousName" | "id" | "paperVersionId" | "reviewerId";
		
export type PaperreviewSearchInputArgument = {
  fields?: PaperreviewSearchFieldEnum[] | undefined,
  term: String    
};
		
export type PaperreviewWhereInputArgument = {
  AND?: PaperreviewWhereInputArgument[] | undefined,
  NOT?: PaperreviewWhereInputArgument | null | undefined,
  OR?: PaperreviewWhereInputArgument[] | undefined,
  anonymousAs?: PaperreviewanonymousasEnum | null | undefined,
  anonymousName?: StringWhereInputArgument | null | undefined,
  comments?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  paperVersion?: PaperversionWhereInputArgument | null | undefined,
  paperVersionId?: IDWhereInputArgument | null | undefined,
  reviewer?: UserWhereInputArgument | null | undefined,
  reviewerId?: IDWhereInputArgument | null | undefined,
  statusAfter?: PaperstatusEnum | null | undefined,
  statusBefore?: PaperstatusEnum | null | undefined    
};
		
export type PaperreviewanonymousasEnum = "CUSTOM" | "RESEARCH_SERVICE" | "SECRETARIAT";
		
export type Paperreviewdraft = {
  comments: JSON,
  createdAt: DateTime,
  id: ID,
  lastEditedVia: PaperreviewdraftoriginEnum,
  origin: PaperreviewdraftoriginEnum,
  paper: (p?: {
    orderBy?: PaperOrderInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper,
  paperId: ID,
  paperVersion: (p?: {
    orderBy?: PaperversionOrderInputArgument | null | undefined,
    where?: PaperversionWhereInputArgument | null | undefined
  }) => Paperversion,
  paperVersionId: ID,
  reviewerId: ID,
  search_distance: Float | null,
  statusAfter: PaperstatusEnum,
  updatedAt: DateTime    
};
		
export type PaperreviewdraftoriginEnum = "MCP" | "UI";
		
export type PaperstatusEnum = "ACCEPTED" | "CHANGES_REQUESTED" | "DRAFT" | "REVISED" | "SUBMITTED";
		
export type PapertypeEnum = "INTRODUCTION_PAPER" | "POSITION_PAPER" | "WORKING_PAPER";
		
export type Paperversion = {
  content: JSON,
  contentHash: String,
  createdAt: DateTime,
  editedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  editedByTeam: Boolean,
  editedByUserId: ID | null,
  id: ID,
  paper: (p?: {
    orderBy?: PaperOrderInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper,
  paperId: ID,
  reviews: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperreviewOrderInputArgument | null | undefined,
    search?: PaperreviewSearchInputArgument | null | undefined,
    where?: PaperreviewWhereInputArgument | null | undefined
  }) => Paperreview[],
  search_distance: Float | null,
  status: PaperstatusEnum,
  version: Int    
};
		
export type PaperversionOrderInputArgument = {
  content?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  editedByTeam?: SortingParameter | null | undefined,
  editedByUserId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  paperId?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  version?: SortingParameter | null | undefined    
};
		
export type PaperversionSearchFieldEnum = "editedByUserId" | "id" | "paperId";
		
export type PaperversionSearchInputArgument = {
  fields?: PaperversionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type PaperversionWhereInputArgument = {
  AND?: PaperversionWhereInputArgument[] | undefined,
  NOT?: PaperversionWhereInputArgument | null | undefined,
  OR?: PaperversionWhereInputArgument[] | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  editedBy?: UserWhereInputArgument | null | undefined,
  editedByTeam?: BooleanWhereInputArgument | null | undefined,
  editedByUserId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  paper?: PaperWhereInputArgument | null | undefined,
  paperId?: IDWhereInputArgument | null | undefined,
  reviews?: PaperreviewWhereInputArgument | null | undefined,
  status?: PaperstatusEnum | null | undefined,
  version?: IntWhereInputArgument | null | undefined    
};
		
export type Participantdocumentreview = {
  createdAt: DateTime,
  document: (p?: {
    orderBy?: ConferencedocumentOrderInputArgument | null | undefined,
    where?: ConferencedocumentWhereInputArgument | null | undefined
  }) => Conferencedocument,
  documentId: ID,
  id: ID,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  participantId: ID,
  review: DocumentreviewEnum,
  reviewedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  reviewedById: ID | null,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type ParticipantdocumentreviewOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  documentId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  participantId?: SortingParameter | null | undefined,
  review?: SortingParameter | null | undefined,
  reviewedById?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ParticipantdocumentreviewSearchFieldEnum = "documentId" | "id" | "participantId" | "reviewedById";
		
export type ParticipantdocumentreviewSearchInputArgument = {
  fields?: ParticipantdocumentreviewSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ParticipantdocumentreviewWhereInputArgument = {
  AND?: ParticipantdocumentreviewWhereInputArgument[] | undefined,
  NOT?: ParticipantdocumentreviewWhereInputArgument | null | undefined,
  OR?: ParticipantdocumentreviewWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  document?: ConferencedocumentWhereInputArgument | null | undefined,
  documentId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  participantId?: IDWhereInputArgument | null | undefined,
  review?: DocumentreviewEnum | null | undefined,
  reviewedBy?: UserWhereInputArgument | null | undefined,
  reviewedById?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Paymenttransaction = {
  amount: Float,
  bankTransfers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: BanktransferOrderInputArgument | null | undefined,
    search?: BanktransferSearchInputArgument | null | undefined,
    where?: BanktransferWhereInputArgument | null | undefined
  }) => Banktransfer[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  createdAt: DateTime,
  discardedAt: DateTime | null,
  id: ID,
  payer: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  payerParticipantId: ID,
  paymentFor: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: UserreferenceinpaymenttransactionOrderInputArgument | null | undefined,
    search?: UserreferenceinpaymenttransactionSearchInputArgument | null | undefined,
    where?: UserreferenceinpaymenttransactionWhereInputArgument | null | undefined
  }) => Userreferenceinpaymenttransaction[],
  recievedAt: DateTime | null,
  search_distance: Float | null,
  transferReportedAt: DateTime | null,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User    
};
		
export type PaymenttransactionOrderInputArgument = {
  amount?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  discardedAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  payerParticipantId?: SortingParameter | null | undefined,
  recievedAt?: SortingParameter | null | undefined,
  transferReportedAt?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type PaymenttransactionSearchFieldEnum = "id";
		
export type PaymenttransactionSearchInputArgument = {
  fields?: PaymenttransactionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type PaymenttransactionWhereInputArgument = {
  AND?: PaymenttransactionWhereInputArgument[] | undefined,
  NOT?: PaymenttransactionWhereInputArgument | null | undefined,
  OR?: PaymenttransactionWhereInputArgument[] | undefined,
  amount?: FloatWhereInputArgument | null | undefined,
  bankTransfers?: BanktransferWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  discardedAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  payer?: ConferenceparticipantWhereInputArgument | null | undefined,
  payerParticipantId?: IDWhereInputArgument | null | undefined,
  paymentFor?: UserreferenceinpaymenttransactionWhereInputArgument | null | undefined,
  recievedAt?: DateTimeWhereInputArgument | null | undefined,
  transferReportedAt?: DateTimeWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined    
};
		
export type PersonEmail = {
  automatic: Boolean,
  detail: String | null,
  kind: EmailkindEnum,
  lastAt: Date | null,
  lastStatus: EmailstatusEnum | null,
  subjectKey: String    
};
		
export type PersonName = string;
		
export type PersonalDataExport = {
  createdAt: DateTime,
  downloadedAt: DateTime | null,
  expiresAt: DateTime | null,
  finishedAt: DateTime | null,
  id: ID,
  locale: String,
  requestedByName: String | null,
  status: PersonaldataexportstatusEnum    
};
		
export type PersonaldataexportstatusEnum = "EXPIRED" | "FAILED" | "QUEUED" | "READY" | "RUNNING";
		
export type PhoneNumber = string;
		
export type Place = {
  address: String | null,
  calendarEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendarentryOrderInputArgument | null | undefined,
    search?: CalendarentrySearchInputArgument | null | undefined,
    where?: CalendarentryWhereInputArgument | null | undefined
  }) => Calendarentry[],
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  directions: String | null,
  id: ID,
  info: String | null,
  latitude: Float | null,
  longitude: Float | null,
  name: String,
  search_distance: Float | null,
  sitePlanFile: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile | null,
  sitePlanFileId: ID | null,
  updatedAt: DateTime,
  websiteUrl: String | null    
};
		
export type PlaceOrderInputArgument = {
  address?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  directions?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  info?: SortingParameter | null | undefined,
  latitude?: SortingParameter | null | undefined,
  longitude?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  sitePlanFileId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  websiteUrl?: SortingParameter | null | undefined    
};
		
export type PlaceSearchFieldEnum = "address" | "conferenceId" | "directions" | "id" | "info" | "name" | "sitePlanFileId" | "websiteUrl";
		
export type PlaceSearchInputArgument = {
  fields?: PlaceSearchFieldEnum[] | undefined,
  term: String    
};
		
export type PlaceWhereInputArgument = {
  AND?: PlaceWhereInputArgument[] | undefined,
  NOT?: PlaceWhereInputArgument | null | undefined,
  OR?: PlaceWhereInputArgument[] | undefined,
  address?: StringWhereInputArgument | null | undefined,
  calendarEntries?: CalendarentryWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  directions?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  info?: StringWhereInputArgument | null | undefined,
  latitude?: FloatWhereInputArgument | null | undefined,
  longitude?: FloatWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  sitePlanFile?: StoredfileWhereInputArgument | null | undefined,
  sitePlanFileId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  websiteUrl?: StringWhereInputArgument | null | undefined    
};
		
export type PlausibilityResult = {
  dataMissing: () => User[],
  shouldBeSupervisor: () => User[],
  shouldNotBeSupervisor: () => User[],
  tooOldUsers: () => User[],
  tooYoungUsers: () => User[]    
};
		
export type PossibleDuplicateAttendance = {
  conferenceId: ID,
  role: String,
  startConference: DateTime,
  title: String    
};
		
export type Possibleduplicate = {
  candidate: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  candidateAttendances: () => PossibleDuplicateAttendance[],
  candidateId: ID,
  createdAt: DateTime,
  decidedAt: DateTime | null,
  decidedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  decidedById: ID | null,
  id: ID,
  inferred: Boolean,
  reasons: String[],
  score: Float,
  search_distance: Float | null,
  status: PossibleduplicatestatusEnum,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  userAttendances: () => PossibleDuplicateAttendance[],
  userId: ID    
};
		
export type PossibleduplicateOrderInputArgument = {
  candidateId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  decidedAt?: SortingParameter | null | undefined,
  decidedById?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  inferred?: SortingParameter | null | undefined,
  reasons?: SortingParameter | null | undefined,
  score?: SortingParameter | null | undefined,
  status?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type PossibleduplicateSearchFieldEnum = "candidateId" | "decidedById" | "id" | "reasons" | "userId";
		
export type PossibleduplicateSearchInputArgument = {
  fields?: PossibleduplicateSearchFieldEnum[] | undefined,
  term: String    
};
		
export type PossibleduplicateWhereInputArgument = {
  AND?: PossibleduplicateWhereInputArgument[] | undefined,
  NOT?: PossibleduplicateWhereInputArgument | null | undefined,
  OR?: PossibleduplicateWhereInputArgument[] | undefined,
  candidate?: UserWhereInputArgument | null | undefined,
  candidateId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  decidedAt?: DateTimeWhereInputArgument | null | undefined,
  decidedBy?: UserWhereInputArgument | null | undefined,
  decidedById?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  inferred?: BooleanWhereInputArgument | null | undefined,
  reasons?: StringArrayWhereInputArgument | null | undefined,
  score?: FloatWhereInputArgument | null | undefined,
  status?: PossibleduplicatestatusEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type PossibleduplicatestatusEnum = "CONFIRMED" | "DISMISSED" | "OPEN";
		
export type PostalScanOutcome = "differs" | "known" | "replaced" | "stored";
		
export type Postalscan = {
  conferenceParticipantId: ID,
  createdAt: DateTime,
  fields: String[],
  file: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile,
  fileId: ID,
  id: ID,
  pageKey: String,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  readings: JSON | null,
  search_distance: Float | null,
  source: PostalscansourceEnum,
  updatedAt: DateTime,
  uploadedById: ID | null    
};
		
export type PostalscanOrderInputArgument = {
  conferenceParticipantId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  fields?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  pageKey?: SortingParameter | null | undefined,
  readings?: SortingParameter | null | undefined,
  source?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  uploadedById?: SortingParameter | null | undefined    
};
		
export type PostalscanSearchFieldEnum = "conferenceParticipantId" | "fields" | "fileId" | "id" | "pageKey" | "uploadedById";
		
export type PostalscanSearchInputArgument = {
  fields?: PostalscanSearchFieldEnum[] | undefined,
  term: String    
};
		
export type PostalscanWhereInputArgument = {
  AND?: PostalscanWhereInputArgument[] | undefined,
  NOT?: PostalscanWhereInputArgument | null | undefined,
  OR?: PostalscanWhereInputArgument[] | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  fields?: StringArrayWhereInputArgument | null | undefined,
  file?: StoredfileWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  pageKey?: StringWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  readings?: JSONWhereInputArgument | null | undefined,
  source?: PostalscansourceEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  uploadedById?: IDWhereInputArgument | null | undefined    
};
		
export type PostalscansourceEnum = "CAMERA" | "FOLDER" | "UPLOAD" | "WEBDAV";
		
export type PreviewConferenceSupervisor = {
  different_school: Boolean,
  family_name: String | null,
  given_name: String | null,
  school_city: String | null,
  school_name: String | null    
};
		
export type ProfileField = "apartment" | "birthday" | "city" | "country" | "emergencyContacts" | "family_name" | "foodPreference" | "gender" | "given_name" | "phone" | "pronouns" | "region" | "street" | "wantsJoinTeamInformation" | "wantsToReceiveGeneralInformation" | "zip";
		
export type Query = {
  accountAction: (p: {
    id: ID
  }) => Accountaction,
  accountActions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AccountactionOrderInputArgument | null | undefined,
    search?: AccountactionSearchInputArgument | null | undefined,
    where?: AccountactionWhereInputArgument | null | undefined
  }) => Accountaction[],
  ageNotice: (p: {
    conferenceId: ID,
    role: AgeRole,
    userId: ID
  }) => AgeNotice | null,
  agendaItemCommitteeText: (p: {
    agendaItemId: ID
  }) => AgendaItemCommitteeText | null,
  announcement: (p: {
    id: ID
  }) => Announcement,
  announcementAudiencePreview: (p: {
    audiences: AnnouncementAudienceInput[],
    conferenceId: ID
  }) => AnnouncementAudienceCounts,
  announcementFeed: (p: {
    conferenceId: ID
  }) => AnnouncementFeedItem[],
  announcements: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AnnouncementOrderInputArgument | null | undefined,
    search?: AnnouncementSearchInputArgument | null | undefined,
    where?: AnnouncementWhereInputArgument | null | undefined
  }) => Announcement[],
  assignmentReview: (p: {
    id: ID
  }) => Assignmentreview,
  assignmentReviews: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentreviewOrderInputArgument | null | undefined,
    search?: AssignmentreviewSearchInputArgument | null | undefined,
    where?: AssignmentreviewWhereInputArgument | null | undefined
  }) => Assignmentreview[],
  assignmentReviewsCount: (p?: {
    where?: AssignmentreviewWhereInputArgument | null | undefined
  }) => Int,
  assignmentSingleRole: (p: {
    id: ID
  }) => Assignmentsinglerole,
  assignmentSingleRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentsingleroleOrderInputArgument | null | undefined,
    search?: AssignmentsingleroleSearchInputArgument | null | undefined,
    where?: AssignmentsingleroleWhereInputArgument | null | undefined
  }) => Assignmentsinglerole[],
  assignmentUnit: (p: {
    id: ID
  }) => Assignmentunit,
  assignmentUnits: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentunitOrderInputArgument | null | undefined,
    search?: AssignmentunitSearchInputArgument | null | undefined,
    where?: AssignmentunitWhereInputArgument | null | undefined
  }) => Assignmentunit[],
  assignmentWeight: (p: {
    id: ID
  }) => Assignmentweights,
  assignmentWeights: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentweightsOrderInputArgument | null | undefined,
    search?: AssignmentweightsSearchInputArgument | null | undefined,
    where?: AssignmentweightsWhereInputArgument | null | undefined
  }) => Assignmentweights[],
  attendanceEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendanceentryOrderInputArgument | null | undefined,
    search?: AttendanceentrySearchInputArgument | null | undefined,
    where?: AttendanceentryWhereInputArgument | null | undefined
  }) => Attendanceentry[],
  attendanceEntry: (p: {
    id: ID
  }) => Attendanceentry,
  attendanceSession: (p: {
    id: ID
  }) => Attendancesession,
  attendanceSessions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendancesessionOrderInputArgument | null | undefined,
    search?: AttendancesessionSearchInputArgument | null | undefined,
    where?: AttendancesessionWhereInputArgument | null | undefined
  }) => Attendancesession[],
  bankTransfer: (p: {
    id: ID
  }) => Banktransfer,
  bankTransfers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: BanktransferOrderInputArgument | null | undefined,
    search?: BanktransferSearchInputArgument | null | undefined,
    where?: BanktransferWhereInputArgument | null | undefined
  }) => Banktransfer[],
  bankTransfersCount: (p?: {
    where?: BanktransferWhereInputArgument | null | undefined
  }) => Int,
  calendarDay: (p: {
    id: ID
  }) => Calendarday,
  calendarDays: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendardayOrderInputArgument | null | undefined,
    search?: CalendardaySearchInputArgument | null | undefined,
    where?: CalendardayWhereInputArgument | null | undefined
  }) => Calendarday[],
  calendarEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendarentryOrderInputArgument | null | undefined,
    search?: CalendarentrySearchInputArgument | null | undefined,
    where?: CalendarentryWhereInputArgument | null | undefined
  }) => Calendarentry[],
  calendarEntry: (p: {
    id: ID
  }) => Calendarentry,
  calendarTrack: (p: {
    id: ID
  }) => Calendartrack,
  calendarTracks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendartrackOrderInputArgument | null | undefined,
    search?: CalendartrackSearchInputArgument | null | undefined,
    where?: CalendartrackWhereInputArgument | null | undefined
  }) => Calendartrack[],
  canImpersonateUser: (p: {
    targetUserId: ID
  }) => Boolean,
  canManageAccount: (p: {
    conferenceId: ID,
    userId: ID
  }) => Boolean,
  canUpdateSchool: (p: {
    id: ID
  }) => Boolean,
  certificateHoldersCount: (p: {
    conferenceId: ID
  }) => Int,
  chasePresence: (p: {
    conferenceId: ID
  }) => ChasePresence | null,
  chat: (p: {
    id: ID
  }) => Chat,
  chatContacts: (p: {
    conferenceId: ID
  }) => ChatContact[],
  chatGroups: (p: {
    conferenceId: ID
  }) => ChatGroupOption[],
  chatInboxes: (p: {
    conferenceId: ID,
    participantId?: ID | null | undefined
  }) => ChatInboxOption[],
  chatMessage: (p: {
    id: ID
  }) => Chatmessage,
  chatMessages: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatmessageOrderInputArgument | null | undefined,
    search?: ChatmessageSearchInputArgument | null | undefined,
    where?: ChatmessageWhereInputArgument | null | undefined
  }) => Chatmessage[],
  chatReport: (p: {
    id: ID
  }) => Chatreport,
  chatReports: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatreportOrderInputArgument | null | undefined,
    search?: ChatreportSearchInputArgument | null | undefined,
    where?: ChatreportWhereInputArgument | null | undefined
  }) => Chatreport[],
  chats: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatOrderInputArgument | null | undefined,
    search?: ChatSearchInputArgument | null | undefined,
    where?: ChatWhereInputArgument | null | undefined
  }) => Chat[],
  checkTeamInvitationEmails: (p: {
    conferenceId: ID,
    emails: String[]
  }) => EmailStatusResult[],
  collectiveGroups: (p: {
    conferenceId: ID
  }) => CollectiveGroup[],
  committee: (p: {
    id: ID
  }) => Committee,
  committeeAgendaItem: (p: {
    id: ID
  }) => Committeeagendaitem,
  committeeAgendaItems: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeagendaitemOrderInputArgument | null | undefined,
    search?: CommitteeagendaitemSearchInputArgument | null | undefined,
    where?: CommitteeagendaitemWhereInputArgument | null | undefined
  }) => Committeeagendaitem[],
  committees: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee[],
  conference: (p: {
    id: ID
  }) => Conference,
  conferenceDocuments: (p: {
    conferenceId: ID
  }) => Conferencedocument[],
  conferenceEmailFooter: (p: {
    id: ID
  }) => Conferenceemailfooter,
  conferenceEmailFooters: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceemailfooterOrderInputArgument | null | undefined,
    search?: ConferenceemailfooterSearchInputArgument | null | undefined,
    where?: ConferenceemailfooterWhereInputArgument | null | undefined
  }) => Conferenceemailfooter[],
  conferenceEmailSetting: (p: {
    id: ID
  }) => Conferenceemailsetting,
  conferenceEmailSettings: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceemailsettingOrderInputArgument | null | undefined,
    search?: ConferenceemailsettingSearchInputArgument | null | undefined,
    where?: ConferenceemailsettingWhereInputArgument | null | undefined
  }) => Conferenceemailsetting[],
  conferenceEmailText: (p: {
    id: ID
  }) => Conferenceemailtext,
  conferenceEmailTexts: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceemailtextOrderInputArgument | null | undefined,
    search?: ConferenceemailtextSearchInputArgument | null | undefined,
    where?: ConferenceemailtextWhereInputArgument | null | undefined
  }) => Conferenceemailtext[],
  conferenceFeatureContent: (p: {
    conferenceId: ID
  }) => ConferenceFeatureContent,
  conferenceParticipant: (p: {
    id: ID
  }) => Conferenceparticipant,
  conferenceParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    search?: ConferenceparticipantSearchInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant[],
  conferencePlausibility: (p: {
    conferenceId: ID
  }) => PlausibilityResult,
  conferenceRole: (p: {
    id: ID
  }) => Conferencerole,
  conferenceRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    search?: ConferenceroleSearchInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole[],
  conferenceSeriesList: () => Conferenceseries[],
  conferenceSlackWorkspace: (p: {
    conferenceId: ID
  }) => SlackWorkspaceInfo | null,
  conferenceSupervisor: (p: {
    id: ID
  }) => Conferencesupervisor,
  conferenceSupervisors: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    search?: ConferencesupervisorSearchInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor[],
  conferences: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference[],
  countryComparison: (p: {
    alpha3Codes: String[],
    group: CountryIndicatorGroup
  }) => CountryComparisonIndicator[],
  countryIndicators: (p: {
    alpha3Code: String
  }) => CountryIndicator[],
  dataTableGroups: (p: {
    conferenceId: ID,
    query: JSON,
    revision?: String | null | undefined,
    search?: String | null | undefined,
    table: String
  }) => DataTableGroup[],
  dataTablePage: (p: {
    conferenceId: ID,
    limit: Int,
    offset: Int,
    query: JSON,
    revision?: String | null | undefined,
    search?: String | null | undefined,
    table: String
  }) => DataTablePage,
  delegation: (p: {
    id: ID
  }) => Delegation,
  delegationMember: (p: {
    id: ID
  }) => Delegationmember,
  delegationMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    search?: DelegationmemberSearchInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember[],
  delegations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation[],
  delegationsCount: (p?: {
    where?: DelegationWhereInputArgument | null | undefined
  }) => Int,
  documentSituationOf: (p: {
    participantId: ID
  }) => DocumentSituation,
  documentStatuses: (p: {
    conferenceId: ID,
    participantIds?: ID[] | null | undefined
  }) => DocumentStatusEntry[],
  documentTemplates: () => Documenttemplate[],
  documentTodo: (p: {
    conferenceId: ID
  }) => DocumentTodo,
  emailLog: (p: {
    id: ID
  }) => Emaillog,
  emailLogs: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: EmaillogOrderInputArgument | null | undefined,
    search?: EmaillogSearchInputArgument | null | undefined,
    where?: EmaillogWhereInputArgument | null | undefined
  }) => Emaillog[],
  emailPreview: (p: {
    body?: String | null | undefined,
    conferenceId: ID,
    draft?: Boolean | null | undefined,
    footer?: String | null | undefined,
    heading?: String | null | undefined,
    kind: EmailkindEnum,
    locale?: String | null | undefined,
    subject?: String | null | undefined
  }) => EmailPreview,
  emailStats: (p: {
    conferenceId: ID,
    revision?: Int | null | undefined
  }) => EmailKindStats[],
  entranceSummary: (p: {
    conferenceId: ID,
    since: DateTime
  }) => EntranceSummary,
  findIntroductionPapers: (p: {
    conferenceId: ID
  }) => Paper[],
  findNextPaperToReview: (p: {
    agendaItemId: ID
  }) => Paper,
  findPapersGroupedByCommittee: (p: {
    conferenceId: ID
  }) => CommitteePaperGroup[],
  findSupervisedPapers: (p: {
    conferenceId: ID
  }) => Paper[],
  flagCollection: (p: {
    conferenceId: ID
  }) => FlagCollectionData,
  getAllConferenceNations: (p: {
    conferenceId: ID
  }) => Nation[],
  getCertificate: (p: {
    conferenceId: ID,
    userId: ID
  }) => Certificate,
  getCertificateJWTPublicKeyObject: () => JWK,
  getConferenceStatistics: (p: {
    conferenceId: ID,
    filter?: StatsFilter | null | undefined
  }) => StatisticsResult,
  guardianSheetDownloader: (p: {
    conferenceId: ID,
    sheetId: ID
  }) => GuardianSheetDownloader,
  guideCommitteeMatrix: (p: {
    conferenceId: ID
  }) => GuideCommitteeMatrixView,
  guideFileUrls: (p: {
    conferenceId: ID,
    fileIds: ID[]
  }) => GuideFileUrl[],
  guideLibrary: (p: {
    conferenceId: ID
  }) => Guidepage[],
  guideOutlineOf: (p: {
    conferenceId: ID
  }) => Guideoutline | null,
  guidePage: (p: {
    id: ID
  }) => Guidepage,
  guidePagePublishPreview: (p: {
    id: ID
  }) => GuidePagePublishPreview,
  guidePages: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuidepageOrderInputArgument | null | undefined,
    search?: GuidepageSearchInputArgument | null | undefined,
    where?: GuidepageWhereInputArgument | null | undefined
  }) => Guidepage[],
  guidePendingChanges: (p: {
    conferenceId: ID
  }) => GuidePendingChanges,
  guideReaderPage: (p: {
    committeeId?: ID | null | undefined,
    conferenceId: ID,
    draft?: Boolean | null | undefined,
    entryKey?: String | null | undefined,
    pageId: ID,
    previewAs?: GuidePreviewAudience | null | undefined,
    roleId?: ID | null | undefined
  }) => GuideReaderPage | null,
  guideVisibility: (p: {
    conferenceId: ID,
    draft?: Boolean | null | undefined
  }) => GuideVisibilityView,
  impersonationStatus: () => ImpersonationStatus,
  instanceLink: (p: {
    id: ID
  }) => Instancelink,
  instanceLinks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: InstancelinkOrderInputArgument | null | undefined,
    search?: InstancelinkSearchInputArgument | null | undefined,
    where?: InstancelinkWhereInputArgument | null | undefined
  }) => Instancelink[],
  kioskDevice: () => KioskDevice,
  kioskSession: (p: {
    id: ID
  }) => Kiosksession,
  kioskSessions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: KiosksessionOrderInputArgument | null | undefined,
    search?: KiosksessionSearchInputArgument | null | undefined,
    where?: KiosksessionWhereInputArgument | null | undefined
  }) => Kiosksession[],
  logoutUrl: String,
  managedAccount: (p: {
    conferenceId: ID,
    revision?: Int | null | undefined,
    userId: ID
  }) => ManagedAccount,
  mcpAuditEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: McpauditentryOrderInputArgument | null | undefined,
    search?: McpauditentrySearchInputArgument | null | undefined,
    where?: McpauditentryWhereInputArgument | null | undefined
  }) => Mcpauditentry[],
  mcpAuditEntry: (p: {
    id: ID
  }) => Mcpauditentry,
  mcpServerUrl: String | null,
  messagingTerms: () => MessagingTerms,
  myAgeNotice: (p: {
    conferenceId: ID,
    role: AgeRole
  }) => AgeNotice | null,
  myAiAssistantConferences: () => AiAssistantConference[],
  myDocumentSituation: (p: {
    conferenceId: ID
  }) => DocumentSituation,
  myFollowableAgendaItems: (p: {
    conferenceId: ID
  }) => FollowableAgendaItem[],
  myGuide: (p: {
    committeeId?: ID | null | undefined,
    conferenceId: ID,
    draft?: Boolean | null | undefined,
    previewAs?: GuidePreviewAudience | null | undefined,
    roleId?: ID | null | undefined
  }) => GuideView | null,
  myNotificationSchedule: () => NotificationSchedule,
  myNotificationSettings: () => ConferenceNotificationSettings[],
  myNotificationWebhooks: () => NotificationWebhook[],
  myOIDCRoles: OIDCRolesEnum[],
  myPaperReviewDraft: (p: {
    paperId: ID
  }) => Paperreviewdraft | null,
  myPaperReviewDrafts: (p: {
    conferenceId: ID
  }) => Paperreviewdraft[],
  myReviewStats: (p: {
    conferenceId: ID
  }) => MyReviewStats | null,
  myReviewerSnippets: () => Reviewersnippet[],
  myScanners: () => MyScanners,
  mySlackConnection: (p: {
    conferenceId: ID
  }) => SlackConnection | null,
  mySupervisorSignupBlockers: (p: {
    conferenceId: ID
  }) => ApplicationBlocker[],
  nametagBinGroups: (p: {
    binCount: Int,
    conferenceId: ID,
    index: Int
  }) => NametagBinGroup[],
  nametagBins: (p: {
    binCount?: Int | null | undefined,
    conferenceId: ID
  }) => NametagBin[],
  nation: (p: {
    id: ID
  }) => Nation,
  nations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: NationOrderInputArgument | null | undefined,
    search?: NationSearchInputArgument | null | undefined,
    where?: NationWhereInputArgument | null | undefined
  }) => Nation[],
  offlineUserRefresh: () => OfflineUserRefresh,
  openEmailCounts: (p: {
    conferenceId: ID,
    kinds?: EmailkindEnum[] | null | undefined,
    revision?: String | null | undefined
  }) => OpenEmailCount[],
  ownNametagTable: (p: {
    conferenceId: ID
  }) => OwnNametagTable | null,
  paper: (p: {
    id: ID
  }) => Paper,
  papers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    search?: PaperSearchInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper[],
  papersCount: (p?: {
    where?: PaperWhereInputArgument | null | undefined
  }) => Int,
  paymentTransaction: (p: {
    id: ID
  }) => Paymenttransaction,
  paymentTransactions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaymenttransactionOrderInputArgument | null | undefined,
    search?: PaymenttransactionSearchInputArgument | null | undefined,
    where?: PaymenttransactionWhereInputArgument | null | undefined
  }) => Paymenttransaction[],
  personEmails: (p: {
    conferenceId: ID,
    revision?: String | null | undefined,
    userId: ID
  }) => PersonEmail[],
  personalDataExports: (p: {
    userId: ID
  }) => PersonalDataExport[],
  place: (p: {
    id: ID
  }) => Place,
  places: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined,
    where?: PlaceWhereInputArgument | null | undefined
  }) => Place[],
  possibleDuplicate: (p: {
    id: ID
  }) => Possibleduplicate,
  possibleDuplicates: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PossibleduplicateOrderInputArgument | null | undefined,
    search?: PossibleduplicateSearchInputArgument | null | undefined,
    where?: PossibleduplicateWhereInputArgument | null | undefined
  }) => Possibleduplicate[],
  postalScan: (p: {
    id: ID
  }) => Postalscan,
  postalScans: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PostalscanOrderInputArgument | null | undefined,
    search?: PostalscanSearchInputArgument | null | undefined,
    where?: PostalscanWhereInputArgument | null | undefined
  }) => Postalscan[],
  previewConferenceSupervisor: (p: {
    conferenceId: ID,
    connectionCode: String
  }) => PreviewConferenceSupervisor,
  previewDelegation: (p: {
    conferenceId: ID,
    entryCode: String
  }) => DelegationPreview,
  resolution: (p: {
    id: ID
  }) => Resolution,
  resolutions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined,
    where?: ResolutionWhereInputArgument | null | undefined
  }) => Resolution[],
  reviewerLeaderboard: (p: {
    conferenceId: ID
  }) => ReviewerStat[],
  reviewerSnippet: (p: {
    id: ID
  }) => Reviewersnippet,
  reviewerSnippets: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ReviewersnippetOrderInputArgument | null | undefined,
    search?: ReviewersnippetSearchInputArgument | null | undefined,
    where?: ReviewersnippetWhereInputArgument | null | undefined
  }) => Reviewersnippet[],
  roleApplication: (p: {
    id: ID
  }) => Roleapplication,
  roleApplications: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: RoleapplicationOrderInputArgument | null | undefined,
    search?: RoleapplicationSearchInputArgument | null | undefined,
    where?: RoleapplicationWhereInputArgument | null | undefined
  }) => Roleapplication[],
  scanLookup: (p: {
    asScan?: Boolean | null | undefined,
    code: String,
    conferenceId: ID,
    sessionId?: ID | null | undefined
  }) => ScanLookupResult,
  school: (p: {
    id: ID
  }) => School,
  schoolApplicants: (p: {
    conferenceId: ID
  }) => SchoolApplicants[],
  schoolMetrics: (p: {
    schoolId: ID
  }) => SchoolConferenceMetrics[],
  schoolSuggestion: (p: {
    id: ID
  }) => Schoolsuggestion,
  schoolSuggestions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SchoolsuggestionOrderInputArgument | null | undefined,
    search?: SchoolsuggestionSearchInputArgument | null | undefined,
    where?: SchoolsuggestionWhereInputArgument | null | undefined
  }) => Schoolsuggestion[],
  schools: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined,
    search?: SchoolSearchInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School[],
  searchHistories: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SearchhistoryOrderInputArgument | null | undefined,
    search?: SearchhistorySearchInputArgument | null | undefined,
    where?: SearchhistoryWhereInputArgument | null | undefined
  }) => Searchhistory[],
  searchHistory: (p: {
    id: ID
  }) => Searchhistory,
  searchSchools: (p: {
    limit?: Int | null | undefined,
    search: String
  }) => School[],
  seatPlanningAssignments: (p: {
    conferenceId: ID
  }) => SeatPlanningAssignments,
  sightingDeck: (p: {
    conferenceId: ID,
    currentId?: ID | null | undefined,
    index?: Int | null | undefined,
    schoolId?: ID | null | undefined,
    size?: Int | null | undefined,
    status?: String | null | undefined,
    withoutSchool?: Boolean | null | undefined
  }) => SightingDeck,
  sightingEntries: (p: {
    conferenceId: ID,
    ids: ID[],
    schoolId?: ID | null | undefined,
    status?: String | null | undefined,
    withoutSchool?: Boolean | null | undefined
  }) => SightingDeckEntry[],
  sightingNameMatches: (p: {
    conferenceId: ID,
    search: String
  }) => SightingNameMatch[],
  sightingSchools: (p: {
    conferenceId: ID,
    limit?: Int | null | undefined,
    search?: String | null | undefined
  }) => SightingSchool[],
  signedCodeKeys: () => SignedCodeKey[],
  singleParticipant: (p: {
    id: ID
  }) => Singleparticipant,
  singleParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    search?: SingleparticipantSearchInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant[],
  slackWorkspaces: (p?: {
    conferenceId?: ID | null | undefined
  }) => SlackWorkspaceInfo[],
  supervisorSignupOpen: (p: {
    conferenceId: ID
  }) => Boolean,
  surveyAnswer: (p: {
    id: ID
  }) => Surveyanswer,
  surveyAnswers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyanswerOrderInputArgument | null | undefined,
    search?: SurveyanswerSearchInputArgument | null | undefined,
    where?: SurveyanswerWhereInputArgument | null | undefined
  }) => Surveyanswer[],
  surveyOption: (p: {
    id: ID
  }) => Surveyoption,
  surveyOptions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyoptionOrderInputArgument | null | undefined,
    search?: SurveyoptionSearchInputArgument | null | undefined,
    where?: SurveyoptionWhereInputArgument | null | undefined
  }) => Surveyoption[],
  surveyQuestion: (p: {
    id: ID
  }) => Surveyquestion,
  surveyQuestions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyquestionOrderInputArgument | null | undefined,
    search?: SurveyquestionSearchInputArgument | null | undefined,
    where?: SurveyquestionWhereInputArgument | null | undefined
  }) => Surveyquestion[],
  tableView: (p: {
    id: ID
  }) => Tableview,
  tableViewDefault: (p: {
    id: ID
  }) => Tableviewdefault,
  tableViewDefaults: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TableviewdefaultOrderInputArgument | null | undefined,
    search?: TableviewdefaultSearchInputArgument | null | undefined,
    where?: TableviewdefaultWhereInputArgument | null | undefined
  }) => Tableviewdefault[],
  tableViews: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TableviewOrderInputArgument | null | undefined,
    search?: TableviewSearchInputArgument | null | undefined,
    where?: TableviewWhereInputArgument | null | undefined
  }) => Tableview[],
  teamFunction: (p: {
    id: ID
  }) => Teamfunction,
  teamFunctions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeamfunctionOrderInputArgument | null | undefined,
    search?: TeamfunctionSearchInputArgument | null | undefined,
    where?: TeamfunctionWhereInputArgument | null | undefined
  }) => Teamfunction[],
  teamMember: (p: {
    id: ID
  }) => Teammember,
  teamMemberInvitation: (p: {
    id: ID
  }) => Teammemberinvitation,
  teamMemberInvitations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberinvitationOrderInputArgument | null | undefined,
    search?: TeammemberinvitationSearchInputArgument | null | undefined,
    where?: TeammemberinvitationWhereInputArgument | null | undefined
  }) => Teammemberinvitation[],
  teamMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberOrderInputArgument | null | undefined,
    search?: TeammemberSearchInputArgument | null | undefined,
    where?: TeammemberWhereInputArgument | null | undefined
  }) => Teammember[],
  teamMembersCount: (p?: {
    where?: TeammemberWhereInputArgument | null | undefined
  }) => Int,
  user: (p: {
    id: ID
  }) => User,
  users: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined,
    search?: UserSearchInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User[],
  waitingListEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: WaitinglistentryOrderInputArgument | null | undefined,
    search?: WaitinglistentrySearchInputArgument | null | undefined,
    where?: WaitinglistentryWhereInputArgument | null | undefined
  }) => Waitinglistentry[],
  waitingListEntriesCount: (p?: {
    where?: WaitinglistentryWhereInputArgument | null | undefined
  }) => Int,
  waitingListEntry: (p: {
    id: ID
  }) => Waitinglistentry    
};
		
export type ReadingState = "no" | "unclear" | "yes";
		
export type RegeneratedInvitation = {
  expiresAt: DateTime,
  token: String    
};
		
export type RegionalbaselineEnum = "ECOSOC" | "HUMAN_RIGHTS_COUNCIL" | "MANUAL" | "SECURITY_COUNCIL" | "UN_MEMBERS";
		
export type Resolution = {
  chasePaperId: ID | null,
  chaseSnapshotId: ID | null,
  committee: (p?: {
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee | null,
  committeeId: ID | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  file: (p?: {
    orderBy?: StoredfileOrderInputArgument | null | undefined,
    where?: StoredfileWhereInputArgument | null | undefined
  }) => Storedfile,
  fileId: ID,
  id: ID,
  search_distance: Float | null,
  title: String,
  updatedAt: DateTime    
};
		
export type ResolutionOrderInputArgument = {
  chasePaperId?: SortingParameter | null | undefined,
  chaseSnapshotId?: SortingParameter | null | undefined,
  committeeId?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  fileId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type ResolutionSearchFieldEnum = "chasePaperId" | "chaseSnapshotId" | "committeeId" | "conferenceId" | "fileId" | "id" | "title";
		
export type ResolutionSearchInputArgument = {
  fields?: ResolutionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ResolutionWhereInputArgument = {
  AND?: ResolutionWhereInputArgument[] | undefined,
  NOT?: ResolutionWhereInputArgument | null | undefined,
  OR?: ResolutionWhereInputArgument[] | undefined,
  chasePaperId?: IDWhereInputArgument | null | undefined,
  chaseSnapshotId?: IDWhereInputArgument | null | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  file?: StoredfileWhereInputArgument | null | undefined,
  fileId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type ReviewerStat = {
  anonymizedName: String,
  firstReviews: Int,
  isCurrentUser: Boolean,
  totalReviews: Int    
};
		
export type Reviewersnippet = {
  content: JSON,
  createdAt: DateTime,
  id: ID,
  name: String,
  search_distance: Float | null,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  userId: ID    
};
		
export type ReviewersnippetOrderInputArgument = {
  content?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type ReviewersnippetSearchFieldEnum = "id" | "name" | "userId";
		
export type ReviewersnippetSearchInputArgument = {
  fields?: ReviewersnippetSearchFieldEnum[] | undefined,
  term: String    
};
		
export type ReviewersnippetWhereInputArgument = {
  AND?: ReviewersnippetWhereInputArgument[] | undefined,
  NOT?: ReviewersnippetWhereInputArgument | null | undefined,
  OR?: ReviewersnippetWhereInputArgument[] | undefined,
  content?: JSONWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type ReviewhelpstatusEnum = "HELP_NEEDED" | "NO_HELP_WANTED" | "UNSPECIFIED";
		
export type Roleapplication = {
  createdAt: DateTime,
  delegation: (p?: {
    orderBy?: DelegationOrderInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation,
  delegationId: ID,
  id: ID,
  rank: Int,
  role: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole,
  roleId: ID,
  search_distance: Float | null,
  updatedAt: DateTime    
};
		
export type RoleapplicationOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  delegationId?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  rank?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type RoleapplicationSearchFieldEnum = "delegationId" | "id" | "roleId";
		
export type RoleapplicationSearchInputArgument = {
  fields?: RoleapplicationSearchFieldEnum[] | undefined,
  term: String    
};
		
export type RoleapplicationWhereInputArgument = {
  AND?: RoleapplicationWhereInputArgument[] | undefined,
  NOT?: RoleapplicationWhereInputArgument | null | undefined,
  OR?: RoleapplicationWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegation?: DelegationWhereInputArgument | null | undefined,
  delegationId?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  rank?: IntWhereInputArgument | null | undefined,
  role?: ConferenceroleWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type SavedPaperReviewDraft = {
  draftId: String,
  link: String,
  paperVersion: Int,
  unmatchedQuotes: String[]    
};
		
export type ScanIssue = "alreadyScanned" | "documentsOpen" | "notInConference" | "paymentOpen" | "surveyOptionMissing" | "teamMember";
		
export type ScanLookupResult = {
  accessCardId: String | null,
  birthday: String | null,
  checkPassed: Boolean,
  committeeAbbreviation: String | null,
  didAttend: Boolean,
  documentsStatus: String | null,
  familyName: String | null,
  found: Boolean,
  givenName: String | null,
  inConference: Boolean,
  isHeadDelegate: Boolean,
  isSupervisor: Boolean,
  isTeamMember: Boolean,
  isWaitingList: Boolean,
  issues: ScanIssue[],
  mayRecordAnyway: Boolean,
  missingSurveyOptions: String[],
  nationAlpha2Code: String | null,
  nationAlpha3Code: String | null,
  nonStateActorIcon: String | null,
  nonStateActorName: String | null,
  paymentStatus: AdministrativestatusEnum,
  singleRoleName: String | null,
  userId: String | null    
};
		
export type ScannerAccess = {
  expiresAt: DateTime,
  id: ID,
  lastUsedAt: DateTime | null,
  name: String,
  username: String    
};
		
export type School = {
  apartment: String | null,
  city: String | null,
  conferenceParticipationsCount: Int | null,
  contactEmail: String | null,
  contactName: String | null,
  contactPhone: String | null,
  country: String | null,
  createdAt: DateTime,
  id: ID,
  isForeignSchool: Boolean,
  name: String,
  notes: String | null,
  participants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    search?: ConferenceparticipantSearchInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant[],
  region: String | null,
  search_distance: Float | null,
  street: String | null,
  updatedAt: DateTime,
  waitingListEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: WaitinglistentryOrderInputArgument | null | undefined,
    search?: WaitinglistentrySearchInputArgument | null | undefined,
    where?: WaitinglistentryWhereInputArgument | null | undefined
  }) => Waitinglistentry[],
  website: String | null,
  zip: String | null    
};
		
export type SchoolApplicants = {
  members: () => CollectiveGroupMember[],
  school: () => CollectiveGroupSchool,
  singleParticipantIds: ID[],
  size: Int    
};
		
export type SchoolConferenceMetrics = {
  applied: Int,
  attended: Int,
  conferenceId: ID,
  conferenceTitle: String,
  delegations: Int,
  fromWaitingList: Int,
  participants: Int,
  seated: Int,
  startConference: DateTime,
  supervisors: Int,
  waitingList: Int    
};
		
export type SchoolOrderInputArgument = {
  apartment?: SortingParameter | null | undefined,
  city?: SortingParameter | null | undefined,
  contactEmail?: SortingParameter | null | undefined,
  contactName?: SortingParameter | null | undefined,
  contactPhone?: SortingParameter | null | undefined,
  country?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  isForeignSchool?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  notes?: SortingParameter | null | undefined,
  region?: SortingParameter | null | undefined,
  street?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  website?: SortingParameter | null | undefined,
  zip?: SortingParameter | null | undefined    
};
		
export type SchoolSearchFieldEnum = "city" | "id" | "name";
		
export type SchoolSearchInputArgument = {
  fields?: SchoolSearchFieldEnum[] | undefined,
  term: String    
};
		
export type SchoolWhereInputArgument = {
  AND?: SchoolWhereInputArgument[] | undefined,
  NOT?: SchoolWhereInputArgument | null | undefined,
  OR?: SchoolWhereInputArgument[] | undefined,
  apartment?: StringWhereInputArgument | null | undefined,
  city?: StringWhereInputArgument | null | undefined,
  contactEmail?: StringWhereInputArgument | null | undefined,
  contactName?: StringWhereInputArgument | null | undefined,
  contactPhone?: StringWhereInputArgument | null | undefined,
  country?: StringWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  isForeignSchool?: BooleanWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  notes?: StringWhereInputArgument | null | undefined,
  participants?: ConferenceparticipantWhereInputArgument | null | undefined,
  region?: StringWhereInputArgument | null | undefined,
  street?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  waitingListEntries?: WaitinglistentryWhereInputArgument | null | undefined,
  website?: StringWhereInputArgument | null | undefined,
  zip?: StringWhereInputArgument | null | undefined    
};
		
export type Schoolsuggestion = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  dismissed: Boolean,
  id: ID,
  key: String,
  search_distance: Float | null,
  similarity: Float,
  updatedAt: DateTime,
  variants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SchoolsuggestionvariantOrderInputArgument | null | undefined,
    search?: SchoolsuggestionvariantSearchInputArgument | null | undefined,
    where?: SchoolsuggestionvariantWhereInputArgument | null | undefined
  }) => Schoolsuggestionvariant[]    
};
		
export type SchoolsuggestionOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  dismissed?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  key?: SortingParameter | null | undefined,
  similarity?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type SchoolsuggestionSearchFieldEnum = "conferenceId" | "id" | "key";
		
export type SchoolsuggestionSearchInputArgument = {
  fields?: SchoolsuggestionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type SchoolsuggestionWhereInputArgument = {
  AND?: SchoolsuggestionWhereInputArgument[] | undefined,
  NOT?: SchoolsuggestionWhereInputArgument | null | undefined,
  OR?: SchoolsuggestionWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  dismissed?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  key?: StringWhereInputArgument | null | undefined,
  similarity?: FloatWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  variants?: SchoolsuggestionvariantWhereInputArgument | null | undefined    
};
		
export type Schoolsuggestionvariant = {
  createdAt: DateTime,
  id: ID,
  school: (p?: {
    orderBy?: SchoolOrderInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School,
  schoolId: ID,
  search_distance: Float | null,
  suggestion: (p?: {
    orderBy?: SchoolsuggestionOrderInputArgument | null | undefined,
    where?: SchoolsuggestionWhereInputArgument | null | undefined
  }) => Schoolsuggestion,
  suggestionId: ID,
  sumParticipants: Int,
  updatedAt: DateTime    
};
		
export type SchoolsuggestionvariantOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  schoolId?: SortingParameter | null | undefined,
  suggestionId?: SortingParameter | null | undefined,
  sumParticipants?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type SchoolsuggestionvariantSearchFieldEnum = "id" | "schoolId" | "suggestionId";
		
export type SchoolsuggestionvariantSearchInputArgument = {
  fields?: SchoolsuggestionvariantSearchFieldEnum[] | undefined,
  term: String    
};
		
export type SchoolsuggestionvariantWhereInputArgument = {
  AND?: SchoolsuggestionvariantWhereInputArgument[] | undefined,
  NOT?: SchoolsuggestionvariantWhereInputArgument | null | undefined,
  OR?: SchoolsuggestionvariantWhereInputArgument[] | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  schoolId?: IDWhereInputArgument | null | undefined,
  suggestion?: SchoolsuggestionWhereInputArgument | null | undefined,
  suggestionId?: IDWhereInputArgument | null | undefined,
  sumParticipants?: IntWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Searchhistory = {
  conferenceId: ID,
  createdAt: DateTime,
  id: ID,
  label: String,
  originId: ID,
  resultId: ID,
  search_distance: Float | null,
  updatedAt: DateTime,
  userId: ID    
};
		
export type SearchhistoryOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  label?: SortingParameter | null | undefined,
  originId?: SortingParameter | null | undefined,
  resultId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type SearchhistorySearchFieldEnum = "conferenceId" | "id" | "label" | "originId" | "resultId" | "userId";
		
export type SearchhistorySearchInputArgument = {
  fields?: SearchhistorySearchFieldEnum[] | undefined,
  term: String    
};
		
export type SearchhistoryWhereInputArgument = {
  AND?: SearchhistoryWhereInputArgument[] | undefined,
  NOT?: SearchhistoryWhereInputArgument | null | undefined,
  OR?: SearchhistoryWhereInputArgument[] | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  label?: StringWhereInputArgument | null | undefined,
  originId?: IDWhereInputArgument | null | undefined,
  resultId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type SeatPlanningAssignedRole = {
  memberCount: Int,
  nationAlpha3Code: String | null,
  roleId: ID    
};
		
export type SeatPlanningAssignments = {
  committeeSeats: () => SeatPlanningCommitteeSeat[],
  roles: () => SeatPlanningAssignedRole[]    
};
		
export type SeatPlanningCommitteeSeat = {
  committeeId: ID,
  memberNames: String[],
  nationAlpha3Code: String    
};
		
export type SendPersonEmailResult = {
  error: String | null,
  sent: Boolean    
};
		
export type SightingDeck = {
  counts: () => SightingDeckCounts,
  current: () => SightingDeckEntry | null,
  entries: () => SightingDeckEntry[],
  index: Int,
  overallRated: Int,
  overallTotal: Int,
  start: Int,
  total: Int,
  unreviewedPastWindow: () => SightingDeckEntry | null    
};
		
export type SightingDeckCounts = {
  disqualified: Int,
  flagged: Int,
  rated: Int,
  unrated: Int    
};
		
export type SightingDeckEntry = {
  id: ID,
  kind: String,
  required: Boolean,
  school: String | null,
  size: Int,
  status: String    
};
		
export type SightingNameMatch = {
  id: ID    
};
		
export type SightingSchool = {
  applications: Int,
  city: String | null,
  people: Int,
  school: String,
  schoolId: ID | null    
};
		
export type SignedCode = {
  code: String    
};
		
export type SignedCodeKey = {
  kid: Int,
  publicKey: String    
};
		
export type Singleparticipant = {
  applicationBlockers: () => ApplicationBlocker[],
  applied: Boolean,
  appliedForRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    search?: ConferenceroleSearchInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole[],
  assignedRole: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  assignedRoleId: ID | null,
  assignmentReview: (p?: {
    orderBy?: AssignmentreviewOrderInputArgument | null | undefined,
    where?: AssignmentreviewWhereInputArgument | null | undefined
  }) => Assignmentreview | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceParticipantId: ID,
  createdAt: DateTime,
  experience: String | null,
  id: ID,
  motivation: String | null,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  school: (p?: {
    orderBy?: SchoolOrderInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School | null,
  search_distance: Float | null,
  supervisors: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    search?: ConferencesupervisorSearchInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor[],
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User    
};
		
export type SingleparticipantOrderInputArgument = {
  applied?: SortingParameter | null | undefined,
  assignedRoleId?: SortingParameter | null | undefined,
  conferenceParticipantId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  experience?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  motivation?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type SingleparticipantSearchFieldEnum = "assignedRoleId" | "conferenceParticipantId" | "experience" | "id" | "motivation";
		
export type SingleparticipantSearchInputArgument = {
  fields?: SingleparticipantSearchFieldEnum[] | undefined,
  term: String    
};
		
export type SingleparticipantWhereInputArgument = {
  AND?: SingleparticipantWhereInputArgument[] | undefined,
  NOT?: SingleparticipantWhereInputArgument | null | undefined,
  OR?: SingleparticipantWhereInputArgument[] | undefined,
  applied?: BooleanWhereInputArgument | null | undefined,
  appliedForRoles?: ConferenceroleWhereInputArgument | null | undefined,
  assignedRole?: ConferenceroleWhereInputArgument | null | undefined,
  assignedRoleId?: IDWhereInputArgument | null | undefined,
  assignmentReview?: AssignmentreviewWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  experience?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  motivation?: StringWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  supervisors?: ConferencesupervisorWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined    
};
		
export type SlackConnection = "CONNECTED" | "NOT_FOUND" | "UNAVAILABLE";
		
export type SlackWorkspaceInfo = {
  conferenceCount: Int | null,
  id: ID,
  name: String,
  slackTeamName: String    
};
		
export type SortingParameter = "asc" | "desc";
		
export type StatisticsResult = {
  addresses: () => StatisticsResultAddresses[],
  age: () => StatisticsResultAge,
  committeeFillRates: () => StatisticsResultCommitteeFillRate[],
  countdowns: () => StatisticsResultCountdowns,
  diet: () => StatisticsResultRegisteredParticipantDiet,
  documentProgress: () => StatisticsResultDocumentProgress[],
  documentsPaymentProgress: () => StatisticsResultDocumentsPaymentProgress,
  gender: () => StatisticsResultRegisteredParticipantGender,
  nationalityDistribution: () => StatisticsResultNationality[],
  paperStats: () => StatisticsResultPaperStats,
  paymentTransfers: () => StatisticsResultPaymentTransfers,
  postalShipments: () => StatisticsResultPostalShipments,
  refreshedAt: DateTime | null,
  registered: () => StatisticsResultRegistered,
  registrationTimeline: () => StatisticsResultRegistrationTimeline[],
  roleBased: () => StatisticsResultRoleBased,
  rolePopularity: () => StatisticsResultRolePopularity[],
  roleWishes: () => StatisticsResultRoleWishes[],
  schoolStats: () => StatisticsResultSchool[],
  supervisorStats: () => StatisticsResultSupervisorStats,
  waitingList: () => StatisticsResultWaitingList    
};
		
export type StatisticsResultAddresses = {
  atCountryCentre: Boolean | null,
  count: Int,
  country: String | null,
  lat: Float | null,
  lng: Float | null,
  zipPrefix: String | null    
};
		
export type StatisticsResultAge = {
  byCategory: () => StatisticsResultAgeCategoryStats[],
  byCommittee: () => StatisticsResultAgeCommitteeStats[],
  distribution: () => StatisticsResultAgeDistributionEntry[],
  overall: () => StatisticsResultAgeOverall    
};
		
export type StatisticsResultAgeCategoryBreakdown = {
  categoryId: String,
  count: Int    
};
		
export type StatisticsResultAgeCategoryStats = {
  average: Float | null,
  categoryId: String,
  categoryName: String,
  categoryType: StatisticsResultAgeCategoryType,
  count: Int    
};
		
export type StatisticsResultAgeCategoryType = "delegationMember" | "singleParticipant";
		
export type StatisticsResultAgeCommitteeStats = {
  abbreviation: String,
  average: Float | null,
  committeeId: String,
  committeeName: String,
  count: Int    
};
		
export type StatisticsResultAgeDistributionEntry = {
  age: Int,
  byCategory: () => StatisticsResultAgeCategoryBreakdown[],
  count: Int    
};
		
export type StatisticsResultAgeOverall = {
  average: Float | null,
  missingBirthdays: Int,
  total: Int    
};
		
export type StatisticsResultCommitteeFillRate = {
  abbreviation: String,
  assignedSeats: Int,
  committeeId: ID,
  fillPercentage: Int,
  name: String,
  totalSeats: Int    
};
		
export type StatisticsResultCountdowns = {
  daysUntilConference: Int,
  daysUntilEndRegistration: Int    
};
		
export type StatisticsResultDocumentDay = {
  date: Date,
  signed: Int    
};
		
export type StatisticsResultDocumentProgress = {
  asked: Int,
  awaitingGuardian: Int,
  complete: Int,
  documentId: String,
  inProgress: Int,
  open: Int,
  problem: Int,
  resign: Int,
  timeline: () => StatisticsResultDocumentDay[],
  title: String    
};
		
export type StatisticsResultDocumentsPaymentProgress = {
  bothComplete: Int,
  documentsDone: Int,
  documentsOnlyComplete: Int,
  documentsPending: Int,
  documentsPercentage: Int,
  documentsProblem: Int,
  maxParticipants: Int,
  neitherComplete: Int,
  paymentDone: Int,
  paymentOnlyComplete: Int,
  paymentPending: Int,
  paymentPercentage: Int,
  paymentProblem: Int    
};
		
export type StatisticsResultNationality = {
  count: Int,
  country: String    
};
		
export type StatisticsResultPaperStats = {
  byCommittee: () => StatisticsResultPapersByCommittee[],
  byStatus: () => StatisticsResultPapersByStatus,
  byType: () => StatisticsResultPapersByType,
  total: Int,
  withReviews: Int,
  withoutReviews: Int    
};
		
export type StatisticsResultPapersByCommittee = {
  abbreviation: String,
  committeeId: String,
  count: Int,
  name: String    
};
		
export type StatisticsResultPapersByStatus = {
  accepted: Int,
  changesRequested: Int,
  draft: Int,
  revised: Int,
  submitted: Int    
};
		
export type StatisticsResultPapersByType = {
  introductionPaper: Int,
  positionPaper: Int,
  workingPaper: Int    
};
		
export type StatisticsResultPaymentTransferDay = {
  date: Date,
  received: Float,
  reported: Float    
};
		
export type StatisticsResultPaymentTransfers = {
  inTransitAmount: Float,
  inTransitCount: Int,
  inTransitPeople: Int,
  medianTransferDays: Float | null,
  overdueAfterDays: Int,
  overdueAmount: Float,
  overdueCount: Int,
  receivedAmount: Float,
  timeline: () => StatisticsResultPaymentTransferDay[],
  transferDays: () => StatisticsResultTransitBucket[],
  unreportedAmount: Float,
  unreportedCount: Int    
};
		
export type StatisticsResultPostalShipmentDay = {
  arrived: Int,
  date: Date,
  sent: Int    
};
		
export type StatisticsResultPostalShipments = {
  arrived: Int,
  arrivedAfterReport: Int,
  arrivedWithoutReport: Int,
  expected: Int,
  inTransit: Int,
  lostAfterDays: Int,
  medianTransitDays: Float | null,
  notSent: Int,
  possiblyLost: Int,
  reportedBySupervisor: Int,
  timeline: () => StatisticsResultPostalShipmentDay[],
  transitDays: () => StatisticsResultTransitBucket[],
  waitingDays: () => StatisticsResultTransitBucket[]    
};
		
export type StatisticsResultRegistered = {
  applied: Int,
  delegationMembers: () => StatisticsResultRegisteredDelegationMembers,
  delegations: () => StatisticsResultRegisteredDelegations,
  notApplied: Int,
  singleParticipants: () => StatisticsResultRegisteredSingleParticipants,
  supervisors: Int,
  total: Int    
};
		
export type StatisticsResultRegisteredDelegationMembers = {
  applied: Int,
  notApplied: Int,
  total: Int    
};
		
export type StatisticsResultRegisteredDelegations = {
  applied: Int,
  notApplied: Int,
  total: Int    
};
		
export type StatisticsResultRegisteredParticipantDiet = {
  delegationMembers: () => StatisticsResultRegisteredParticipantDietVariations,
  singleParticipants: () => StatisticsResultRegisteredParticipantDietVariations,
  supervisors: () => StatisticsResultRegisteredParticipantDietVariations,
  teamMembers: () => StatisticsResultRegisteredParticipantDietVariations    
};
		
export type StatisticsResultRegisteredParticipantDietVariations = {
  omnivore: Int,
  vegan: Int,
  vegetarian: Int    
};
		
export type StatisticsResultRegisteredParticipantGender = {
  delegationMembers: () => StatisticsResultRegisteredParticipantGenderVariations,
  singleParticipants: () => StatisticsResultRegisteredParticipantGenderVariations,
  supervisors: () => StatisticsResultRegisteredParticipantGenderVariations,
  teamMembers: () => StatisticsResultRegisteredParticipantGenderVariations    
};
		
export type StatisticsResultRegisteredParticipantGenderVariations = {
  diverse: Int,
  female: Int,
  male: Int,
  noStatement: Int    
};
		
export type StatisticsResultRegisteredSingleParticipants = {
  applied: Int,
  byRole: () => StatisticsResultRegisteredSingleParticipantsByRole[],
  notApplied: Int,
  total: Int    
};
		
export type StatisticsResultRegisteredSingleParticipantsByRole = {
  applied: Int,
  icon: String | null,
  notApplied: Int,
  role: String,
  total: Int    
};
		
export type StatisticsResultRegistrationTimeline = {
  cumulativeDelegationMembers: Int,
  cumulativeDelegations: Int,
  cumulativeSingleParticipants: Int,
  cumulativeSupervisors: Int,
  date: Date    
};
		
export type StatisticsResultRoleBased = {
  delegationMembersWithCommittee: Int,
  delegationMembersWithRole: Int,
  delegationMembersWithoutCommittee: Int,
  delegationMembersWithoutRole: Int,
  delegationsWithAssignment: Int,
  delegationsWithoutAssignment: Int,
  singleParticipantsWithRole: Int,
  singleParticipantsWithoutRole: Int    
};
		
export type StatisticsResultRolePopularity = {
  abbreviation: String | null,
  applications: Int,
  firstChoice: Int,
  icon: String | null,
  kind: ConferencerolekindEnum,
  laterChoice: Int,
  name: String | null,
  nationAlpha2Code: String | null,
  nationAlpha3Code: String | null,
  roleId: ID,
  seats: Int,
  secondChoice: Int,
  thirdChoice: Int,
  weightedPopularity: Float    
};
		
export type StatisticsResultRoleWishRank = {
  count: Int,
  granted: Int,
  rank: Int    
};
		
export type StatisticsResultRoleWishes = {
  byRank: () => StatisticsResultRoleWishRank[],
  granted: Int,
  kind: ConferencerolekindEnum,
  name: String | null,
  nationAlpha3Code: String | null,
  roleId: ID,
  total: Int    
};
		
export type StatisticsResultSchool = {
  people: Int,
  school: String    
};
		
export type StatisticsResultSupervisorStats = {
  accepted: Int,
  acceptedAndNotPresent: Int,
  acceptedAndPresent: Int,
  doesNotPlanAttendance: Int,
  plansAttendance: Int,
  rejected: Int,
  rejectedAndNotPresent: Int,
  rejectedAndPresent: Int,
  total: Int    
};
		
export type StatisticsResultTransitBucket = {
  bucket: String,
  count: Int    
};
		
export type StatisticsResultWaitingList = {
  assigned: Int,
  hidden: Int,
  total: Int,
  unassigned: Int,
  visible: Int    
};
		
export type StatsFilter = "ALL" | "APPLIED" | "APPLIED_WITHOUT_ROLE" | "APPLIED_WITH_ROLE" | "NOT_APPLIED";
		
export type Storedfile = {
  announcementAttachmentOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AnnouncementattachmentOrderInputArgument | null | undefined,
    search?: AnnouncementattachmentSearchInputArgument | null | undefined,
    where?: AnnouncementattachmentWhereInputArgument | null | undefined
  }) => Announcementattachment[],
  certificateOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference[],
  createdAt: DateTime,
  emblemOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference[],
  fileName: String | null,
  guidePageFileOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuidepagefileOrderInputArgument | null | undefined,
    search?: GuidepagefileSearchInputArgument | null | undefined,
    where?: GuidepagefileWhereInputArgument | null | undefined
  }) => Guidepagefile[],
  id: ID,
  imageOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference[],
  key: String,
  logoOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference[],
  mimeType: String,
  postalScanOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PostalscanOrderInputArgument | null | undefined,
    search?: PostalscanSearchInputArgument | null | undefined,
    where?: PostalscanWhereInputArgument | null | undefined
  }) => Postalscan[],
  purpose: String,
  resolutionOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined,
    where?: ResolutionWhereInputArgument | null | undefined
  }) => Resolution[],
  search_distance: Float | null,
  signatureImageOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    search?: DocumentsignatureSearchInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature[],
  signaturePdfOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DocumentsignatureOrderInputArgument | null | undefined,
    search?: DocumentsignatureSearchInputArgument | null | undefined,
    where?: DocumentsignatureWhereInputArgument | null | undefined
  }) => Documentsignature[],
  sitePlanOf: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined,
    where?: PlaceWhereInputArgument | null | undefined
  }) => Place[],
  size: Int,
  updatedAt: DateTime,
  uploadUrl: String | null,
  uploadedById: ID | null,
  url: String    
};
		
export type StoredfileOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  fileName?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  key?: SortingParameter | null | undefined,
  mimeType?: SortingParameter | null | undefined,
  purpose?: SortingParameter | null | undefined,
  size?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  uploadedById?: SortingParameter | null | undefined    
};
		
export type StoredfileWhereInputArgument = {
  AND?: StoredfileWhereInputArgument[] | undefined,
  NOT?: StoredfileWhereInputArgument | null | undefined,
  OR?: StoredfileWhereInputArgument[] | undefined,
  announcementAttachmentOf?: AnnouncementattachmentWhereInputArgument | null | undefined,
  certificateOf?: ConferenceWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  emblemOf?: ConferenceWhereInputArgument | null | undefined,
  fileName?: StringWhereInputArgument | null | undefined,
  guidePageFileOf?: GuidepagefileWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  imageOf?: ConferenceWhereInputArgument | null | undefined,
  key?: StringWhereInputArgument | null | undefined,
  logoOf?: ConferenceWhereInputArgument | null | undefined,
  mimeType?: StringWhereInputArgument | null | undefined,
  postalScanOf?: PostalscanWhereInputArgument | null | undefined,
  purpose?: StringWhereInputArgument | null | undefined,
  resolutionOf?: ResolutionWhereInputArgument | null | undefined,
  signatureImageOf?: DocumentsignatureWhereInputArgument | null | undefined,
  signaturePdfOf?: DocumentsignatureWhereInputArgument | null | undefined,
  sitePlanOf?: PlaceWhereInputArgument | null | undefined,
  size?: IntWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  uploadedById?: IDWhereInputArgument | null | undefined    
};
		
export type String = string;
		
export type StringArrayWhereInputArgument = {
  AND?: StringArrayWhereInputArgument[] | undefined,
  NOT?: StringArrayWhereInputArgument | null | undefined,
  OR?: StringArrayWhereInputArgument[] | undefined,
  arrayContained?: String[] | undefined,
  arrayContains?: String[] | undefined,
  arrayOverlaps?: String[] | undefined,
  eq?: String[] | undefined,
  in?: String[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  ne?: String[] | undefined,
  notIn?: String[] | undefined    
};
		
export type StringWhereInputArgument = {
  AND?: StringWhereInputArgument[] | undefined,
  NOT?: StringWhereInputArgument | null | undefined,
  OR?: StringWhereInputArgument[] | undefined,
  arrayContained?: String[] | undefined,
  arrayContains?: String[] | undefined,
  arrayOverlaps?: String[] | undefined,
  eq?: String | null | undefined,
  gt?: String | null | undefined,
  gte?: String | null | undefined,
  ilike?: String | null | undefined,
  in?: String[] | undefined,
  isNotNull?: Boolean | null | undefined,
  isNull?: Boolean | null | undefined,
  like?: String | null | undefined,
  lt?: String | null | undefined,
  lte?: String | null | undefined,
  ne?: String | null | undefined,
  notIlike?: String | null | undefined,
  notIn?: String[] | undefined,
  notLike?: String | null | undefined    
};
		
export type Subscription = {
  accountAction: (p: {
    id: ID
  }) => Accountaction,
  accountActions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AccountactionOrderInputArgument | null | undefined,
    search?: AccountactionSearchInputArgument | null | undefined,
    where?: AccountactionWhereInputArgument | null | undefined
  }) => Accountaction[],
  announcement: (p: {
    id: ID
  }) => Announcement,
  announcementFeed: (p: {
    conferenceId: ID
  }) => AnnouncementFeedItem[],
  announcements: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AnnouncementOrderInputArgument | null | undefined,
    search?: AnnouncementSearchInputArgument | null | undefined,
    where?: AnnouncementWhereInputArgument | null | undefined
  }) => Announcement[],
  assignmentReview: (p: {
    id: ID
  }) => Assignmentreview,
  assignmentReviews: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentreviewOrderInputArgument | null | undefined,
    search?: AssignmentreviewSearchInputArgument | null | undefined,
    where?: AssignmentreviewWhereInputArgument | null | undefined
  }) => Assignmentreview[],
  assignmentReviewsCount: (p?: {
    where?: AssignmentreviewWhereInputArgument | null | undefined
  }) => Int,
  assignmentSingleRole: (p: {
    id: ID
  }) => Assignmentsinglerole,
  assignmentSingleRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentsingleroleOrderInputArgument | null | undefined,
    search?: AssignmentsingleroleSearchInputArgument | null | undefined,
    where?: AssignmentsingleroleWhereInputArgument | null | undefined
  }) => Assignmentsinglerole[],
  assignmentUnit: (p: {
    id: ID
  }) => Assignmentunit,
  assignmentUnits: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentunitOrderInputArgument | null | undefined,
    search?: AssignmentunitSearchInputArgument | null | undefined,
    where?: AssignmentunitWhereInputArgument | null | undefined
  }) => Assignmentunit[],
  assignmentWeight: (p: {
    id: ID
  }) => Assignmentweights,
  assignmentWeights: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AssignmentweightsOrderInputArgument | null | undefined,
    search?: AssignmentweightsSearchInputArgument | null | undefined,
    where?: AssignmentweightsWhereInputArgument | null | undefined
  }) => Assignmentweights[],
  attendanceEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendanceentryOrderInputArgument | null | undefined,
    search?: AttendanceentrySearchInputArgument | null | undefined,
    where?: AttendanceentryWhereInputArgument | null | undefined
  }) => Attendanceentry[],
  attendanceEntry: (p: {
    id: ID
  }) => Attendanceentry,
  attendanceSession: (p: {
    id: ID
  }) => Attendancesession,
  attendanceSessions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendancesessionOrderInputArgument | null | undefined,
    search?: AttendancesessionSearchInputArgument | null | undefined,
    where?: AttendancesessionWhereInputArgument | null | undefined
  }) => Attendancesession[],
  bankTransfer: (p: {
    id: ID
  }) => Banktransfer,
  bankTransfers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: BanktransferOrderInputArgument | null | undefined,
    search?: BanktransferSearchInputArgument | null | undefined,
    where?: BanktransferWhereInputArgument | null | undefined
  }) => Banktransfer[],
  bankTransfersCount: (p?: {
    where?: BanktransferWhereInputArgument | null | undefined
  }) => Int,
  calendarDay: (p: {
    id: ID
  }) => Calendarday,
  calendarDays: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendardayOrderInputArgument | null | undefined,
    search?: CalendardaySearchInputArgument | null | undefined,
    where?: CalendardayWhereInputArgument | null | undefined
  }) => Calendarday[],
  calendarEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendarentryOrderInputArgument | null | undefined,
    search?: CalendarentrySearchInputArgument | null | undefined,
    where?: CalendarentryWhereInputArgument | null | undefined
  }) => Calendarentry[],
  calendarEntry: (p: {
    id: ID
  }) => Calendarentry,
  calendarTrack: (p: {
    id: ID
  }) => Calendartrack,
  calendarTracks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendartrackOrderInputArgument | null | undefined,
    search?: CalendartrackSearchInputArgument | null | undefined,
    where?: CalendartrackWhereInputArgument | null | undefined
  }) => Calendartrack[],
  chat: (p: {
    id: ID
  }) => Chat,
  chatMessage: (p: {
    id: ID
  }) => Chatmessage,
  chatMessages: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatmessageOrderInputArgument | null | undefined,
    search?: ChatmessageSearchInputArgument | null | undefined,
    where?: ChatmessageWhereInputArgument | null | undefined
  }) => Chatmessage[],
  chatReport: (p: {
    id: ID
  }) => Chatreport,
  chatReports: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatreportOrderInputArgument | null | undefined,
    search?: ChatreportSearchInputArgument | null | undefined,
    where?: ChatreportWhereInputArgument | null | undefined
  }) => Chatreport[],
  chats: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ChatOrderInputArgument | null | undefined,
    search?: ChatSearchInputArgument | null | undefined,
    where?: ChatWhereInputArgument | null | undefined
  }) => Chat[],
  committee: (p: {
    id: ID
  }) => Committee,
  committeeAgendaItem: (p: {
    id: ID
  }) => Committeeagendaitem,
  committeeAgendaItems: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeagendaitemOrderInputArgument | null | undefined,
    search?: CommitteeagendaitemSearchInputArgument | null | undefined,
    where?: CommitteeagendaitemWhereInputArgument | null | undefined
  }) => Committeeagendaitem[],
  committees: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    search?: CommitteeSearchInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee[],
  conference: (p: {
    id: ID
  }) => Conference,
  conferenceDocuments: (p: {
    conferenceId: ID
  }) => Conferencedocument[],
  conferenceEmailFooter: (p: {
    id: ID
  }) => Conferenceemailfooter,
  conferenceEmailFooters: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceemailfooterOrderInputArgument | null | undefined,
    search?: ConferenceemailfooterSearchInputArgument | null | undefined,
    where?: ConferenceemailfooterWhereInputArgument | null | undefined
  }) => Conferenceemailfooter[],
  conferenceEmailSetting: (p: {
    id: ID
  }) => Conferenceemailsetting,
  conferenceEmailSettings: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceemailsettingOrderInputArgument | null | undefined,
    search?: ConferenceemailsettingSearchInputArgument | null | undefined,
    where?: ConferenceemailsettingWhereInputArgument | null | undefined
  }) => Conferenceemailsetting[],
  conferenceEmailText: (p: {
    id: ID
  }) => Conferenceemailtext,
  conferenceEmailTexts: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceemailtextOrderInputArgument | null | undefined,
    search?: ConferenceemailtextSearchInputArgument | null | undefined,
    where?: ConferenceemailtextWhereInputArgument | null | undefined
  }) => Conferenceemailtext[],
  conferenceFeatureContent: (p: {
    conferenceId: ID
  }) => ConferenceFeatureContent,
  conferenceParticipant: (p: {
    id: ID
  }) => Conferenceparticipant,
  conferenceParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    search?: ConferenceparticipantSearchInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant[],
  conferenceRole: (p: {
    id: ID
  }) => Conferencerole,
  conferenceRoles: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    search?: ConferenceroleSearchInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole[],
  conferenceSeriesList: () => Conferenceseries[],
  conferenceSlackWorkspace: (p: {
    conferenceId: ID
  }) => SlackWorkspaceInfo | null,
  conferenceSupervisor: (p: {
    id: ID
  }) => Conferencesupervisor,
  conferenceSupervisors: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    search?: ConferencesupervisorSearchInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor[],
  conferences: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    search?: ConferenceSearchInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference[],
  delegation: (p: {
    id: ID
  }) => Delegation,
  delegationMember: (p: {
    id: ID
  }) => Delegationmember,
  delegationMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    search?: DelegationmemberSearchInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember[],
  delegations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationOrderInputArgument | null | undefined,
    search?: DelegationSearchInputArgument | null | undefined,
    where?: DelegationWhereInputArgument | null | undefined
  }) => Delegation[],
  delegationsCount: (p?: {
    where?: DelegationWhereInputArgument | null | undefined
  }) => Int,
  documentStatuses: (p: {
    conferenceId: ID,
    participantIds?: ID[] | null | undefined
  }) => DocumentStatusEntry[],
  documentTemplates: () => Documenttemplate[],
  documentTodo: (p: {
    conferenceId: ID
  }) => DocumentTodo,
  emailLog: (p: {
    id: ID
  }) => Emaillog,
  emailLogs: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: EmaillogOrderInputArgument | null | undefined,
    search?: EmaillogSearchInputArgument | null | undefined,
    where?: EmaillogWhereInputArgument | null | undefined
  }) => Emaillog[],
  guideLibrary: (p: {
    conferenceId: ID
  }) => Guidepage[],
  guideOutlineOf: (p: {
    conferenceId: ID
  }) => Guideoutline | null,
  guidePage: (p: {
    id: ID
  }) => Guidepage,
  guidePages: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: GuidepageOrderInputArgument | null | undefined,
    search?: GuidepageSearchInputArgument | null | undefined,
    where?: GuidepageWhereInputArgument | null | undefined
  }) => Guidepage[],
  guideReaderPage: (p: {
    committeeId?: ID | null | undefined,
    conferenceId: ID,
    draft?: Boolean | null | undefined,
    entryKey?: String | null | undefined,
    pageId: ID,
    previewAs?: GuidePreviewAudience | null | undefined,
    roleId?: ID | null | undefined
  }) => GuideReaderPage | null,
  instanceLink: (p: {
    id: ID
  }) => Instancelink,
  instanceLinks: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: InstancelinkOrderInputArgument | null | undefined,
    search?: InstancelinkSearchInputArgument | null | undefined,
    where?: InstancelinkWhereInputArgument | null | undefined
  }) => Instancelink[],
  kioskSession: (p: {
    id: ID
  }) => Kiosksession,
  kioskSessions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: KiosksessionOrderInputArgument | null | undefined,
    search?: KiosksessionSearchInputArgument | null | undefined,
    where?: KiosksessionWhereInputArgument | null | undefined
  }) => Kiosksession[],
  mcpAuditEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: McpauditentryOrderInputArgument | null | undefined,
    search?: McpauditentrySearchInputArgument | null | undefined,
    where?: McpauditentryWhereInputArgument | null | undefined
  }) => Mcpauditentry[],
  mcpAuditEntry: (p: {
    id: ID
  }) => Mcpauditentry,
  myAiAssistantConferences: () => AiAssistantConference[],
  myDocumentSituation: (p: {
    conferenceId: ID
  }) => DocumentSituation,
  myFollowableAgendaItems: (p: {
    conferenceId: ID
  }) => FollowableAgendaItem[],
  myGuide: (p: {
    committeeId?: ID | null | undefined,
    conferenceId: ID,
    draft?: Boolean | null | undefined,
    previewAs?: GuidePreviewAudience | null | undefined,
    roleId?: ID | null | undefined
  }) => GuideView | null,
  myNotificationSchedule: () => NotificationSchedule,
  myNotificationSettings: () => ConferenceNotificationSettings[],
  myNotificationWebhooks: () => NotificationWebhook[],
  myPaperReviewDraft: (p: {
    paperId: ID
  }) => Paperreviewdraft | null,
  myPaperReviewDrafts: (p: {
    conferenceId: ID
  }) => Paperreviewdraft[],
  myScanners: () => MyScanners,
  nation: (p: {
    id: ID
  }) => Nation,
  nations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: NationOrderInputArgument | null | undefined,
    search?: NationSearchInputArgument | null | undefined,
    where?: NationWhereInputArgument | null | undefined
  }) => Nation[],
  paper: (p: {
    id: ID
  }) => Paper,
  papers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    search?: PaperSearchInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper[],
  papersCount: (p?: {
    where?: PaperWhereInputArgument | null | undefined
  }) => Int,
  paymentTransaction: (p: {
    id: ID
  }) => Paymenttransaction,
  paymentTransactions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaymenttransactionOrderInputArgument | null | undefined,
    search?: PaymenttransactionSearchInputArgument | null | undefined,
    where?: PaymenttransactionWhereInputArgument | null | undefined
  }) => Paymenttransaction[],
  personalDataExports: (p: {
    userId: ID
  }) => PersonalDataExport[],
  place: (p: {
    id: ID
  }) => Place,
  places: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PlaceOrderInputArgument | null | undefined,
    search?: PlaceSearchInputArgument | null | undefined,
    where?: PlaceWhereInputArgument | null | undefined
  }) => Place[],
  possibleDuplicate: (p: {
    id: ID
  }) => Possibleduplicate,
  possibleDuplicates: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PossibleduplicateOrderInputArgument | null | undefined,
    search?: PossibleduplicateSearchInputArgument | null | undefined,
    where?: PossibleduplicateWhereInputArgument | null | undefined
  }) => Possibleduplicate[],
  postalScan: (p: {
    id: ID
  }) => Postalscan,
  postalScans: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PostalscanOrderInputArgument | null | undefined,
    search?: PostalscanSearchInputArgument | null | undefined,
    where?: PostalscanWhereInputArgument | null | undefined
  }) => Postalscan[],
  resolution: (p: {
    id: ID
  }) => Resolution,
  resolutions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ResolutionOrderInputArgument | null | undefined,
    search?: ResolutionSearchInputArgument | null | undefined,
    where?: ResolutionWhereInputArgument | null | undefined
  }) => Resolution[],
  reviewerSnippet: (p: {
    id: ID
  }) => Reviewersnippet,
  reviewerSnippets: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ReviewersnippetOrderInputArgument | null | undefined,
    search?: ReviewersnippetSearchInputArgument | null | undefined,
    where?: ReviewersnippetWhereInputArgument | null | undefined
  }) => Reviewersnippet[],
  roleApplication: (p: {
    id: ID
  }) => Roleapplication,
  roleApplications: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: RoleapplicationOrderInputArgument | null | undefined,
    search?: RoleapplicationSearchInputArgument | null | undefined,
    where?: RoleapplicationWhereInputArgument | null | undefined
  }) => Roleapplication[],
  school: (p: {
    id: ID
  }) => School,
  schoolSuggestion: (p: {
    id: ID
  }) => Schoolsuggestion,
  schoolSuggestions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SchoolsuggestionOrderInputArgument | null | undefined,
    search?: SchoolsuggestionSearchInputArgument | null | undefined,
    where?: SchoolsuggestionWhereInputArgument | null | undefined
  }) => Schoolsuggestion[],
  schools: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SchoolOrderInputArgument | null | undefined,
    search?: SchoolSearchInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School[],
  searchHistories: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SearchhistoryOrderInputArgument | null | undefined,
    search?: SearchhistorySearchInputArgument | null | undefined,
    where?: SearchhistoryWhereInputArgument | null | undefined
  }) => Searchhistory[],
  searchHistory: (p: {
    id: ID
  }) => Searchhistory,
  singleParticipant: (p: {
    id: ID
  }) => Singleparticipant,
  singleParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    search?: SingleparticipantSearchInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant[],
  slackWorkspaces: (p?: {
    conferenceId?: ID | null | undefined
  }) => SlackWorkspaceInfo[],
  surveyAnswer: (p: {
    id: ID
  }) => Surveyanswer,
  surveyAnswers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyanswerOrderInputArgument | null | undefined,
    search?: SurveyanswerSearchInputArgument | null | undefined,
    where?: SurveyanswerWhereInputArgument | null | undefined
  }) => Surveyanswer[],
  surveyOption: (p: {
    id: ID
  }) => Surveyoption,
  surveyOptions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyoptionOrderInputArgument | null | undefined,
    search?: SurveyoptionSearchInputArgument | null | undefined,
    where?: SurveyoptionWhereInputArgument | null | undefined
  }) => Surveyoption[],
  surveyQuestion: (p: {
    id: ID
  }) => Surveyquestion,
  surveyQuestions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyquestionOrderInputArgument | null | undefined,
    search?: SurveyquestionSearchInputArgument | null | undefined,
    where?: SurveyquestionWhereInputArgument | null | undefined
  }) => Surveyquestion[],
  tableView: (p: {
    id: ID
  }) => Tableview,
  tableViewDefault: (p: {
    id: ID
  }) => Tableviewdefault,
  tableViewDefaults: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TableviewdefaultOrderInputArgument | null | undefined,
    search?: TableviewdefaultSearchInputArgument | null | undefined,
    where?: TableviewdefaultWhereInputArgument | null | undefined
  }) => Tableviewdefault[],
  tableViews: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TableviewOrderInputArgument | null | undefined,
    search?: TableviewSearchInputArgument | null | undefined,
    where?: TableviewWhereInputArgument | null | undefined
  }) => Tableview[],
  teamFunction: (p: {
    id: ID
  }) => Teamfunction,
  teamFunctions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeamfunctionOrderInputArgument | null | undefined,
    search?: TeamfunctionSearchInputArgument | null | undefined,
    where?: TeamfunctionWhereInputArgument | null | undefined
  }) => Teamfunction[],
  teamMember: (p: {
    id: ID
  }) => Teammember,
  teamMemberInvitation: (p: {
    id: ID
  }) => Teammemberinvitation,
  teamMemberInvitations: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberinvitationOrderInputArgument | null | undefined,
    search?: TeammemberinvitationSearchInputArgument | null | undefined,
    where?: TeammemberinvitationWhereInputArgument | null | undefined
  }) => Teammemberinvitation[],
  teamMembers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberOrderInputArgument | null | undefined,
    search?: TeammemberSearchInputArgument | null | undefined,
    where?: TeammemberWhereInputArgument | null | undefined
  }) => Teammember[],
  teamMembersCount: (p?: {
    where?: TeammemberWhereInputArgument | null | undefined
  }) => Int,
  user: (p: {
    id: ID
  }) => User,
  users: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: UserOrderInputArgument | null | undefined,
    search?: UserSearchInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User[],
  waitingListEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: WaitinglistentryOrderInputArgument | null | undefined,
    search?: WaitinglistentrySearchInputArgument | null | undefined,
    where?: WaitinglistentryWhereInputArgument | null | undefined
  }) => Waitinglistentry[],
  waitingListEntriesCount: (p?: {
    where?: WaitinglistentryWhereInputArgument | null | undefined
  }) => Int,
  waitingListEntry: (p: {
    id: ID
  }) => Waitinglistentry    
};
		
export type Surveyanswer = {
  conferenceParticipantId: ID,
  createdAt: DateTime,
  id: ID,
  option: (p?: {
    orderBy?: SurveyoptionOrderInputArgument | null | undefined,
    where?: SurveyoptionWhereInputArgument | null | undefined
  }) => Surveyoption,
  optionId: ID,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  question: (p?: {
    orderBy?: SurveyquestionOrderInputArgument | null | undefined,
    where?: SurveyquestionWhereInputArgument | null | undefined
  }) => Surveyquestion,
  questionId: ID,
  search_distance: Float | null,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User    
};
		
export type SurveyanswerOrderInputArgument = {
  conferenceParticipantId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  optionId?: SortingParameter | null | undefined,
  questionId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type SurveyanswerSearchFieldEnum = "conferenceParticipantId" | "id" | "optionId" | "questionId";
		
export type SurveyanswerSearchInputArgument = {
  fields?: SurveyanswerSearchFieldEnum[] | undefined,
  term: String    
};
		
export type SurveyanswerWhereInputArgument = {
  AND?: SurveyanswerWhereInputArgument[] | undefined,
  NOT?: SurveyanswerWhereInputArgument | null | undefined,
  OR?: SurveyanswerWhereInputArgument[] | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  option?: SurveyoptionWhereInputArgument | null | undefined,
  optionId?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  question?: SurveyquestionWhereInputArgument | null | undefined,
  questionId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined    
};
		
export type Surveyoption = {
  attendanceSessions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendancesessionOrderInputArgument | null | undefined,
    search?: AttendancesessionSearchInputArgument | null | undefined,
    where?: AttendancesessionWhereInputArgument | null | undefined
  }) => Attendancesession[],
  calendarEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: CalendarentryOrderInputArgument | null | undefined,
    search?: CalendarentrySearchInputArgument | null | undefined,
    where?: CalendarentryWhereInputArgument | null | undefined
  }) => Calendarentry[],
  countSurveyAnswers: Int,
  createdAt: DateTime,
  description: String,
  id: ID,
  question: (p?: {
    orderBy?: SurveyquestionOrderInputArgument | null | undefined,
    where?: SurveyquestionWhereInputArgument | null | undefined
  }) => Surveyquestion,
  questionId: ID,
  search_distance: Float | null,
  surveyAnswers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyanswerOrderInputArgument | null | undefined,
    search?: SurveyanswerSearchInputArgument | null | undefined,
    where?: SurveyanswerWhereInputArgument | null | undefined
  }) => Surveyanswer[],
  title: String,
  updatedAt: DateTime,
  upperLimit: Int    
};
		
export type SurveyoptionOrderInputArgument = {
  createdAt?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  questionId?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  upperLimit?: SortingParameter | null | undefined    
};
		
export type SurveyoptionSearchFieldEnum = "description" | "id" | "questionId" | "title";
		
export type SurveyoptionSearchInputArgument = {
  fields?: SurveyoptionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type SurveyoptionWhereInputArgument = {
  AND?: SurveyoptionWhereInputArgument[] | undefined,
  NOT?: SurveyoptionWhereInputArgument | null | undefined,
  OR?: SurveyoptionWhereInputArgument[] | undefined,
  attendanceSessions?: AttendancesessionWhereInputArgument | null | undefined,
  calendarEntries?: CalendarentryWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  question?: SurveyquestionWhereInputArgument | null | undefined,
  questionId?: IDWhereInputArgument | null | undefined,
  surveyAnswers?: SurveyanswerWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  upperLimit?: IntWhereInputArgument | null | undefined    
};
		
export type Surveyquestion = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  deadline: DateTime,
  description: String,
  draft: Boolean,
  hidden: Boolean,
  id: ID,
  options: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyoptionOrderInputArgument | null | undefined,
    search?: SurveyoptionSearchInputArgument | null | undefined,
    where?: SurveyoptionWhereInputArgument | null | undefined
  }) => Surveyoption[],
  search_distance: Float | null,
  showSelectionOnDashboard: Boolean,
  surveyAnswers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyanswerOrderInputArgument | null | undefined,
    search?: SurveyanswerSearchInputArgument | null | undefined,
    where?: SurveyanswerWhereInputArgument | null | undefined
  }) => Surveyanswer[],
  title: String,
  unansweredCount: Int | null,
  updatedAt: DateTime    
};
		
export type SurveyquestionOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  deadline?: SortingParameter | null | undefined,
  description?: SortingParameter | null | undefined,
  draft?: SortingParameter | null | undefined,
  hidden?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  showSelectionOnDashboard?: SortingParameter | null | undefined,
  title?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type SurveyquestionSearchFieldEnum = "conferenceId" | "description" | "id" | "title";
		
export type SurveyquestionSearchInputArgument = {
  fields?: SurveyquestionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type SurveyquestionWhereInputArgument = {
  AND?: SurveyquestionWhereInputArgument[] | undefined,
  NOT?: SurveyquestionWhereInputArgument | null | undefined,
  OR?: SurveyquestionWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  deadline?: DateTimeWhereInputArgument | null | undefined,
  description?: StringWhereInputArgument | null | undefined,
  draft?: BooleanWhereInputArgument | null | undefined,
  hidden?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  options?: SurveyoptionWhereInputArgument | null | undefined,
  showSelectionOnDashboard?: BooleanWhereInputArgument | null | undefined,
  surveyAnswers?: SurveyanswerWhereInputArgument | null | undefined,
  title?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Tableview = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference | null,
  conferenceId: ID | null,
  createdAt: DateTime,
  createdById: ID | null,
  id: ID,
  isDefault: Boolean,
  name: String,
  owner: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  ownerUserId: ID | null,
  search_distance: Float | null,
  shared: Boolean,
  state: JSON,
  tableKey: String,
  updatedAt: DateTime    
};
		
export type TableviewOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  createdById?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  isDefault?: SortingParameter | null | undefined,
  name?: SortingParameter | null | undefined,
  ownerUserId?: SortingParameter | null | undefined,
  shared?: SortingParameter | null | undefined,
  state?: SortingParameter | null | undefined,
  tableKey?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type TableviewSearchFieldEnum = "conferenceId" | "createdById" | "id" | "name" | "ownerUserId" | "tableKey";
		
export type TableviewSearchInputArgument = {
  fields?: TableviewSearchFieldEnum[] | undefined,
  term: String    
};
		
export type TableviewWhereInputArgument = {
  AND?: TableviewWhereInputArgument[] | undefined,
  NOT?: TableviewWhereInputArgument | null | undefined,
  OR?: TableviewWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  createdById?: IDWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  isDefault?: BooleanWhereInputArgument | null | undefined,
  name?: StringWhereInputArgument | null | undefined,
  owner?: UserWhereInputArgument | null | undefined,
  ownerUserId?: IDWhereInputArgument | null | undefined,
  shared?: BooleanWhereInputArgument | null | undefined,
  state?: JSONWhereInputArgument | null | undefined,
  tableKey?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type Tableviewdefault = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  id: ID,
  search_distance: Float | null,
  tableKey: String,
  updatedAt: DateTime,
  userId: ID,
  view: (p?: {
    orderBy?: TableviewOrderInputArgument | null | undefined,
    where?: TableviewWhereInputArgument | null | undefined
  }) => Tableview,
  viewId: ID    
};
		
export type TableviewdefaultOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  tableKey?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined,
  viewId?: SortingParameter | null | undefined    
};
		
export type TableviewdefaultSearchFieldEnum = "conferenceId" | "id" | "tableKey" | "userId" | "viewId";
		
export type TableviewdefaultSearchInputArgument = {
  fields?: TableviewdefaultSearchFieldEnum[] | undefined,
  term: String    
};
		
export type TableviewdefaultWhereInputArgument = {
  AND?: TableviewdefaultWhereInputArgument[] | undefined,
  NOT?: TableviewdefaultWhereInputArgument | null | undefined,
  OR?: TableviewdefaultWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  tableKey?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined,
  view?: TableviewWhereInputArgument | null | undefined,
  viewId?: IDWhereInputArgument | null | undefined    
};
		
export type TeamInvitationEmailStatus = "ALREADY_MEMBER" | "EXISTS" | "NEW_USER" | "PENDING_INVITATION";
		
export type TeamKickoffCounts = {
  failed: Int,
  mailed: Int,
  onSlack: Int    
};
		
export type Teamfunction = {
  committee: (p?: {
    orderBy?: CommitteeOrderInputArgument | null | undefined,
    where?: CommitteeWhereInputArgument | null | undefined
  }) => Committee | null,
  committeeId: ID | null,
  createdAt: DateTime,
  id: ID,
  kind: TeamfunctionkindEnum,
  role: (p?: {
    orderBy?: ConferenceroleOrderInputArgument | null | undefined,
    where?: ConferenceroleWhereInputArgument | null | undefined
  }) => Conferencerole | null,
  roleId: ID | null,
  search_distance: Float | null,
  teamMember: (p?: {
    orderBy?: TeammemberOrderInputArgument | null | undefined,
    where?: TeammemberWhereInputArgument | null | undefined
  }) => Teammember,
  teamMemberId: ID,
  updatedAt: DateTime    
};
		
export type TeamfunctionOrderInputArgument = {
  committeeId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  kind?: SortingParameter | null | undefined,
  roleId?: SortingParameter | null | undefined,
  teamMemberId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type TeamfunctionSearchFieldEnum = "committeeId" | "id" | "roleId" | "teamMemberId";
		
export type TeamfunctionSearchInputArgument = {
  fields?: TeamfunctionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type TeamfunctionWhereInputArgument = {
  AND?: TeamfunctionWhereInputArgument[] | undefined,
  NOT?: TeamfunctionWhereInputArgument | null | undefined,
  OR?: TeamfunctionWhereInputArgument[] | undefined,
  committee?: CommitteeWhereInputArgument | null | undefined,
  committeeId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  kind?: TeamfunctionkindEnum | null | undefined,
  role?: ConferenceroleWhereInputArgument | null | undefined,
  roleId?: IDWhereInputArgument | null | undefined,
  teamMember?: TeammemberWhereInputArgument | null | undefined,
  teamMemberId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type TeamfunctionkindEnum = "CHAIR" | "CONSULTANT" | "ROLE_SUPPORT" | "TRUSTED_PERSON";
		
export type Teammember = {
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  functions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeamfunctionOrderInputArgument | null | undefined,
    search?: TeamfunctionSearchInputArgument | null | undefined,
    where?: TeamfunctionWhereInputArgument | null | undefined
  }) => Teamfunction[],
  id: ID,
  role: TeamroleEnum,
  search_distance: Float | null,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  userId: ID    
};
		
export type TeammemberOrderInputArgument = {
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  role?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type TeammemberSearchFieldEnum = "conferenceId" | "id" | "userId";
		
export type TeammemberSearchInputArgument = {
  fields?: TeammemberSearchFieldEnum[] | undefined,
  term: String    
};
		
export type TeammemberWhereInputArgument = {
  AND?: TeammemberWhereInputArgument[] | undefined,
  NOT?: TeammemberWhereInputArgument | null | undefined,
  OR?: TeammemberWhereInputArgument[] | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  functions?: TeamfunctionWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  role?: TeamroleEnum | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type Teammemberinvitation = {
  acceptedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User | null,
  acceptedById: ID | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  email: String,
  expiresAt: DateTime,
  id: ID,
  invitedBy: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  invitedById: ID,
  revokedAt: DateTime | null,
  role: TeamroleEnum,
  search_distance: Float | null,
  token: String,
  updatedAt: DateTime,
  usedAt: DateTime | null,
  userExists: Boolean    
};
		
export type TeammemberinvitationOrderInputArgument = {
  acceptedById?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  email?: SortingParameter | null | undefined,
  expiresAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  invitedById?: SortingParameter | null | undefined,
  revokedAt?: SortingParameter | null | undefined,
  role?: SortingParameter | null | undefined,
  token?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  usedAt?: SortingParameter | null | undefined    
};
		
export type TeammemberinvitationSearchFieldEnum = "acceptedById" | "conferenceId" | "email" | "id" | "invitedById" | "token";
		
export type TeammemberinvitationSearchInputArgument = {
  fields?: TeammemberinvitationSearchFieldEnum[] | undefined,
  term: String    
};
		
export type TeammemberinvitationWhereInputArgument = {
  AND?: TeammemberinvitationWhereInputArgument[] | undefined,
  NOT?: TeammemberinvitationWhereInputArgument | null | undefined,
  OR?: TeammemberinvitationWhereInputArgument[] | undefined,
  acceptedBy?: UserWhereInputArgument | null | undefined,
  acceptedById?: IDWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  email?: StringWhereInputArgument | null | undefined,
  expiresAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  invitedBy?: UserWhereInputArgument | null | undefined,
  invitedById?: IDWhereInputArgument | null | undefined,
  revokedAt?: DateTimeWhereInputArgument | null | undefined,
  role?: TeamroleEnum | null | undefined,
  token?: StringWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  usedAt?: DateTimeWhereInputArgument | null | undefined    
};
		
export type TeamroleEnum = "CONTENT_LEAD" | "MEMBER" | "PARTICIPANT_CARE" | "PROJECT_MANAGEMENT" | "REVIEWER" | "TEAM_COORDINATOR";
		
export type UnlockedPieceData = {
  flagAlpha2Code: String | null,
  flagAlpha3Code: String | null,
  flagId: String,
  flagName: String,
  flagType: FlagTypeForUnlock,
  foundCount: Int,
  icon: String | null,
  isComplete: Boolean,
  pieceName: String,
  totalCount: Int    
};
		
export type UpdateAllConferenceParticipantsResponse = {
  changed: Int    
};
		
export type User = {
  apartment: String | null,
  birthday: Date | null,
  city: String | null,
  conferenceParticipants: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    search?: ConferenceparticipantSearchInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant[],
  conferenceParticipationsCount: Int | null,
  conferenceSupervisor: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ConferencesupervisorOrderInputArgument | null | undefined,
    search?: ConferencesupervisorSearchInputArgument | null | undefined,
    where?: ConferencesupervisorWhereInputArgument | null | undefined
  }) => Conferencesupervisor[],
  country: String | null,
  createdAt: DateTime,
  delegationMemberships: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: DelegationmemberOrderInputArgument | null | undefined,
    search?: DelegationmemberSearchInputArgument | null | undefined,
    where?: DelegationmemberWhereInputArgument | null | undefined
  }) => Delegationmember[],
  duplicateDecisions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PossibleduplicateOrderInputArgument | null | undefined,
    search?: PossibleduplicateSearchInputArgument | null | undefined,
    where?: PossibleduplicateWhereInputArgument | null | undefined
  }) => Possibleduplicate[],
  duplicatesAsCandidate: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PossibleduplicateOrderInputArgument | null | undefined,
    search?: PossibleduplicateSearchInputArgument | null | undefined,
    where?: PossibleduplicateWhereInputArgument | null | undefined
  }) => Possibleduplicate[],
  duplicatesAsUser: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PossibleduplicateOrderInputArgument | null | undefined,
    search?: PossibleduplicateSearchInputArgument | null | undefined,
    where?: PossibleduplicateWhereInputArgument | null | undefined
  }) => Possibleduplicate[],
  email: String,
  emergencyContacts: String | null,
  familyName: String,
  foodPreference: FoodpreferenceEnum | null,
  gender: GenderEnum | null,
  givenName: String,
  globalNotes: String | null,
  groupMessageNotificationEmails: Boolean,
  id: ID,
  invitationsAccepted: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberinvitationOrderInputArgument | null | undefined,
    search?: TeammemberinvitationSearchInputArgument | null | undefined,
    where?: TeammemberinvitationWhereInputArgument | null | undefined
  }) => Teammemberinvitation[],
  invitationsSent: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberinvitationOrderInputArgument | null | undefined,
    search?: TeammemberinvitationSearchInputArgument | null | undefined,
    where?: TeammemberinvitationWhereInputArgument | null | undefined
  }) => Teammemberinvitation[],
  locale: String,
  messageNotificationEmails: Boolean,
  ownPaymentTransactions: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaymenttransactionOrderInputArgument | null | undefined,
    search?: PaymenttransactionSearchInputArgument | null | undefined,
    where?: PaymenttransactionWhereInputArgument | null | undefined
  }) => Paymenttransaction[],
  paperReviews: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperreviewOrderInputArgument | null | undefined,
    search?: PaperreviewSearchInputArgument | null | undefined,
    where?: PaperreviewWhereInputArgument | null | undefined
  }) => Paperreview[],
  papers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: PaperOrderInputArgument | null | undefined,
    search?: PaperSearchInputArgument | null | undefined,
    where?: PaperWhereInputArgument | null | undefined
  }) => Paper[],
  paymentGuideCompletedAt: DateTime | null,
  paymentTransactionsReferences: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: UserreferenceinpaymenttransactionOrderInputArgument | null | undefined,
    search?: UserreferenceinpaymenttransactionSearchInputArgument | null | undefined,
    where?: UserreferenceinpaymenttransactionWhereInputArgument | null | undefined
  }) => Userreferenceinpaymenttransaction[],
  phone: String | null,
  postalGuideCompletedAt: DateTime | null,
  preferredUsername: String,
  pronouns: String | null,
  recordedAttendanceEntries: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: AttendanceentryOrderInputArgument | null | undefined,
    search?: AttendanceentrySearchInputArgument | null | undefined,
    where?: AttendanceentryWhereInputArgument | null | undefined
  }) => Attendanceentry[],
  region: String | null,
  reviewerSnippets: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: ReviewersnippetOrderInputArgument | null | undefined,
    search?: ReviewersnippetSearchInputArgument | null | undefined,
    where?: ReviewersnippetWhereInputArgument | null | undefined
  }) => Reviewersnippet[],
  search_distance: Float | null,
  singleParticipant: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SingleparticipantOrderInputArgument | null | undefined,
    search?: SingleparticipantSearchInputArgument | null | undefined,
    where?: SingleparticipantWhereInputArgument | null | undefined
  }) => Singleparticipant[],
  street: String | null,
  surveyAnswers: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: SurveyanswerOrderInputArgument | null | undefined,
    search?: SurveyanswerSearchInputArgument | null | undefined,
    where?: SurveyanswerWhereInputArgument | null | undefined
  }) => Surveyanswer[],
  teamMember: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: TeammemberOrderInputArgument | null | undefined,
    search?: TeammemberSearchInputArgument | null | undefined,
    where?: TeammemberWhereInputArgument | null | undefined
  }) => Teammember[],
  updatedAt: DateTime,
  waitingListEntry: (p?: {
    limit?: Int | null | undefined,
    offset?: Int | null | undefined,
    orderBy?: WaitinglistentryOrderInputArgument | null | undefined,
    search?: WaitinglistentrySearchInputArgument | null | undefined,
    where?: WaitinglistentryWhereInputArgument | null | undefined
  }) => Waitinglistentry[],
  wantsJoinTeamInformation: Boolean,
  wantsToReceiveGeneralInformation: Boolean,
  zip: String | null    
};
		
export type UserOrderInputArgument = {
  apartment?: SortingParameter | null | undefined,
  birthday?: SortingParameter | null | undefined,
  city?: SortingParameter | null | undefined,
  country?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  email?: SortingParameter | null | undefined,
  emergencyContacts?: SortingParameter | null | undefined,
  familyName?: SortingParameter | null | undefined,
  foodPreference?: SortingParameter | null | undefined,
  gender?: SortingParameter | null | undefined,
  givenName?: SortingParameter | null | undefined,
  globalNotes?: SortingParameter | null | undefined,
  groupMessageNotificationEmails?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  locale?: SortingParameter | null | undefined,
  messageNotificationEmails?: SortingParameter | null | undefined,
  paymentGuideCompletedAt?: SortingParameter | null | undefined,
  phone?: SortingParameter | null | undefined,
  postalGuideCompletedAt?: SortingParameter | null | undefined,
  preferredUsername?: SortingParameter | null | undefined,
  pronouns?: SortingParameter | null | undefined,
  region?: SortingParameter | null | undefined,
  street?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  wantsJoinTeamInformation?: SortingParameter | null | undefined,
  wantsToReceiveGeneralInformation?: SortingParameter | null | undefined,
  zip?: SortingParameter | null | undefined    
};
		
export type UserSearchFieldEnum = "email" | "familyName" | "givenName" | "id";
		
export type UserSearchInputArgument = {
  fields?: UserSearchFieldEnum[] | undefined,
  term: String    
};
		
export type UserWhereInputArgument = {
  AND?: UserWhereInputArgument[] | undefined,
  NOT?: UserWhereInputArgument | null | undefined,
  OR?: UserWhereInputArgument[] | undefined,
  apartment?: StringWhereInputArgument | null | undefined,
  birthday?: DateWhereInputArgument | null | undefined,
  city?: StringWhereInputArgument | null | undefined,
  conferenceParticipants?: ConferenceparticipantWhereInputArgument | null | undefined,
  conferenceSupervisor?: ConferencesupervisorWhereInputArgument | null | undefined,
  country?: StringWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  delegationMemberships?: DelegationmemberWhereInputArgument | null | undefined,
  duplicateDecisions?: PossibleduplicateWhereInputArgument | null | undefined,
  duplicatesAsCandidate?: PossibleduplicateWhereInputArgument | null | undefined,
  duplicatesAsUser?: PossibleduplicateWhereInputArgument | null | undefined,
  email?: StringWhereInputArgument | null | undefined,
  emergencyContacts?: StringWhereInputArgument | null | undefined,
  familyName?: StringWhereInputArgument | null | undefined,
  foodPreference?: FoodpreferenceEnum | null | undefined,
  gender?: GenderEnum | null | undefined,
  givenName?: StringWhereInputArgument | null | undefined,
  globalNotes?: StringWhereInputArgument | null | undefined,
  groupMessageNotificationEmails?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  invitationsAccepted?: TeammemberinvitationWhereInputArgument | null | undefined,
  invitationsSent?: TeammemberinvitationWhereInputArgument | null | undefined,
  locale?: StringWhereInputArgument | null | undefined,
  messageNotificationEmails?: BooleanWhereInputArgument | null | undefined,
  ownPaymentTransactions?: PaymenttransactionWhereInputArgument | null | undefined,
  paperReviews?: PaperreviewWhereInputArgument | null | undefined,
  papers?: PaperWhereInputArgument | null | undefined,
  paymentGuideCompletedAt?: DateTimeWhereInputArgument | null | undefined,
  paymentTransactionsReferences?: UserreferenceinpaymenttransactionWhereInputArgument | null | undefined,
  phone?: StringWhereInputArgument | null | undefined,
  postalGuideCompletedAt?: DateTimeWhereInputArgument | null | undefined,
  preferredUsername?: StringWhereInputArgument | null | undefined,
  pronouns?: StringWhereInputArgument | null | undefined,
  recordedAttendanceEntries?: AttendanceentryWhereInputArgument | null | undefined,
  region?: StringWhereInputArgument | null | undefined,
  reviewerSnippets?: ReviewersnippetWhereInputArgument | null | undefined,
  singleParticipant?: SingleparticipantWhereInputArgument | null | undefined,
  street?: StringWhereInputArgument | null | undefined,
  surveyAnswers?: SurveyanswerWhereInputArgument | null | undefined,
  teamMember?: TeammemberWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  waitingListEntry?: WaitinglistentryWhereInputArgument | null | undefined,
  wantsJoinTeamInformation?: BooleanWhereInputArgument | null | undefined,
  wantsToReceiveGeneralInformation?: BooleanWhereInputArgument | null | undefined,
  zip?: StringWhereInputArgument | null | undefined    
};
		
export type Userreferenceinpaymenttransaction = {
  conferenceParticipantId: ID,
  createdAt: DateTime,
  id: ID,
  participant: (p?: {
    orderBy?: ConferenceparticipantOrderInputArgument | null | undefined,
    where?: ConferenceparticipantWhereInputArgument | null | undefined
  }) => Conferenceparticipant,
  paymentTransaction: (p?: {
    orderBy?: PaymenttransactionOrderInputArgument | null | undefined,
    where?: PaymenttransactionWhereInputArgument | null | undefined
  }) => Paymenttransaction,
  paymentTransactionId: ID,
  search_distance: Float | null,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User    
};
		
export type UserreferenceinpaymenttransactionOrderInputArgument = {
  conferenceParticipantId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  paymentTransactionId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined    
};
		
export type UserreferenceinpaymenttransactionSearchFieldEnum = "conferenceParticipantId" | "id" | "paymentTransactionId";
		
export type UserreferenceinpaymenttransactionSearchInputArgument = {
  fields?: UserreferenceinpaymenttransactionSearchFieldEnum[] | undefined,
  term: String    
};
		
export type UserreferenceinpaymenttransactionWhereInputArgument = {
  AND?: UserreferenceinpaymenttransactionWhereInputArgument[] | undefined,
  NOT?: UserreferenceinpaymenttransactionWhereInputArgument | null | undefined,
  OR?: UserreferenceinpaymenttransactionWhereInputArgument[] | undefined,
  conferenceParticipantId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  participant?: ConferenceparticipantWhereInputArgument | null | undefined,
  paymentTransaction?: PaymenttransactionWhereInputArgument | null | undefined,
  paymentTransactionId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined    
};
		
export type Waitinglistentry = {
  assignedAt: DateTime | null,
  conference: (p?: {
    orderBy?: ConferenceOrderInputArgument | null | undefined,
    where?: ConferenceWhereInputArgument | null | undefined
  }) => Conference,
  conferenceId: ID,
  createdAt: DateTime,
  experience: String,
  hidden: Boolean,
  id: ID,
  motivation: String,
  requests: String | null,
  school: (p?: {
    orderBy?: SchoolOrderInputArgument | null | undefined,
    where?: SchoolWhereInputArgument | null | undefined
  }) => School | null,
  schoolId: ID | null,
  search_distance: Float | null,
  updatedAt: DateTime,
  user: (p?: {
    orderBy?: UserOrderInputArgument | null | undefined,
    where?: UserWhereInputArgument | null | undefined
  }) => User,
  userId: ID    
};
		
export type WaitinglistentryOrderInputArgument = {
  assignedAt?: SortingParameter | null | undefined,
  conferenceId?: SortingParameter | null | undefined,
  createdAt?: SortingParameter | null | undefined,
  experience?: SortingParameter | null | undefined,
  hidden?: SortingParameter | null | undefined,
  id?: SortingParameter | null | undefined,
  motivation?: SortingParameter | null | undefined,
  requests?: SortingParameter | null | undefined,
  schoolId?: SortingParameter | null | undefined,
  updatedAt?: SortingParameter | null | undefined,
  userId?: SortingParameter | null | undefined    
};
		
export type WaitinglistentrySearchFieldEnum = "conferenceId" | "experience" | "id" | "motivation" | "requests" | "schoolId" | "userId";
		
export type WaitinglistentrySearchInputArgument = {
  fields?: WaitinglistentrySearchFieldEnum[] | undefined,
  term: String    
};
		
export type WaitinglistentryWhereInputArgument = {
  AND?: WaitinglistentryWhereInputArgument[] | undefined,
  NOT?: WaitinglistentryWhereInputArgument | null | undefined,
  OR?: WaitinglistentryWhereInputArgument[] | undefined,
  assignedAt?: DateTimeWhereInputArgument | null | undefined,
  conference?: ConferenceWhereInputArgument | null | undefined,
  conferenceId?: IDWhereInputArgument | null | undefined,
  createdAt?: DateTimeWhereInputArgument | null | undefined,
  experience?: StringWhereInputArgument | null | undefined,
  hidden?: BooleanWhereInputArgument | null | undefined,
  id?: IDWhereInputArgument | null | undefined,
  motivation?: StringWhereInputArgument | null | undefined,
  requests?: StringWhereInputArgument | null | undefined,
  school?: SchoolWhereInputArgument | null | undefined,
  schoolId?: IDWhereInputArgument | null | undefined,
  updatedAt?: DateTimeWhereInputArgument | null | undefined,
  user?: UserWhereInputArgument | null | undefined,
  userId?: IDWhereInputArgument | null | undefined    
};
		
export type WebhookOutcome = "DISABLE" | "FAILED" | "SENT" | "WAIT";
		
export type WebhookTestResult = {
  message: String | null,
  outcome: WebhookOutcome,
  sessionUrl: String | null,
  status: Int    
};
		
export const defaultOptions: ConstructorParameters<Client>[0] = {
  url: "/api/graphql",
  fetchSubscriptions: true,
  exchanges: [cacheExchange({ schema }), nativeDateExchange, fetchExchange],
  fetchOptions: {
    credentials: "include",
  },
  requestPolicy: "cache-and-network",
}

export const client = {
  /**
   * A query and subscription combination. First queries and if exists, also subscribes to a subscription of the same name.
   * Combines the results of both, so the result is first the query result and then live updates from the subscription.
   * Assumes that the query and subscription return the same fields as per default when using the rumble query helpers.
   * If no subscription with the same name exists, this will just be a query.
   *
   * Internally, this does some magic to make the data reactive with Svelte's reactivity system. But it can be used with other frameworks as well.
   */
  liveQuery: makeLiveQuery<Query, false, 'id'>({
	  urqlClient,
	  availableSubscriptions: new Set(["accountAction", "accountActions", "announcement", "announcementFeed", "announcements", "assignmentReview", "assignmentReviews", "assignmentReviewsCount", "assignmentSingleRole", "assignmentSingleRoles", "assignmentUnit", "assignmentUnits", "assignmentWeight", "assignmentWeights", "attendanceEntries", "attendanceEntry", "attendanceSession", "attendanceSessions", "bankTransfer", "bankTransfers", "bankTransfersCount", "calendarDay", "calendarDays", "calendarEntries", "calendarEntry", "calendarTrack", "calendarTracks", "chat", "chatMessage", "chatMessages", "chatReport", "chatReports", "chats", "committee", "committeeAgendaItem", "committeeAgendaItems", "committees", "conference", "conferenceDocuments", "conferenceEmailFooter", "conferenceEmailFooters", "conferenceEmailSetting", "conferenceEmailSettings", "conferenceEmailText", "conferenceEmailTexts", "conferenceFeatureContent", "conferenceParticipant", "conferenceParticipants", "conferenceRole", "conferenceRoles", "conferenceSeriesList", "conferenceSlackWorkspace", "conferenceSupervisor", "conferenceSupervisors", "conferences", "delegation", "delegationMember", "delegationMembers", "delegations", "delegationsCount", "documentStatuses", "documentTemplates", "documentTodo", "emailLog", "emailLogs", "guideLibrary", "guideOutlineOf", "guidePage", "guidePages", "guideReaderPage", "instanceLink", "instanceLinks", "kioskSession", "kioskSessions", "mcpAuditEntries", "mcpAuditEntry", "myAiAssistantConferences", "myDocumentSituation", "myFollowableAgendaItems", "myGuide", "myNotificationSchedule", "myNotificationSettings", "myNotificationWebhooks", "myPaperReviewDraft", "myPaperReviewDrafts", "myScanners", "nation", "nations", "paper", "papers", "papersCount", "paymentTransaction", "paymentTransactions", "personalDataExports", "place", "places", "possibleDuplicate", "possibleDuplicates", "postalScan", "postalScans", "resolution", "resolutions", "reviewerSnippet", "reviewerSnippets", "roleApplication", "roleApplications", "school", "schoolSuggestion", "schoolSuggestions", "schools", "searchHistories", "searchHistory", "singleParticipant", "singleParticipants", "slackWorkspaces", "surveyAnswer", "surveyAnswers", "surveyOption", "surveyOptions", "surveyQuestion", "surveyQuestions", "tableView", "tableViewDefault", "tableViewDefaults", "tableViews", "teamFunction", "teamFunctions", "teamMember", "teamMemberInvitation", "teamMemberInvitations", "teamMembers", "teamMembersCount", "user", "users", "waitingListEntries", "waitingListEntriesCount", "waitingListEntry"]),
		schema,
    autoIncludeIdField: 'id'
  }),
  /**
   * A mutation that can be used to e.g. create, update or delete data.
   */
  mutate: makeMutation<Mutation, 'id'>({
	  urqlClient,
		schema,
    autoIncludeIdField: 'id'
  }),
  /**
   * A continuous stream of results that updates when the server sends new data.
   */
  subscribe: makeSubscription<Subscription, 'id'>({
	  urqlClient,
		schema,
    autoIncludeIdField: 'id'
  }),
  /**
   * A one-time fetch of data.
   */
  query: makeQuery<Query, false, 'id'>({
	  urqlClient,
		schema,
    autoIncludeIdField: 'id'
  }),
}