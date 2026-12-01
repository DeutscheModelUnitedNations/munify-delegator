import { getTableColumns, is } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, test, vi } from 'vitest';
import * as schema from '#api/db/schema/index';

vi.mock('#api/db/db', () => ({ db: {} }));

const { EXPORT_REGISTRY } = await import('./registry');

const tables = Object.entries(schema).flatMap(([name, value]) =>
	is(value, PgTable) ? [{ name, table: value }] : []
);
const registry: Record<string, (typeof EXPORT_REGISTRY)[keyof typeof EXPORT_REGISTRY]> =
	EXPORT_REGISTRY;

describe('the data export registry', () => {
	test('decides about every table of the schema, and only about those', () => {
		expect(Object.keys(registry).toSorted()).toEqual(tables.map(({ name }) => name).toSorted());
	});

	test.each(tables)('has a policy for every column of $name', ({ name, table }) => {
		const entry = registry[name];
		if (entry.kind === 'exclude') return;
		expect(Object.keys(entry.columns).toSorted()).toEqual(
			Object.keys(getTableColumns(table)).toSorted()
		);
	});

	test('gives a reason for every table and column it leaves out', () => {
		for (const entry of Object.values(registry)) {
			if (entry.kind === 'exclude') {
				expect(entry.reason.trim()).not.toBe('');
				continue;
			}
			for (const policy of Object.values(entry.columns)) {
				if (typeof policy === 'object' && 'omit' in policy) expect(policy.omit.trim()).not.toBe('');
			}
		}
	});

	test('exports the account, every part in a conference and what the team wrote about them', () => {
		for (const name of [
			'user',
			'conferenceParticipant',
			'delegationMember',
			'singleParticipant',
			'conferenceSupervisor',
			'waitingListEntry',
			'teamMember',
			'assignmentReview',
			'paperReview',
			'chatMessage',
			'postalScan',
			'paymentTransaction',
			'emailLog'
		]) {
			expect(registry[name].kind, name).toBe('export');
		}
		const user = registry.user;
		expect(user.kind === 'export' && user.columns.globalNotes).toBe('keep');
	});

	test('pseudonymises who reviewed and noted, and leaves secrets out', () => {
		const columnOf = (table: string, column: string) => {
			const entry = registry[table];
			return entry.kind === 'export' ? entry.columns[column] : undefined;
		};
		expect(columnOf('paperReview', 'reviewerId')).toEqual({ pseudonym: 'reviewer' });
		expect(columnOf('paperReviewDraft', 'reviewerId')).toEqual({ pseudonym: 'reviewer' });
		expect(columnOf('chatReport', 'reporterUserId')).toEqual({ pseudonym: 'person' });
		expect(columnOf('scannerAccess', 'passwordHash')).toHaveProperty('omit');
		expect(columnOf('teamMemberInvitation', 'token')).toHaveProperty('omit');
		expect(columnOf('storedFile', 'key')).toHaveProperty('omit');
		expect(columnOf('calendarFeed', 'id')).toHaveProperty('omit');
		// what an assistant was asked can name other people
		expect(columnOf('mcpAuditEntry', 'arguments')).toHaveProperty('omit');
		expect(columnOf('mcpAuditEntry', 'message')).toHaveProperty('omit');
		// a row selected for one of two actors names the other
		expect(columnOf('guideOutline', 'draftUpdatedById')).toEqual({ pseudonym: 'team' });
		expect(columnOf('guideOutline', 'publishedById')).toEqual({ pseudonym: 'team' });
	});
});
