import { describe, expect, test } from 'vitest';
import { currentPage } from './pagination';

describe('currentPage', () => {
	test('is the page asked for while it exists', () => {
		expect(currentPage({ wanted: 2, total: 101, pageSize: 50 })).toBe(2);
	});

	test('is the last page once the one asked for lies past the end', () => {
		expect(currentPage({ wanted: 7, total: 100, pageSize: 50 })).toBe(1);
	});

	test('is the first page for an empty list and for nonsense from a URL', () => {
		expect(currentPage({ wanted: 3, total: 0, pageSize: 50 })).toBe(0);
		expect(currentPage({ wanted: -1, total: 100, pageSize: 50 })).toBe(0);
	});
});
