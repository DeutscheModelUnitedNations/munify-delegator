/**
 * Minimal, deterministic fixture data for the Playwright e2e suite.
 *
 * This intentionally does NOT reuse src/api/db/seedDev.ts: that script seeds hundreds of users and
 * eight fully-populated conferences (one per stage, with persona accounts in each), which is both
 * slow and calls `reset()`, wiping every table - the opposite of
 * what a suite that runs repeatedly against a persistent database wants. e2e fixtures should be
 * small, fast, and owned by the e2e suite so they don't drift or break with unrelated dev-seed
 * changes.
 *
 * Idempotent: safe to run against an already-seeded database (upserts by fixed id).
 * Used both as Playwright's `globalSetup` (default export) and standalone (`bun e2e/seed/seed.ts`).
 *
 * ID scheme: "actor" users (team members/reviewers/etc that log in during a test) get a fixed,
 * predictable id so a spec can seed their DB rows here and then log in as them - the app derives
 * a user's DB id straight from the OIDC `sub` claim, and `loginAs` signs in on the oidc-mock
 * login page with `preferred_username` as the token's `sub` (see e2e/support/auth.ts
 * `fixedTestUser`). "Target" users (acted upon, never log in themselves) are just plain seeded
 * rows.
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, and, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedConference } from '../../src/api/db/seed-data/conference';
import { makeSeedCustomConferenceRole } from '../../src/api/db/seed-data/conferenceRole';
import { makeSeedCommittee } from '../../src/api/db/seed-data/committee';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedTeamMember } from '../../src/api/db/seed-data/teamMember';
import { upsertParticipant } from './participant';
import { seatNations, upsertNationRole } from './conferenceRole';
import { seedSeatPlanning } from './seatPlanning';
import { seedSeats } from './seats';
import { seedWaitingListSeats } from './waitingListSeats';
import { seedAttendance } from './attendance';
import { seedPaperScanning } from './paperScanning';
import { seedPostalDeadline } from './postalDeadline';
import { seedPostalGuide } from './postalGuide';
import { seedPostalShipments } from './postalShipments';
import { seedInvitationLetters } from './invitationLetters';
import { seedMessageStatistics } from './messageStatistics';
import { seedDocumentNumbers } from './documentNumbers';
import { seedBankTransfers } from './bankTransfers';
import { seedEmailPace } from './emailPace';
import { seedFeatureRequirements } from './featureRequirements';
import { seedPaperTypes } from './paperTypes';
import { seedInvitations } from './invitations';
import { seedMcp } from './mcp';
import { seedMcpSchools } from './mcpSchools';
import { seedAiAccess } from './aiAccess';
import { seedReviewDrafts } from './reviewDrafts';
import { seedNoReview } from './noReview';
import { seedReviewFeedback } from './reviewFeedback';
import { seedReviewerSnippets } from './reviewerSnippets';
import { seedDiscussionPoints } from './discussionPoints';
import { seedPaperHubOrder } from './paperHubOrder';
import { seedPaperHubLoading } from './paperHubLoading';
import { seedReviewerEdits } from './reviewerEdits';
import { seedCiteFind } from './citeFind';
import { seedSeatOverview } from './seatOverview';
import { seedGuide } from './guide';
import { seedMessages } from './messages';
import { seedGroupChats } from './groupChats';
import { seedTeamFunctionTable } from './teamFunctionTable';
import { seedNextEntries } from './nextEntries';
import { seedTeamOverview } from './teamOverview';
import { seedCalendarFeed } from './calendarFeed';
import { seedDataExport } from './dataExport';
import { seedNotifications } from './notifications';
import { seedPaperNotifications } from './paperNotifications';
import { seedReviewedPapers } from './reviewedPapers';
import { seedReviewedByMe } from './reviewedByMe';
import { seedAnnouncements } from './announcements';
import { seedLateSupervisor } from './lateSupervisor';
import { seedMakeSupervisor } from './makeSupervisor';
import { seedCountryInfo } from './countryInfo';
import { seedSchools } from './schools';
import { seedSchoolMerge } from './schoolMerge';
import { seedConferencePapers } from './conferencePapers';
import { seedSupervisedPapers } from './supervisedPapers';
import { seedWorkingPapers } from './workingPapers';
import { upsertTeamMember as upsertSharedTeamMember } from './teamMember';

export const E2E_CONFERENCE_ID = 'e2e00000conference0000001';
export const E2E_ROLE_ID = 'e2e00000role0000000000001';
export const E2E_ROLE_2_ID = 'e2e00000role0000000000002';

export const E2E_NATION_ALPHA3 = 'DEU';
export const E2E_NATION_ALPHA2 = 'DE';
export const E2E_COMMITTEE_ID = 'e2e00000committee000000001';
export const E2E_AGENDA_ITEM_ID = 'e2e00000agendaitem00000001';

// A Delegation can only be assigned one nation per conference at a time
// (delegation_conference_id_assigned_nation_alpha3_code_key) - the paper fixture below already
// occupies E2E_NATION_ALPHA3, so the assignment flow gets its own nation to assign.
export const E2E_ASSIGNMENT_NATION_ALPHA3 = 'FRA';
export const E2E_ASSIGNMENT_NATION_ALPHA2 = 'FR';

// The committee-assignment fixture needs a delegation that ALREADY holds a nation, but it must
// not be the one assignment.spec.ts assigns: that spec upserts FRA onto its own delegation, and
// the per-conference nation-assignment unique index means only one delegation per conference
// can hold a given nation. Sharing one constant made the two fixtures collide.
export const E2E_COMMITTEE_ASSIGN_NATION_ALPHA3 = 'ITA';
export const E2E_COMMITTEE_ASSIGN_NATION_ALPHA2 = 'IT';

// A published survey (draft=false, hidden=false) with two options, so the participant-facing
// answering flow has something deterministic to answer. The admin spec creates its own survey
// rather than reusing this one, so the two never contend for the per-conference title uniqueness.
// A second conference, already past registration (PREPARATION). Features that only exist for
// assigned participants - surveys, attendance, the committee views - are gated on both an
// assignment AND a post-registration state, which the main PARTICIPANT_REGISTRATION conference
// can never satisfy without breaking every registration spec.
export const E2E_PREP_CONFERENCE_ID = 'e2e00000conference0000002';
export const E2E_PREP_NATION_ALPHA3 = 'ESP';
export const E2E_PREP_NATION_ALPHA2 = 'ES';
export const E2E_PREP_COMMITTEE_ID = 'e2e00000committee00000002';
export const E2E_PREP_DELEGATION_ID = 'e2e00000delegation00000005';
export const E2E_PREP_PARTICIPANT_USER_ID = 'e2e-prep-participant';
// Their co-delegate, whose email address the participant's dashboard lists.
export const E2E_PREP_CODELEGATE_USER_ID = 'e2e-prep-codelegate';

// A third conference past registration whose assignment is NOT released: its participant holds a
// nation and a committee the API must not show them yet. Only the release spec flips the flag, and
// the seed resets it, so no other spec may rely on this conference.
export const E2E_UNRELEASED_CONFERENCE_ID = 'e2e00000conference0000004';
export const E2E_UNRELEASED_NATION_ALPHA3 = 'PRT';
export const E2E_UNRELEASED_NATION_ALPHA2 = 'PT';
export const E2E_UNRELEASED_COMMITTEE_ID = 'e2e00000committee000000004';
export const E2E_UNRELEASED_DELEGATION_ID = 'e2e00000delegation00000006';
export const E2E_UNRELEASED_PARTICIPANT_USER_ID = 'e2e-unreleased-participant';
/** A co-delegate of the unreleased delegation without a committee, for the head delegate to seat. */
export const E2E_UNRELEASED_REVIEW_NOTE = 'e2e team-only review note';
export const E2E_UNRELEASED_CODELEGATE_MEMBER_ID = 'e2e00000delegationmember0007';
/** A participant row of the unreleased conference whose registration has ended, keeping its school. */
export const E2E_UNRELEASED_FORMER_SCHOOL_ID = 'e2e00000school0000000001';

