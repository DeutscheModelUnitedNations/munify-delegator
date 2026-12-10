import {
	snakeCase,
	text,
	timestamp,
	integer,
	date,
	boolean,
	doublePrecision
} from 'drizzle-orm/pg-core';
import { foodPreference, gender } from './users';
import { administrativeStatus } from './participants';
import { paperStatus, paperType } from './papers';
import { conferenceRoleKind } from './roles';
import { chatInbox, chatKind } from './messages';

/**
 * The statistics dashboard's materialized views, created by hand in the
 * `statistics_materialized_views` migration (which documents each one), refreshed by the
 * `refresh-statistics` job and read by `src/api/handlers/statistics/`. `.existing()` keeps drizzle-kit from managing them; a change
 * goes into a new custom migration (`drizzle-kit generate --custom`).
 */
export const statisticsPeople = snakeCase
	.materializedView('statistics_people', {
		conferenceId: text().notNull(),
		kind: text({
			enum: ['DELEGATION_MEMBER', 'SINGLE_PARTICIPANT', 'SUPERVISOR', 'TEAM_MEMBER']
		}).notNull(),
		applied: boolean().notNull(),
		hasRole: boolean().notNull(),
		hasNation: boolean().notNull(),
		hasCommittee: boolean().notNull(),
		accepted: boolean().notNull(),
		attends: boolean().notNull(),
		gender: gender(),
		foodPreference: foodPreference(),
		count: integer().notNull()
	})
	.existing();

export const statisticsDelegations = snakeCase
	.materializedView('statistics_delegations', {
		conferenceId: text().notNull(),
		applied: boolean().notNull(),
		hasRole: boolean().notNull(),
		delegations: integer().notNull(),
		members: integer().notNull()
	})
	.existing();

/** Delegation members and single participants per school, each counted by their own school. */
export const statisticsSchools = snakeCase
	.materializedView('statistics_schools', {
		conferenceId: text().notNull(),
		applied: boolean().notNull(),
		hasRole: boolean().notNull(),
		schoolId: text(),
		school: text(),
		people: integer().notNull()
	})
	.existing();

export const statisticsRegistrationDays = snakeCase
	.materializedView('statistics_registration_days', {
		conferenceId: text().notNull(),
		day: date({ mode: 'string' }).notNull(),
		kind: text({ enum: ['DELEGATION', 'SINGLE_PARTICIPANT', 'SUPERVISOR'] }).notNull(),
		applied: boolean().notNull(),
		hasRole: boolean().notNull(),
		registrations: integer().notNull(),
		members: integer().notNull()
	})
	.existing();

export const statisticsRoleApplications = snakeCase
	.materializedView('statistics_role_applications', {
		conferenceId: text().notNull(),
		roleId: text().notNull(),
		name: text().notNull(),
		icon: text(),
		total: integer().notNull(),
		applied: integer().notNull()
	})
	.existing();

/** Delegations' role wishes per role and wish rank (`statistics_role_wishes` migration). */
export const statisticsRoleWishes = snakeCase
	.materializedView('statistics_role_wishes', {
		conferenceId: text().notNull(),
		roleId: text().notNull(),
		kind: conferenceRoleKind().notNull(),
		nationAlpha3Code: text(),
		name: text(),
		rank: integer().notNull(),
		applied: boolean().notNull(),
		hasRole: boolean().notNull(),
		granted: boolean().notNull(),
		count: integer().notNull()
	})
	.existing();

export const statisticsAges = snakeCase
	.materializedView('statistics_ages', {
		conferenceId: text().notNull(),
		categoryId: text().notNull(),
		categoryType: text({ enum: ['delegationMember', 'singleParticipant'] }).notNull(),
		roleName: text(),
		committeeId: text(),
		committeeName: text(),
		committeeAbbreviation: text(),
		applied: boolean().notNull(),
		hasRole: boolean().notNull(),
		age: integer(),
		count: integer().notNull()
	})
	.existing();

