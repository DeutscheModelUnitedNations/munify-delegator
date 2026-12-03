import { describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { ColumnMeta } from '#lib/dataGrid/columnTypes';

const committeeFindMany = vi.fn();
const roleFindMany = vi.fn();
vi.mock('#api/db/db', () => ({
	db: {
		query: {
			committee: { findMany: committeeFindMany },
			conferenceRole: { findMany: roleFindMany }
		}
	}
}));

const { teamMembersSource } = await import('./teamMembers');

const dialect = new PgDialect();

/** The rows statement selecting the columns given, as SQL text and its parameters */
function rowsFor(columns: ColumnMeta[]) {
	return dialect.sqlToQuery(
		teamMembersSource.rows({
			conferenceId: 'conf',
			access: { teamDetails: true },
			uses: new Set(),
			columns
		})
	);
}

describe('teamMembersSource', () => {
	it('reads a committee column from the chair and consultant keys of the member', () => {
		const { sql, params } = rowsFor([{ id: 'committee:c1', type: 'enum' }]);
		expect(sql).toContain("then 'CHAIR_CONSULTANT'");
		expect(sql).toContain('as "committee:c1"');
		expect(params).toEqual(expect.arrayContaining(['CHAIR:c1', 'CONSULTANT:c1']));
	});

	it('reads a role column as whether the member supports the role', () => {
		const { sql, params } = rowsFor([{ id: 'roleSupport:r1', type: 'boolean' }]);
		expect(sql).toContain('= any(fn.keys)) as "roleSupport:r1"');
		expect(params).toContain('ROLE_SUPPORT:r1');
	});

	it('reads the shared columns as they are and an unknown one as null', () => {
		const { sql } = rowsFor([
			{ id: 'family_name', type: 'text' },
			{ id: 'unknown', type: 'text' }
		]);
		expect(sql).toContain('u.family_name as "family_name"');
		expect(sql).toContain('null as "unknown"');
	});

	it('adds a column per committee and custom role of the conference', async () => {
		committeeFindMany.mockResolvedValue([{ id: 'c1' }]);
		roleFindMany.mockResolvedValue([{ id: 'r1' }]);
		const ids = (await teamMembersSource.columnsIn?.('conf'))?.map((column) => column.id);
		expect(ids).toEqual(expect.arrayContaining(['committee:c1', 'roleSupport:r1', 'functions']));
		expect(roleFindMany).toHaveBeenCalledWith(
			expect.objectContaining({ where: { conferenceId: 'conf', kind: 'CUSTOM' } })
		);
	});
});