export const E2E_SURVEY_QUESTION_ID = 'e2e00000surveyquestion0001';
export const E2E_SURVEY_QUESTION_TITLE = 'E2E Seeded Survey';
export const E2E_SURVEY_OPTION_A_ID = 'e2e00000surveyoption000001';
export const E2E_SURVEY_OPTION_A_TITLE = 'Seeded Option A';
export const E2E_SURVEY_OPTION_B_ID = 'e2e00000surveyoption000002';
export const E2E_SURVEY_OPTION_B_TITLE = 'Seeded Option B';
// A hidden question beside it: participants must neither read nor answer it.
const E2E_HIDDEN_SURVEY_QUESTION_ID = 'e2e00000surveyquestion0002';
export const E2E_HIDDEN_SURVEY_OPTION_ID = 'e2e00000surveyoption000003';

// Management: admin views/updates a pre-registered participant's status.
export const E2E_MGMT_ADMIN_ID = 'e2e-mgmt-admin';
export const E2E_MGMT_TARGET_USER_ID = 'e2e-mgmt-target';
export const E2E_MGMT_TARGET_FAMILY_NAME = 'ETwoEMgmtTarget';
export const E2E_MGMT_TARGET_SINGLE_PARTICIPANT_ID = 'e2e00000singlepart00000001';
// Login management: a participant participant care looks after, which no spec changes (the
// management target above is put on a waiting list elsewhere for a while by impersonation.spec).
export const E2E_ACCOUNT_TARGET_USER_ID = 'e2e-account-target';
const E2E_ACCOUNT_TARGET_SINGLE_PARTICIPANT_ID = 'e2e00000singlepart00000005';
// A system admin who takes part as a single participant: participant care must not reach their
// login. Seeded without stored roles; signing in with the admin role stores it.
export const E2E_ACCOUNT_ADMIN_USER_ID = 'e2e-account-admin';
const E2E_ACCOUNT_ADMIN_SINGLE_PARTICIPANT_ID = 'e2e00000singlepart00000006';

// Possible duplicates: an earlier account, in none of the e2e conferences, with a care note, paired
// with the management target. Participant care may read its name and note, not its phone.
export const E2E_DUPLICATE_EARLIER_USER_ID = 'e2e-duplicate-earlier';
export const E2E_DUPLICATE_EARLIER_NOTE = 'Earlier account: talk to project management first.';
export const E2E_DUPLICATE_EARLIER_PHONE = '+4917611122233';
export const E2E_POSSIBLE_DUPLICATE_ID = 'e2e00000possibleduplicate1';

// Payments: a participant generates a reference, an admin marks it received.
export const E2E_PAYMENT_ADMIN_ID = 'e2e-payment-admin';

// Connect-supervisor: a participant links themselves to a pre-existing supervisor via code.
export const E2E_SUPERVISOR_FOR_CONNECT_USER_ID = 'e2e-supervisor-for-connect';
export const E2E_SUPERVISOR_CONNECTION_CODE = 'SUPRVZ';
export const E2E_SUPERVISOR_ID = 'e2e00000conferencesupervisor01';
export const E2E_CONNECT_PARTICIPANT_ID = 'e2e-connect-participant';
export const E2E_CONNECT_SINGLE_PARTICIPANT_ID = 'e2e00000singlepart00000002';

// Committee assignment: a delegation already assigned a nation, with one member still needing a
// committee - the head delegate assigns it via the UI.
export const E2E_COMMITTEE_ASSIGN_DELEGATION_ID = 'e2e00000delegation00000004';
export const E2E_COMMITTEE_ASSIGN_HEAD_USER_ID = 'e2e-committee-assign-head';
export const E2E_COMMITTEE_ASSIGN_MEMBER_ID = 'e2e00000delegationmember0004';
// A committee of the same conference that does not seat the committee-assign nation, so a head
// delegate trying to place a member there has to be refused.
export const E2E_UNSEATED_COMMITTEE_ID = 'e2e00000committee000000005';
// A co-delegate the team seated in a committee of one seat per delegation, which the head
// delegate must not take away from them by moving the unseated head delegate in.
export const E2E_COMMITTEE_ASSIGN_SEATED_USER_ID = 'e2e-committee-assign-seated';
export const E2E_COMMITTEE_ASSIGN_SEATED_MEMBER_ID = 'e2e00000delegationmember0010';
export const E2E_FULL_COMMITTEE_ID = 'e2e00000committee000000010';
// The head delegate of a delegation of its own, who seats themselves through the committee
// assignment page. The API specs above need their member to stay without a committee, so the page
// spec, which gives one, cannot share it.
export const E2E_COMMITTEE_UI_NATION_ALPHA3 = 'GRC';
export const E2E_COMMITTEE_UI_NATION_ALPHA2 = 'GR';
export const E2E_COMMITTEE_UI_DELEGATION_ID = 'e2e00000delegation00000012';
export const E2E_COMMITTEE_UI_HEAD_USER_ID = 'e2e-committee-ui-head';
const E2E_COMMITTEE_UI_MEMBER_ID = 'e2e00000delegationmember0012';
// An agenda item of that committee, which the paper delegate (seated in E2E_COMMITTEE_ID) may
// not write on.
export const E2E_OTHER_COMMITTEE_AGENDA_ITEM_ID = 'e2e00000agendaitem00000002';

