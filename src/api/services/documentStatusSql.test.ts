import { readFileSync } from 'node:fs';
import { sql } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import { DOCUMENT_SUMMARY_ORDER } from '#lib/documents/status';
import { ageAtConferenceSql, documentsStatusSql, minorAtConferenceSql } from './documentStatusSql';

// The statistics view (`statistics_participant_status`) is SQL frozen in its migration: it cannot
// call `documentsStatusSql`, so it holds a copy, which must not drift from it.
const migration = readFileSync('drizzle/20261208002438_digital_documents/migration.sql', 'utf8');
const view = migration.slice(
	migration.indexOf('CREATE MATERIALIZED VIEW "statistics_participant_status"'),
	migration.indexOf('WITH DATA', migration.indexOf('CREATE MATERIALIZED VIEW'))
);
const oneLine = (text: string) => text.replace(/\s+/g, ' ');

describe('the statistics view’s documents status', () => {
	it('is documentsStatusSql, as the view names its columns', () => {
		const { sql: summary, params } = new PgDialect().sqlToQuery(
			documentsStatusSql({
				participantId: sql.raw('ps.participant_id'),
				conferenceId: sql.raw('ps.conference_id'),
				participation: sql.raw('ps.participation'),
				minor: minorAtConferenceSql({
					birthday: sql.raw('u.birthday'),
					conference: sql.raw('conf')
				})
			})
		);
		expect(params).toEqual([]);
		expect(oneLine(view)).toContain(oneLine(summary));
	});

	it('ranks the documents as DOCUMENT_SUMMARY_ORDER and leaves reset signatures open', () => {
		const order = /array_position\(array\[([^\]]*)\]/.exec(view)?.[1];
		expect(order?.split(',').map((status) => status.trim().replaceAll("'", ''))).toEqual(
			DOCUMENT_SUMMARY_ORDER
		);
		expect(view).toContain("ds.invalidated_reason is distinct from 'RESET'");
	});
});

describe('ageAtConferenceSql', () => {
	it('counts whole years between the birthday and the first day, as calendar days', () => {
		const { sql: age, params } = new PgDialect().sqlToQuery(
			ageAtConferenceSql({ birthday: sql.raw('u.birthday'), conference: sql.raw('c') })
		);
		expect(params).toEqual([]);
		expect(age).toBe("date_part('year', age(c.start_conference::date, u.birthday::date))");
	});
});
