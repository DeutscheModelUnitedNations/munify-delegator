import type { ColumnPolicy, TableEntry, TableName } from './registry';
import type { Pseudonyms } from './pseudonyms';
import type { ExportSubject } from './subject';

/** A table's rows as they go into the export: only the columns the registry keeps, pseudonymised. */
export type ExportedRows = Record<string, unknown>[];

/** One row as the export writes it, following the column policies. */
export function shapeRow({
	row,
	columns,
	pseudonyms
}: {
	row: Record<string, unknown>;
	columns: Record<string, ColumnPolicy>;
	pseudonyms: Pseudonyms;
}): Record<string, unknown> {
	const shaped: Record<string, unknown> = {};
	for (const [column, policy] of Object.entries(columns)) {
		if (policy === 'keep') shaped[column] = row[column];
		else if ('pseudonym' in policy) shaped[column] = pseudonyms.of(row[column], policy.pseudonym);
	}
	return shaped;
}

/**
 * The person's rows of every exported table, shaped, in the registry's order. Tables without rows
 * are left out. One table after the other, so an export holds one connection at a time.
 */
export async function collectTables({
	registry,
	subject,
	pseudonyms
}: {
	registry: Partial<Record<TableName, TableEntry>>;
	subject: ExportSubject;
	pseudonyms: Pseudonyms;
}): Promise<{ table: TableName; title: string; rows: ExportedRows }[]> {
	const collected: { table: TableName; title: string; rows: ExportedRows }[] = [];
	for (const [table, entry] of tableEntries(registry)) {
		if (entry?.kind !== 'export') continue;
		const rows = await entry.rows(subject);
		if (rows.length === 0) continue;
		collected.push({
			table,
			title: entry.title(),
			rows: rows.map((row) => shapeRow({ row, columns: entry.columns, pseudonyms }))
		});
	}
	return collected;
}

/** The registry's entries with their table names typed. */
function tableEntries(registry: Partial<Record<TableName, TableEntry>>) {
	return Object.entries(registry).filter((entry): entry is [TableName, TableEntry | undefined] =>
		Object.hasOwn(registry, entry[0])
	);
}