// Payment (group variant): the same supervisor above, but pre-linked (via seed, not the
// connect-supervisor test's own action) to a second participant, so the group-payment default
// selection has more than just the supervisor themselves.
export const E2E_SUPERVISED_PARTICIPANT_USER_ID = 'e2e-supervised-participant';
export const E2E_SUPERVISED_SINGLE_PARTICIPANT_ID = 'e2e00000singlepart00000003';
// The supervised participant also takes part in the preparation conference, without supervision
// there: the supervisor of the main conference must not reach that part.
export const E2E_SUPERVISED_ELSEWHERE_SINGLE_PARTICIPANT_ID = 'e2e00000singlepart00000004';

// Assignment: PROJECT_MANAGEMENT admin plans a nation for a real delegation and applies it.
export const E2E_ASSIGNMENT_ADMIN_ID = 'e2e-assignment-admin';
export const E2E_ASSIGNMENT_DELEGATION_ID = 'e2e00000delegation00000001';
export const E2E_ASSIGNMENT_DELEGATE_USER_ID = 'e2e-assignment-delegate';

// Assignment (splitting): a 2-member delegation split into two 1-member delegations.
// Kept separate from E2E_ASSIGNMENT_DELEGATION_ID above since applying a split deletes the
// parent delegation - reusing the same fixture would make the two assignment tests order-dependent.
export const E2E_SPLIT_DELEGATION_ID = 'e2e00000delegation00000003';
export const E2E_SPLIT_MEMBER_1_ID = 'e2e-split-member-1';
export const E2E_SPLIT_MEMBER_2_ID = 'e2e-split-member-2';

// Delegation self-service dashboard: enough nations/seats for a head delegate to set 3 role
// preferences (RoleApplication) via the UI, independent of the other nation/committee fixtures.
export const E2E_PREFS_COMMITTEE_ID = 'e2e00000committee000000002';
export const E2E_PREFS_NATION_ALPHA3S = ['ITA', 'ESP', 'PRT'] as const;
export const E2E_PREFS_NATION_ALPHA2S = ['IT', 'ES', 'PT'] as const;
// A delegation without members whose wishes participant care adds all at once; every run starts
// it without any.
export const E2E_WISHES_DELEGATION_ID = 'e2e00000delegation00000013';

// Paper editing: a pre-existing DRAFT paper (with a version) for the paper delegate to edit and
// submit - distinct from paper-review.spec.ts, which creates a brand new paper each run.
export const E2E_DRAFT_PAPER_ID = 'e2e00000paper00000000001';
export const E2E_DRAFT_PAPER_VERSION_ID = 'e2e00000paperversion0001';

// Papers: a delegate (already assigned to the committee) submits a paper, a reviewer reviews it.
export const E2E_PAPER_REVIEWER_ID = 'e2e-paper-reviewer';
/** A team coordinator: manages the team, but may not hand out project management. */
export const E2E_TEAM_COORDINATOR_ID = 'e2e-team-coordinator';
// A teammate who only works on the team, with a care note from when they took part elsewhere:
// participant care must not read it, the team admins only the planning details.
export const E2E_TEAMMATE_USER_ID = 'e2e-teammate';
export const E2E_TEAMMATE_NOTE = 'E2E teammate care note';
export const E2E_PAPER_DELEGATE_USER_ID = 'e2e-paper-delegate';
export const E2E_PAPER_DELEGATION_ID = 'e2e00000delegation00000002';

