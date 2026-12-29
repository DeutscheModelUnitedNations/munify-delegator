import { snakeCase, text } from 'drizzle-orm/pg-core';

/**
 * The participant row as a link: the columns `supervisor.user`, `paper.author` and the like lead
 * through. rumble shows a related row only to whoever may read the row between, and whoever may see
 * a supervisor's name may not see their participant row (consents, payment, whether they are of
 * age). Reading the link instead leaves the decision to the rules of both ends. No part of the API.
 *
 * A view over `conference_participant` (migration `participant_link_view`). Declared as a table,
 * because rumble leaves views out, and outside `schema/`, so that drizzle-kit does not create it.
 */
export const participantLink = snakeCase.table('participant_link', {
	id: text().primaryKey(),
	userId: text().notNull(),
	conferenceId: text().notNull(),
	schoolId: text()
});