export const statisticsAddresses = snakeCase
	.materializedView('statistics_addresses', {
		conferenceId: text().notNull(),
		applied: boolean().notNull(),
		hasRole: boolean().notNull(),
		country: text(),
		zipPrefix: text(),
		count: integer().notNull()
	})
	.existing();

export const statisticsParticipantStatus = snakeCase
	.materializedView('statistics_participant_status', {
		conferenceId: text().notNull(),
		expected: boolean().notNull(),
		hasStatus: boolean().notNull(),
		paymentStatus: administrativeStatus(),
		postalDone: boolean().notNull(),
		postalProblem: boolean().notNull(),
		didAttend: boolean().notNull(),
		count: integer().notNull()
	})
	.existing();

export const statisticsCommitteeFill = snakeCase
	.materializedView('statistics_committee_fill', {
		conferenceId: text().notNull(),
		committeeId: text().notNull(),
		name: text().notNull(),
		abbreviation: text().notNull(),
		totalSeats: integer().notNull(),
		assignedSeats: integer().notNull()
	})
	.existing();

export const statisticsWaitingList = snakeCase
	.materializedView('statistics_waiting_list', {
		conferenceId: text().notNull(),
		hidden: boolean().notNull(),
		assigned: boolean().notNull(),
		count: integer().notNull()
	})
	.existing();

export const statisticsPapers = snakeCase
	.materializedView('statistics_papers', {
		conferenceId: text().notNull(),
		type: paperType().notNull(),
		status: paperStatus().notNull(),
		hasReview: boolean().notNull(),
		committeeId: text(),
		committeeName: text(),
		committeeAbbreviation: text(),
		count: integer().notNull()
	})
	.existing();

/**
 * The messages section (`statistics_messages` migration): only what participants wrote, never a
 * text or a person.
 */
export const statisticsMessages = snakeCase
	.materializedView('statistics_messages', {
		conferenceId: text().notNull(),
		kind: chatKind().notNull(),
		inbox: chatInbox(),
		/** The committee of a chairs' or consultants' inbox. */
		committeeId: text(),
		chats: integer().notNull(),
		messages: integer().notNull()
	})
	.existing();

/** Participants' messages per kind of chat, local day and hour (the conference's time zone). */
export const statisticsMessageTimes = snakeCase
	.materializedView('statistics_message_times', {
		conferenceId: text().notNull(),
		kind: chatKind().notNull(),
		day: date({ mode: 'string' }).notNull(),
		hour: integer().notNull(),
		messages: integer().notNull()
	})
	.existing();

/** The seated participants by the kinds of chat they wrote in at least once. */
export const statisticsMessageReach = snakeCase
	.materializedView('statistics_message_reach', {
		conferenceId: text().notNull(),
		wroteTeam: boolean().notNull(),
		wroteDirect: boolean().notNull(),
		wroteDelegationGroup: boolean().notNull(),
		wroteCommitteeGroup: boolean().notNull(),
		wroteRoleGroup: boolean().notNull(),
		participants: integer().notNull()
	})
	.existing();

/** How the team inboxes answer: one row per conference with team chats. */
export const statisticsMessageResponses = snakeCase
	.materializedView('statistics_message_responses', {
		conferenceId: text().notNull(),
		answered: integer().notNull(),
		unanswered: integer().notNull(),
		medianSeconds: doublePrecision(),
		waiting: integer().notNull(),
		archived: integer().notNull()
	})
	.existing();

/** Direct messages from the writer's seat (committee, custom role or OTHER) to the reader's. */
export const statisticsMessageNetwork = snakeCase
	.materializedView('statistics_message_network', {
		conferenceId: text().notNull(),
		fromKind: text({ enum: ['COMMITTEE', 'ROLE', 'OTHER'] }).notNull(),
		fromId: text(),
		toKind: text({ enum: ['COMMITTEE', 'ROLE', 'OTHER'] }).notNull(),
		toId: text(),
		messages: integer().notNull()
	})
	.existing();

export const statisticsRefreshedAt = snakeCase
	.materializedView('statistics_refreshed_at', {
		id: integer().notNull(),
		refreshedAt: timestamp({ precision: 3, withTimezone: true }).notNull()
	})
	.existing();