export default async function seed() {
	const db = drizzle(process.env.DATABASE_URL!);

	async function upsertNation(alpha3Code: string, alpha2Code: string) {
		await db
			.insert(schema.nation)
			.values({ alpha3Code, alpha2Code })
			.onConflictDoUpdate({ target: schema.nation.alpha3Code, set: { alpha2Code } });
	}

	const conference = {
		...makeSeedConference({
			state: 'PARTICIPANT_REGISTRATION',
			// Registration only shows as OPEN while applicationDeadline is in the future
			// (see src/lib/helpers/registrationStatus.ts) - the dev seed helper defaults this
			// to a past date for PARTICIPANT_REGISTRATION, which would leave it CLOSED here. The
			// conference follows the deadline: an update is checked on the row as written.
			applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
			startConference: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
			endConference: new Date(Date.now() + 63 * 24 * 60 * 60 * 1000)
		}),
		id: E2E_CONFERENCE_ID,
		title: 'E2E Test Conference',
		isOpenPaperSubmission: true,
		// Several fixtures here already hold a nation (papers, committee assignment) and their
		// specs need the participants to see it.
		assignmentReleased: true
	};
	await db
		.insert(schema.conference)
		.values(conference)
		.onConflictDoUpdate({ target: schema.conference.id, set: conference });

	const role = {
		...makeSeedCustomConferenceRole({ conferenceId: conference.id }),
		id: E2E_ROLE_ID,
		name: 'E2E Test Role'
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	// A second role so single-participant dashboard tests can exercise "add another application"
	// with a genuinely different role, then delete the first one.
	const role2 = {
		...makeSeedCustomConferenceRole({ conferenceId: conference.id }),
		id: E2E_ROLE_2_ID,
		name: 'E2E Test Role 2'
	};
	await db
		.insert(schema.conferenceRole)
		.values(role2)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role2 });

	await upsertNation(E2E_NATION_ALPHA3, E2E_NATION_ALPHA2);
	await upsertNation(E2E_ASSIGNMENT_NATION_ALPHA3, E2E_ASSIGNMENT_NATION_ALPHA2);
	await upsertNation(E2E_COMMITTEE_ASSIGN_NATION_ALPHA3, E2E_COMMITTEE_ASSIGN_NATION_ALPHA2);
	await upsertNation(E2E_COMMITTEE_UI_NATION_ALPHA3, E2E_COMMITTEE_UI_NATION_ALPHA2);

	const committee = {
		...makeSeedCommittee({ conferenceId: conference.id }),
		id: E2E_COMMITTEE_ID,
		name: 'E2E Test Committee',
		abbreviation: 'E2E',
		numOfSeatsPerDelegation: 1
	};
	await db
		.insert(schema.committee)
		.values(committee)
		.onConflictDoUpdate({ target: schema.committee.id, set: committee });

	// Also connected to the "assignment" nation (FRA) so the committee-assignment fixture can use
	// a nation the paper fixture above hasn't already claimed (a Delegation can only be assigned
	// one nation per conference).
	await seatNations(db, committee, [
		E2E_NATION_ALPHA3,
		E2E_ASSIGNMENT_NATION_ALPHA3,
		E2E_COMMITTEE_ASSIGN_NATION_ALPHA3,
		E2E_COMMITTEE_UI_NATION_ALPHA3
	]);

	const agendaItem = {
		id: E2E_AGENDA_ITEM_ID,
		title: 'E2E Test Agenda Item',
		committeeId: committee.id
	};
	await db
		.insert(schema.committeeAgendaItem)
		.values(agendaItem)
		.onConflictDoUpdate({ target: schema.committeeAgendaItem.id, set: agendaItem });

	// --- users that log in during a test (id must match the OIDC claims used to log in) ---
	async function upsertActorUser(id: string, overrides: Partial<{ familyName: string }> = {}) {
		const user = {
			...makeSeedUser(),
			id,
			email: `${id}@e2e.test`,
			// `userFormSchema` (`#lib/schemata/userForm`) is what decides
			// whether a login redirects to /my-account - and `makeSeedUser()` never satisfies it:
			// `country` is a full name (`faker.location.country()`), not the ISO-3166 alpha-3 code the
			// schema validates, and `emergencyContacts` isn't set at all. Without this override every
			// fixedTestUser login here would redirect to /my-account instead of the intended page.
			country: 'DEU',
			// German postal codes have five digits; the seed user may have been made for elsewhere
			zip: '24103',
			phone: '+4917612345678',
			emergencyContacts: 'Emergency contact: +49 176 12345678',
			...overrides
		};
		await db
			.insert(schema.user)
			.values(user)
			.onConflictDoUpdate({ target: schema.user.id, set: user });
		return user;
	}

	await upsertActorUser(E2E_MGMT_ADMIN_ID);
	await upsertActorUser(E2E_PAYMENT_ADMIN_ID);
	await upsertActorUser(E2E_ASSIGNMENT_ADMIN_ID);
	await upsertActorUser(E2E_ASSIGNMENT_DELEGATE_USER_ID);
	await upsertActorUser(E2E_SPLIT_MEMBER_1_ID);
	await upsertActorUser(E2E_SPLIT_MEMBER_2_ID);
	await upsertActorUser(E2E_PAPER_REVIEWER_ID);
	await upsertActorUser(E2E_PAPER_DELEGATE_USER_ID);
	await upsertActorUser(E2E_MGMT_TARGET_USER_ID, { familyName: E2E_MGMT_TARGET_FAMILY_NAME });
	await upsertActorUser(E2E_ACCOUNT_TARGET_USER_ID);
	await upsertActorUser(E2E_ACCOUNT_ADMIN_USER_ID);
	await upsertActorUser(E2E_SUPERVISOR_FOR_CONNECT_USER_ID);
	await upsertActorUser(E2E_CONNECT_PARTICIPANT_ID);
	await upsertActorUser(E2E_SUPERVISED_PARTICIPANT_USER_ID);
	await upsertActorUser(E2E_COMMITTEE_ASSIGN_HEAD_USER_ID);
	await upsertActorUser(E2E_COMMITTEE_ASSIGN_SEATED_USER_ID);
	await upsertActorUser(E2E_COMMITTEE_UI_HEAD_USER_ID);
	await upsertActorUser(E2E_TEAM_COORDINATOR_ID);

	const upsertTeamMember = (
		userId: string,
		role: 'PARTICIPANT_CARE' | 'PROJECT_MANAGEMENT' | 'REVIEWER' | 'TEAM_COORDINATOR'
	) => upsertSharedTeamMember(db, conference.id, userId, role);

	await upsertTeamMember(E2E_MGMT_ADMIN_ID, 'PARTICIPANT_CARE');
	await upsertTeamMember(E2E_PAYMENT_ADMIN_ID, 'PARTICIPANT_CARE');
	await upsertTeamMember(E2E_ASSIGNMENT_ADMIN_ID, 'PROJECT_MANAGEMENT');
	await upsertTeamMember(E2E_PAPER_REVIEWER_ID, 'REVIEWER');
	await upsertTeamMember(E2E_TEAM_COORDINATOR_ID, 'TEAM_COORDINATOR');

	await upsertActorUser(E2E_TEAMMATE_USER_ID);
	await db
		.update(schema.user)
		.set({ globalNotes: E2E_TEAMMATE_NOTE })
		.where(eq(schema.user.id, E2E_TEAMMATE_USER_ID));
	await upsertTeamMember(E2E_TEAMMATE_USER_ID, 'REVIEWER');

	// --- management fixture: a participant who never logs in, just gets acted on ---
	const mgmtTargetParticipant = {
		...makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(db, conference.id, E2E_MGMT_TARGET_USER_ID),
			applied: true,
			// The UserCard's "Status" tab (where the payment widget lives) only renders once the
			// participant has conference access, which requires an assigned role - see
			// hasConferenceAccess in UserCardContent.svelte.
			assignedRoleId: E2E_ROLE_ID
		}),
		id: E2E_MGMT_TARGET_SINGLE_PARTICIPANT_ID
	};
	await db
		.insert(schema.singleParticipant)
		.values(mgmtTargetParticipant)
		.onConflictDoUpdate({ target: schema.singleParticipant.id, set: mgmtTargetParticipant });

	const accountTargetParticipant = {
		...makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_ACCOUNT_TARGET_USER_ID
			),
			applied: true
		}),
		id: E2E_ACCOUNT_TARGET_SINGLE_PARTICIPANT_ID
	};
	await db.insert(schema.singleParticipant).values(accountTargetParticipant).onConflictDoUpdate({
		target: schema.singleParticipant.id,
		set: accountTargetParticipant
	});

	const accountAdminParticipant = {
		...makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_ACCOUNT_ADMIN_USER_ID
			),
			applied: true
		}),
		id: E2E_ACCOUNT_ADMIN_SINGLE_PARTICIPANT_ID
	};
	await db.insert(schema.singleParticipant).values(accountAdminParticipant).onConflictDoUpdate({
		target: schema.singleParticipant.id,
		set: accountAdminParticipant
	});

	// --- possible duplicate fixture: reset to OPEN on every run, since the spec decides it ---
	await upsertActorUser(E2E_DUPLICATE_EARLIER_USER_ID);
	await db
		.update(schema.user)
		.set({ globalNotes: E2E_DUPLICATE_EARLIER_NOTE, phone: E2E_DUPLICATE_EARLIER_PHONE })
		.where(eq(schema.user.id, E2E_DUPLICATE_EARLIER_USER_ID));
	const possibleDuplicate = {
		id: E2E_POSSIBLE_DUPLICATE_ID,
		// the smaller id first, as the scan stores pairs
		userId: E2E_DUPLICATE_EARLIER_USER_ID,
		candidateId: E2E_MGMT_TARGET_USER_ID,
		score: 0.7,
		reasons: ['birthday', 'name'],
		status: 'OPEN' as const,
		decidedById: null,
		decidedAt: null
	};
	await db
		.insert(schema.possibleDuplicate)
		.values(possibleDuplicate)
		.onConflictDoUpdate({ target: schema.possibleDuplicate.id, set: possibleDuplicate });

	// --- connect-supervisor fixture: a supervisor with a fixed code, and a single participant
	// who isn't connected to them yet, ready to type the code in ---
	const connectSupervisor = {
		id: E2E_SUPERVISOR_ID,
		plansOwnAttendenceAtConference: true,
		conferenceParticipantId: await upsertParticipant(
			db,
			conference.id,
			E2E_SUPERVISOR_FOR_CONNECT_USER_ID
		),
		connectionCode: E2E_SUPERVISOR_CONNECTION_CODE
	};
	await db
		.insert(schema.conferenceSupervisor)
		.values(connectSupervisor)
		.onConflictDoUpdate({ target: schema.conferenceSupervisor.id, set: connectSupervisor });
	const connectParticipant = {
		...makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_CONNECT_PARTICIPANT_ID
			),
			applied: false
		}),
		id: E2E_CONNECT_SINGLE_PARTICIPANT_ID
	};
	await db
		.insert(schema.singleParticipant)
		.values(connectParticipant)
		.onConflictDoUpdate({ target: schema.singleParticipant.id, set: connectParticipant });

	// pre-linked to the same supervisor (via seed, not the connect-supervisor test's own
	// mutation) so the group-payment default selection has more than just the supervisor.
	const supervisedParticipant = {
		...makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_SUPERVISED_PARTICIPANT_USER_ID
			),
			applied: false
		}),
		id: E2E_SUPERVISED_SINGLE_PARTICIPANT_ID
	};
	await db
		.insert(schema.singleParticipant)
		.values(supervisedParticipant)
		.onConflictDoUpdate({ target: schema.singleParticipant.id, set: supervisedParticipant });
	await db
		.insert(schema.supervision)
		.values({ a: E2E_SUPERVISOR_ID, b: supervisedParticipant.conferenceParticipantId })
		.onConflictDoNothing();

	// --- assignment fixture: a real delegation the admin assigns a nation to ---
	const assignmentDelegation = {
		...makeSeedDelegation({ conferenceId: conference.id, applied: true }),
		id: E2E_ASSIGNMENT_DELEGATION_ID,
		entryCode: 'ASSIGN'
	};
	await db
		.insert(schema.delegation)
		.values(assignmentDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: assignmentDelegation });
	const assignmentDelegationMember = {
		...makeSeedDelegationMember({
			delegationId: assignmentDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_ASSIGNMENT_DELEGATE_USER_ID
			),
			isHeadDelegate: true
		}),
		id: 'e2e00000delegationmember0001'
	};
	await db
		.insert(schema.delegationMember)
		.values(assignmentDelegationMember)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: assignmentDelegationMember });

	// The assignment specs plan their changes in the draft; whatever a failed run left there would
	// end up in the next run's apply.
	await db
		.delete(schema.assignmentUnit)
		.where(eq(schema.assignmentUnit.conferenceId, conference.id));
	await db
		.delete(schema.assignmentSingleRole)
		.where(
			inArray(
				schema.assignmentSingleRole.singleParticipantId,
				db
					.select({ id: schema.singleParticipant.id })
					.from(schema.singleParticipant)
					.innerJoin(
						schema.conferenceParticipant,
						eq(schema.singleParticipant.conferenceParticipantId, schema.conferenceParticipant.id)
					)
					.where(eq(schema.conferenceParticipant.conferenceId, conference.id))
			)
		);

	// --- split fixture: a 2-member delegation for the delegation-splitting assignment path ---
	// Applying a split moves the members into brand new delegations, which conflicts with the
	// per-conference user uniqueness if a previous test run already moved these users into a (now
	// orphaned) child delegation - clear their membership first so this stays idempotent across
	// repeated runs.
	await db.delete(schema.delegationMember).where(
		inArray(
			schema.delegationMember.conferenceParticipantId,
			db
				.select({ id: schema.conferenceParticipant.id })
				.from(schema.conferenceParticipant)
				.where(
					and(
						eq(schema.conferenceParticipant.conferenceId, conference.id),
						inArray(schema.conferenceParticipant.userId, [
							E2E_SPLIT_MEMBER_1_ID,
							E2E_SPLIT_MEMBER_2_ID
						])
					)
				)
		)
	);
	const splitDelegation = {
		...makeSeedDelegation({ conferenceId: conference.id, applied: true }),
		id: E2E_SPLIT_DELEGATION_ID,
		entryCode: 'SPLITX'
	};
	await db
		.insert(schema.delegation)
		.values(splitDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: splitDelegation });
	for (const [i, userId] of [E2E_SPLIT_MEMBER_1_ID, E2E_SPLIT_MEMBER_2_ID].entries()) {
		const member = {
			...makeSeedDelegationMember({
				delegationId: splitDelegation.id,
				conferenceParticipantId: await upsertParticipant(db, conference.id, userId),
				isHeadDelegate: i === 0
			}),
			// Their own ids: `…member0004` belongs to the committee-assignment fixture below, whose
			// upsert used to move the second split member out of this delegation.
			id: `e2e00000delegationmembersplit${i + 1}`
		};
		await db
			.insert(schema.delegationMember)
			.values(member)
			.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });
	}

	// --- delegation preferences fixture: nations with plenty of seats to pick as preferences ---
	for (let i = 0; i < E2E_PREFS_NATION_ALPHA3S.length; i++) {
		await upsertNation(E2E_PREFS_NATION_ALPHA3S[i], E2E_PREFS_NATION_ALPHA2S[i]);
	}
	const prefsCommittee = {
		...makeSeedCommittee({ conferenceId: conference.id }),
		id: E2E_PREFS_COMMITTEE_ID,
		name: 'E2E Preferences Committee',
		abbreviation: 'PREF',
		numOfSeatsPerDelegation: 3
	};
	await db
		.insert(schema.committee)
		.values(prefsCommittee)
		.onConflictDoUpdate({ target: schema.committee.id, set: prefsCommittee });
	// The committee page's nation is offered in the wish pool too, where it has to seat a delegation
	// of two like the others
	await seatNations(db, prefsCommittee, [
		...E2E_PREFS_NATION_ALPHA3S,
		E2E_COMMITTEE_UI_NATION_ALPHA3
	]);

	const wishesDelegation = {
		...makeSeedDelegation({ conferenceId: conference.id, applied: false }),
		id: E2E_WISHES_DELEGATION_ID,
		entryCode: 'WISHES'
	};
	await db
		.insert(schema.delegation)
		.values(wishesDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: wishesDelegation });
	await db
		.delete(schema.roleApplication)
		.where(eq(schema.roleApplication.delegationId, E2E_WISHES_DELEGATION_ID));

	// --- paper fixture: a delegation already assigned to the committee/nation, ready to submit ---
	const paperDelegation = {
		...makeSeedDelegation({ conferenceId: conference.id, applied: true }),
		id: E2E_PAPER_DELEGATION_ID,
		entryCode: 'PAPERS',
		assignedRoleId: await upsertNationRole(db, conference.id, E2E_NATION_ALPHA3)
	};
	await db
		.insert(schema.delegation)
		.values(paperDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: paperDelegation });
	const paperDelegationMember = {
		...makeSeedDelegationMember({
			delegationId: paperDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_PAPER_DELEGATE_USER_ID
			),
			assignedCommitteeId: committee.id,
			isHeadDelegate: true
		}),
		id: 'e2e00000delegationmember0002'
	};
	await db
		.insert(schema.delegationMember)
		.values(paperDelegationMember)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: paperDelegationMember });

	// --- draft paper fixture: ready for paper-editing.spec.ts to edit and submit ---
	const draftPaper = {
		id: E2E_DRAFT_PAPER_ID,
		type: 'POSITION_PAPER' as const,
		status: 'DRAFT' as const,
		authorParticipantId: paperDelegationMember.conferenceParticipantId,
		delegationId: paperDelegation.id,
		agendaItemId: E2E_AGENDA_ITEM_ID,
		firstSubmittedAt: null
	};
	await db
		.insert(schema.paper)
		.values(draftPaper)
		.onConflictDoUpdate({ target: schema.paper.id, set: draftPaper });
	// Make the fixture idempotent across runs against a persistent database. A previous run
	// submits this paper (and paper-review.spec can leave an accepted version behind), which
	// adds PaperVersion rows and sets firstSubmittedAt - after which the app treats a further
	// submit as a REVISED resubmission rather than SUBMITTED. Drop every version so the paper
	// starts each run as a never-submitted draft. Reviews cascade with their version.
	await db.delete(schema.paperVersion).where(eq(schema.paperVersion.paperId, draftPaper.id));
	const draftPaperVersion = {
		id: E2E_DRAFT_PAPER_VERSION_ID,
		version: 1,
		status: 'DRAFT' as const,
		// The app stores the editor doc as a JSON *string* inside the jsonb column (see
		// paperhub/[paperId] save path), and `PaperVersion.contentHash` md5-hashes that value
		// directly - handing it a raw object makes hash-wasm throw "Invalid data type!" and
		// nulls the whole `paper` query. Match the app's real storage format.
		content: JSON.stringify({
			type: 'doc',
			content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Seeded draft content.' }] }]
		}),
		paperId: draftPaper.id
	};
	await db
		.insert(schema.paperVersion)
		.values(draftPaperVersion)
		.onConflictDoUpdate({ target: schema.paperVersion.id, set: draftPaperVersion });

	// --- working paper fixtures: drafts for working-paper.spec.ts to open in the resolution editor ---
	await seedWorkingPapers(db, {
		authorParticipantId: paperDelegationMember.conferenceParticipantId,
		delegationId: paperDelegation.id,
		agendaItemId: E2E_AGENDA_ITEM_ID
	});

	// --- second conference, already in PREPARATION, with one assigned participant ---
	const prepConference = {
		...makeSeedConference({ state: 'PREPARATION' }),
		id: E2E_PREP_CONFERENCE_ID,
		title: 'E2E Prep Conference',
		// Its participant sees their role: the assignment is out.
		assignmentReleased: true
	};
	await db
		.insert(schema.conference)
		.values(prepConference)
		.onConflictDoUpdate({ target: schema.conference.id, set: prepConference });
	await upsertNation(E2E_PREP_NATION_ALPHA3, E2E_PREP_NATION_ALPHA2);
	const prepCommittee = {
		...makeSeedCommittee({ conferenceId: prepConference.id }),
		id: E2E_PREP_COMMITTEE_ID,
		name: 'E2E Prep Committee',
		abbreviation: 'PREP',
		numOfSeatsPerDelegation: 1
	};
	await db
		.insert(schema.committee)
		.values(prepCommittee)
		.onConflictDoUpdate({ target: schema.committee.id, set: prepCommittee });
	await seatNations(db, prepCommittee, [E2E_PREP_NATION_ALPHA3]);
	const prepDelegation = {
		...makeSeedDelegation({ conferenceId: prepConference.id, applied: true }),
		id: E2E_PREP_DELEGATION_ID,
		entryCode: 'PREPEC',
		assignedRoleId: await upsertNationRole(db, prepConference.id, E2E_PREP_NATION_ALPHA3)
	};
	await db
		.insert(schema.delegation)
		.values(prepDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: prepDelegation });
	await upsertActorUser(E2E_PREP_PARTICIPANT_USER_ID);
	const prepMember = {
		...makeSeedDelegationMember({
			delegationId: prepDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				prepConference.id,
				E2E_PREP_PARTICIPANT_USER_ID
			),
			isHeadDelegate: true,
			assignedCommitteeId: prepCommittee.id
		}),
		id: 'e2e00000delegationmember0005'
	};
	await db
		.insert(schema.delegationMember)
		.values(prepMember)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: prepMember });
	await upsertActorUser(E2E_PREP_CODELEGATE_USER_ID);
	const prepCodelegate = {
		...makeSeedDelegationMember({
			delegationId: prepDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				prepConference.id,
				E2E_PREP_CODELEGATE_USER_ID
			),
			isHeadDelegate: false,
			assignedCommitteeId: null
		}),
		id: 'e2e00000delegationmember0013'
	};
	await db
		.insert(schema.delegationMember)
		.values(prepCodelegate)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: prepCodelegate });

	const supervisedElsewhere = {
		...makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(
				db,
				prepConference.id,
				E2E_SUPERVISED_PARTICIPANT_USER_ID
			),
			applied: true
		}),
		id: E2E_SUPERVISED_ELSEWHERE_SINGLE_PARTICIPANT_ID
	};
	await db
		.insert(schema.singleParticipant)
		.values(supervisedElsewhere)
		.onConflictDoUpdate({ target: schema.singleParticipant.id, set: supervisedElsewhere });

	// --- survey fixture: a published question with two options, ready to be answered ---
	const surveyQuestion = {
		id: E2E_SURVEY_QUESTION_ID,
		conferenceId: prepConference.id,
		title: E2E_SURVEY_QUESTION_TITLE,
		description: 'Seeded by the e2e suite.',
		draft: false,
		hidden: false,
		showSelectionOnDashboard: true,
		deadline: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
	};
	await db
		.insert(schema.surveyQuestion)
		.values(surveyQuestion)
		.onConflictDoUpdate({ target: schema.surveyQuestion.id, set: surveyQuestion });
	for (const option of [
		{ id: E2E_SURVEY_OPTION_A_ID, title: E2E_SURVEY_OPTION_A_TITLE },
		{ id: E2E_SURVEY_OPTION_B_ID, title: E2E_SURVEY_OPTION_B_TITLE }
	]) {
		const surveyOption = {
			...option,
			questionId: surveyQuestion.id,
			description: 'Seeded option.',
			upperLimit: 0
		};
		await db
			.insert(schema.surveyOption)
			.values(surveyOption)
			.onConflictDoUpdate({ target: schema.surveyOption.id, set: surveyOption });
	}
	const hiddenSurveyQuestion = {
		...surveyQuestion,
		id: E2E_HIDDEN_SURVEY_QUESTION_ID,
		title: 'E2E Hidden Survey',
		hidden: true
	};
	await db
		.insert(schema.surveyQuestion)
		.values(hiddenSurveyQuestion)
		.onConflictDoUpdate({ target: schema.surveyQuestion.id, set: hiddenSurveyQuestion });
	const hiddenSurveyOption = {
		id: E2E_HIDDEN_SURVEY_OPTION_ID,
		title: 'Hidden Option',
		questionId: hiddenSurveyQuestion.id,
		description: 'Seeded option of a hidden question.',
		upperLimit: 0
	};
	await db
		.insert(schema.surveyOption)
		.values(hiddenSurveyOption)
		.onConflictDoUpdate({ target: schema.surveyOption.id, set: hiddenSurveyOption });
	await db
		.delete(schema.surveyAnswer)
		.where(eq(schema.surveyAnswer.questionId, hiddenSurveyQuestion.id));

	// Answers are unique per (questionId, conferenceParticipantId); clearing them keeps the "has not
	// answered yet" precondition true on every run against a persistent database.
	await db.delete(schema.surveyAnswer).where(eq(schema.surveyAnswer.questionId, surveyQuestion.id));

	// The calendar specs add days, tracks and places on every run, all on the same date; nothing
	// seeds any, so the conference starts each run without.
	for (const table of [schema.calendarDay, schema.calendarTrack, schema.place]) {
		await db.delete(table).where(eq(table.conferenceId, E2E_CONFERENCE_ID));
	}

	// The sighting specs rate and exclude applications and take it back at the end; a run that
	// failed halfway would leave the deck coloured for the next one.
	await db
		.delete(schema.assignmentReview)
		.where(eq(schema.assignmentReview.conferenceId, E2E_CONFERENCE_ID));

	// --- committee assignment fixture: a delegation assigned a nation, member needs a committee ---
	const committeeAssignDelegation = {
		...makeSeedDelegation({ conferenceId: conference.id, applied: true }),
		id: E2E_COMMITTEE_ASSIGN_DELEGATION_ID,
		entryCode: 'COMASN',
		assignedRoleId: await upsertNationRole(db, conference.id, E2E_COMMITTEE_ASSIGN_NATION_ALPHA3)
	};
	await db
		.insert(schema.delegation)
		.values(committeeAssignDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: committeeAssignDelegation });
	const committeeAssignMember = {
		...makeSeedDelegationMember({
			delegationId: committeeAssignDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_COMMITTEE_ASSIGN_HEAD_USER_ID
			),
			isHeadDelegate: true,
			assignedCommitteeId: null
		}),
		id: E2E_COMMITTEE_ASSIGN_MEMBER_ID
	};
	await db
		.insert(schema.delegationMember)
		.values(committeeAssignMember)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: committeeAssignMember });

	const committeeUiDelegation = {
		...makeSeedDelegation({ conferenceId: conference.id, applied: true }),
		id: E2E_COMMITTEE_UI_DELEGATION_ID,
		entryCode: 'COMUIS',
		assignedRoleId: await upsertNationRole(db, conference.id, E2E_COMMITTEE_UI_NATION_ALPHA3)
	};
	await db
		.insert(schema.delegation)
		.values(committeeUiDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: committeeUiDelegation });
	const committeeUiMember = {
		...makeSeedDelegationMember({
			delegationId: committeeUiDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_COMMITTEE_UI_HEAD_USER_ID
			),
			isHeadDelegate: true,
			assignedCommitteeId: null
		}),
		id: E2E_COMMITTEE_UI_MEMBER_ID
	};
	await db
		.insert(schema.delegationMember)
		.values(committeeUiMember)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: committeeUiMember });
	const unseatedCommittee = {
		...makeSeedCommittee({ conferenceId: conference.id }),
		id: E2E_UNSEATED_COMMITTEE_ID,
		name: 'E2E Committee Without Italy',
		abbreviation: 'NOIT',
		numOfSeatsPerDelegation: 1
	};
	await db
		.insert(schema.committee)
		.values(unseatedCommittee)
		.onConflictDoUpdate({ target: schema.committee.id, set: unseatedCommittee });
	await seatNations(db, unseatedCommittee, [E2E_NATION_ALPHA3]);
	const fullCommittee = {
		...makeSeedCommittee({ conferenceId: conference.id }),
		id: E2E_FULL_COMMITTEE_ID,
		name: 'E2E Committee Full For Italy',
		abbreviation: 'FULLIT',
		numOfSeatsPerDelegation: 1
	};
	await db
		.insert(schema.committee)
		.values(fullCommittee)
		.onConflictDoUpdate({ target: schema.committee.id, set: fullCommittee });
	await seatNations(db, fullCommittee, [E2E_COMMITTEE_ASSIGN_NATION_ALPHA3]);
	const committeeAssignSeatedMember = {
		...makeSeedDelegationMember({
			delegationId: committeeAssignDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				conference.id,
				E2E_COMMITTEE_ASSIGN_SEATED_USER_ID
			),
			isHeadDelegate: false,
			assignedCommitteeId: fullCommittee.id
		}),
		id: E2E_COMMITTEE_ASSIGN_SEATED_MEMBER_ID
	};
	await db.insert(schema.delegationMember).values(committeeAssignSeatedMember).onConflictDoUpdate({
		target: schema.delegationMember.id,
		set: committeeAssignSeatedMember
	});
	const otherCommitteeAgendaItem = {
		id: E2E_OTHER_COMMITTEE_AGENDA_ITEM_ID,
		title: 'E2E Agenda Item Of Another Committee',
		committeeId: unseatedCommittee.id
	};
	await db.insert(schema.committeeAgendaItem).values(otherCommitteeAgendaItem).onConflictDoUpdate({
		target: schema.committeeAgendaItem.id,
		set: otherCommitteeAgendaItem
	});

	// --- unreleased fixture: assigned in the database, not yet visible to the participant ---
	const unreleasedConference = {
		...makeSeedConference({ state: 'PREPARATION' }),
		id: E2E_UNRELEASED_CONFERENCE_ID,
		title: 'E2E Unreleased Conference',
		assignmentReleased: false,
		assignmentReleasedAt: null
	};
	await db
		.insert(schema.conference)
		.values(unreleasedConference)
		.onConflictDoUpdate({ target: schema.conference.id, set: unreleasedConference });
	await upsertNation(E2E_UNRELEASED_NATION_ALPHA3, E2E_UNRELEASED_NATION_ALPHA2);
	const unreleasedCommittee = {
		...makeSeedCommittee({ conferenceId: unreleasedConference.id }),
		id: E2E_UNRELEASED_COMMITTEE_ID,
		name: 'E2E Unreleased Committee',
		abbreviation: 'UNRL',
		numOfSeatsPerDelegation: 1
	};
	await db
		.insert(schema.committee)
		.values(unreleasedCommittee)
		.onConflictDoUpdate({ target: schema.committee.id, set: unreleasedCommittee });
	await seatNations(db, unreleasedCommittee, [E2E_UNRELEASED_NATION_ALPHA3]);
	const unreleasedDelegation = {
		...makeSeedDelegation({ conferenceId: unreleasedConference.id, applied: true }),
		id: E2E_UNRELEASED_DELEGATION_ID,
		entryCode: 'UNRLSD',
		assignedRoleId: await upsertNationRole(
			db,
			unreleasedConference.id,
			E2E_UNRELEASED_NATION_ALPHA3
		)
	};
	await db
		.insert(schema.delegation)
		.values(unreleasedDelegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: unreleasedDelegation });
	await upsertActorUser(E2E_UNRELEASED_PARTICIPANT_USER_ID);
	const unreleasedMember = {
		...makeSeedDelegationMember({
			delegationId: unreleasedDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				unreleasedConference.id,
				E2E_UNRELEASED_PARTICIPANT_USER_ID
			),
			isHeadDelegate: true,
			assignedCommitteeId: unreleasedCommittee.id
		}),
		id: 'e2e00000delegationmember0006'
	};
	await db
		.insert(schema.delegationMember)
		.values(unreleasedMember)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: unreleasedMember });
	// Its own row id: the shared helper keys rows by user, and the admin is on the main team too.
	const unreleasedTeamMember = {
		...makeSeedTeamMember({
			conferenceId: unreleasedConference.id,
			userId: E2E_ASSIGNMENT_ADMIN_ID,
			role: 'PARTICIPANT_CARE'
		}),
		id: `e2e-team-unreleased-${E2E_ASSIGNMENT_ADMIN_ID}`
	};
	await db
		.insert(schema.teamMember)
		.values(unreleasedTeamMember)
		.onConflictDoUpdate({ target: schema.teamMember.id, set: unreleasedTeamMember });

	// The team's review of the delegation, with a note only participant care may read.
	const unreleasedReview = {
		id: 'e2e00000assignmentreview0001',
		conferenceId: unreleasedConference.id,
		delegationId: unreleasedDelegation.id,
		evaluation: 3,
		note: E2E_UNRELEASED_REVIEW_NOTE
	};
	await db
		.insert(schema.assignmentReview)
		.values(unreleasedReview)
		.onConflictDoUpdate({ target: schema.assignmentReview.id, set: unreleasedReview });

	await upsertActorUser('e2e-unreleased-codelegate');
	const unreleasedCodelegate = {
		...makeSeedDelegationMember({
			delegationId: unreleasedDelegation.id,
			conferenceParticipantId: await upsertParticipant(
				db,
				unreleasedConference.id,
				'e2e-unreleased-codelegate'
			),
			isHeadDelegate: false,
			assignedCommitteeId: null
		}),
		id: E2E_UNRELEASED_CODELEGATE_MEMBER_ID
	};
	await db
		.insert(schema.delegationMember)
		.values(unreleasedCodelegate)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: unreleasedCodelegate });

	// Somebody who withdrew: the participant row stays (papers or payments may name it), and with
	// it the school, but participant care no longer looks after them.
	const formerSchool = {
		id: E2E_UNRELEASED_FORMER_SCHOOL_ID,
		name: 'E2E Schule Ehemalig',
		notes: 'former participant'
	};
	await db
		.insert(schema.school)
		.values(formerSchool)
		.onConflictDoUpdate({ target: schema.school.id, set: formerSchool });
	await upsertActorUser('e2e-unreleased-former');
	await db
		.update(schema.conferenceParticipant)
		.set({ schoolId: formerSchool.id })
		.where(
			eq(
				schema.conferenceParticipant.id,
				await upsertParticipant(db, unreleasedConference.id, 'e2e-unreleased-former')
			)
		);

	await seedSeatPlanning(db);
	await seedSeats(db);
	await seedWaitingListSeats(db);
	await seedAttendance(db);
	await seedPaperScanning(db);
	await seedPostalGuide(db);
	await seedPostalDeadline(db);
	await seedPostalShipments(db);
	await seedInvitationLetters(db);
	await seedMessageStatistics(db);
	await seedDocumentNumbers(db);
	await seedBankTransfers(db);
	await seedEmailPace(db);
	await seedFeatureRequirements(db);
	await seedPaperTypes(db);
	await seedInvitations(db);
	await seedLateSupervisor(db);
	await seedMakeSupervisor(db);
	await seedCountryInfo(db);
	await seedMcp(db);
	await seedMcpSchools(db);
	await seedAiAccess(db);
	await seedReviewDrafts(db);
	await seedNoReview(db);
	await seedReviewFeedback(db);
	await seedReviewerSnippets(db);
	await seedDiscussionPoints(db);
	await seedPaperHubOrder(db);
	await seedPaperHubLoading(db);
	await seedReviewerEdits(db);
	await seedCiteFind(db);
	await seedSeatOverview(db);
	await seedGuide(db);
	await seedMessages(db);
	await seedGroupChats(db);
	await seedTeamFunctionTable(db);
	await seedNextEntries(db);
	await seedTeamOverview(db);
	await seedCalendarFeed(db);
	await seedDataExport(db, { conferenceId: conference.id, decidedById: E2E_MGMT_ADMIN_ID });
	await seedNotifications(db);
	await seedPaperNotifications(db);
	await seedReviewedPapers(db);
	await seedReviewedByMe(db);
	await seedAnnouncements(db);
	await seedConferencePapers(db);
	await seedSupervisedPapers(db);
	await seedSchools(db, { otherConferenceId: E2E_PREP_CONFERENCE_ID });
	await seedSchoolMerge(db);

	console.log(`[e2e seed] ready: conference=${conference.id} role=${role.id}`);
}

if (import.meta.main) {
	await seed();
	process.exit(0);
}
