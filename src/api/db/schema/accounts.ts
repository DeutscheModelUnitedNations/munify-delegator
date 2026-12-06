import { snakeCase, pgEnum, text, index, boolean } from 'drizzle-orm/pg-core';
import { defaultIdAndCreatedAt } from './helpers';
import { user } from './users';
import { conferenceRef } from './conference';

/**
 * What the team changed on somebody's login at the identity provider (Logto), from the user card
 * (`#api/handlers/accountManagement`). The provider holds the account; this only keeps who did
 * what, when and why.
 */

/**
 * What was changed: a new temporary password (or, where the provider cannot make one expire, a
 * link to choose a new one mailed), a second factor or a linked login removed, …
 */
export const accountActionKind = pgEnum('account_action_kind', [
	'PASSWORD_RESET',
	'RESET_LINK_SENT',
	'FACTOR_REMOVED',
	'IDENTITY_UNLINKED',
	'SUSPENDED',
	'UNSUSPENDED',
	'SIGNED_OUT'
]);

/**
 * One change to a person's login, made by a team member of `conferenceId` (where they look after
 * the person) with the reason they gave. Append-only.
 */
export const accountAction = snakeCase.table(
	'account_action',
	{
		...defaultIdAndCreatedAt,
		conferenceId: conferenceRef('cascade'),
		/** Whose login was changed. */
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		/** Who changed it; kept when their account goes. */
		actorId: text().references(() => user.id, { onDelete: 'set null', onUpdate: 'cascade' }),
		kind: accountActionKind().notNull(),
		/** What exactly, for a removed factor its type and name, for an unlinked login its provider. */
		detail: text(),
		/**
		 * False where the provider stopped halfway: `detail` then names what it did (the factors
		 * removed, the sessions ended), a reset password did not expire, a suspension did not end
		 * the sessions.
		 */
		complete: boolean().notNull().default(true),
		/** Why, as the team member wrote it (how they made sure it is the person asking). */
		reason: text().notNull()
	},
	(table) => [
		index('account_action_conference_id_user_id_created_at_idx').on(
			table.conferenceId,
			table.userId,
			table.createdAt
		)
	]
);
