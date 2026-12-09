import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contentIssues, fieldsOf } from '#lib/documents/schema';
import { answerIssues } from '#lib/documents/answers';
import { canonicalJson, versionHash } from '#lib/documents/fingerprint';
import {
	PAPER_RECORD_CONTENT,
	PAPER_RECORD_PHOTO,
	PAPER_RECORD_READINGS,
	PAPER_RECORD_STATUSES,
	PAPER_RECORD_TITLE,
	paperRecordAnswer,
	paperRecordFieldId
} from './paperRecord';

const migration = readFileSync('drizzle/20261208002438_digital_documents/migration.sql', 'utf8');
const sqlText = (value: string) => `'${value.replaceAll("'", "''")}'`;

describe('the paper registration record', () => {
	it('can be published and takes recorded values as answers', () => {
		expect(contentIssues({ content: PAPER_RECORD_CONTENT, kind: 'SIGNED' })).toEqual([]);
		expect(fieldsOf(PAPER_RECORD_CONTENT)).toHaveLength(4 + PAPER_RECORD_READINGS.length);
		const answers = {
			[paperRecordFieldId(1)]: paperRecordAnswer({
				field: PAPER_RECORD_STATUSES[0],
				value: 'DONE'
			}),
			[paperRecordFieldId(4)]: paperRecordAnswer({
				field: PAPER_RECORD_PHOTO,
				value: 'NOT_ALLOWED'
			})
		};
		expect(
			answerIssues({
				content: PAPER_RECORD_CONTENT,
				facts: { minor: true, participation: 'DELEGATE' },
				answers
			})
		).toEqual([]);
		expect(paperRecordAnswer({ field: PAPER_RECORD_PHOTO, value: 'SOMETHING' })).toBeUndefined();
	});

	it('is what the migration inserted, with the hash publishing it gives', async () => {
		expect(migration).toContain(sqlText(PAPER_RECORD_TITLE));
		expect(migration).toContain(`${sqlText(canonicalJson(PAPER_RECORD_CONTENT))}::jsonb`);
		const hash = await versionHash({
			content: PAPER_RECORD_CONTENT,
			title: PAPER_RECORD_TITLE,
			referencedHashes: []
		});
		expect(migration).toContain(sqlText(hash));
	});

	it('answers every value the migration maps with the option the migration names', () => {
		const option = (field: Parameters<typeof paperRecordAnswer>[0]['field'], value: string) =>
			sqlText(paperRecordAnswer({ field, value }) ?? '');
		for (const field of [...PAPER_RECORD_STATUSES, PAPER_RECORD_PHOTO])
			for (const [value] of field.values)
				expect(migration).toContain(`WHEN ${sqlText(value)} THEN ${option(field, value)}`);
		for (const field of PAPER_RECORD_READINGS)
			for (const [value] of field.values)
				expect(migration).toContain(
					`(${sqlText(field.key)}, ${sqlText(value)}, ${sqlText(paperRecordFieldId(field.n))}, ${option(field, value)})`
				);
	});
});
