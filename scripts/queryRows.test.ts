import { readdirSync, readFileSync } from 'node:fs';
import { buildSchema, parse } from 'graphql';
import { describe, expect, test } from 'vitest';
import { SCHEDULE } from '#api/handlers/calendarFeed/feedScheduleQuery';
import { MAX_ROWS } from '#api/limits';
import { ASSIGNMENT_QUERY } from '#api/mcp/curatedReads';
import { PAPER_QUEUE_QUERY } from '#api/mcp/paperQueue';
import { PAPER_REVIEWS_QUERY } from '#api/mcp/paperReviews';
import { clientQueryRows, documentRows } from './queryRows';

const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' })
	.map((path) => `src/${path}`)
	.filter(
		(path) => /\.(ts|svelte)$/.test(path) && !/\.test\.ts$|rumbleClient|paraglide/.test(path)
	);

describe('the rows the queries of the app can return', () => {
	const queries = clientQueryRows({ paths: sources, schema });

	test('reads the queries', () => {
		expect(queries.length).toBeGreaterThan(800);
	});

	test('fit into what the API allows', () => {
		expect(
			queries.filter(({ rows }) => rows > MAX_ROWS).map(({ at, rows }) => `${at}: ${rows}`)
		).toEqual([]);
	});

	test.each([
		['the calendar file', SCHEDULE],
		['the assignment tool', parse(ASSIGNMENT_QUERY)],
		['the paper queue tool', parse(PAPER_QUEUE_QUERY)],
		['the paper reviews tool', parse(PAPER_REVIEWS_QUERY)]
	])('fit for %s', (_, document) => {
		expect(documentRows({ document, schema })).toBeLessThanOrEqual(MAX_ROWS);
	});
});

describe('documentRows', () => {
	const rows = (query: string) => documentRows({ document: parse(query), schema });

	// the figures the API itself answered for these documents
	test.each([
		['{ conferences { roles { id } } }', 1_001_000],
		['{ conferences(limit: 200) { roles(limit: 10000) { id } } }', 200_200],
		[
			'{ conferences(limit: 200) { roles(limit: 1000) { conference { id } nation { alpha3Code } } } }',
			600_200
		]
	])('counts %s as the API does', (query, expected) => {
		expect(rows(query)).toBe(expected);
	});
});
