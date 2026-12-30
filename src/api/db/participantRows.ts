import { inArray } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { db, schema } from './db';
import { whereRows } from './whereRows';

/**
 * The rows of somebody's part in a conference (delegate, single participant, supervisor), as a
 * condition for `whereRows` and `allowedSql`: those filter on a table's own columns only, and these
 * tables name conference and person through the participant row.
 */
export function ofParticipants(filter: { conferenceId: string; userId?: string }) {
	const participants = db
		.select({ id: schema.conferenceParticipant.id })
		.from(schema.conferenceParticipant)
		.where(whereRows({ table: schema.conferenceParticipant, filter }));
	return {
		RAW: (row: { conferenceParticipantId: AnyPgColumn }) =>
			inArray(row.conferenceParticipantId, participants)
	};
}
