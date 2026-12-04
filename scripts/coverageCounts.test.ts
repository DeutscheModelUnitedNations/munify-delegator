import { describe, expect, test } from 'vitest';
import { capCounts, MAX_COUNT } from './coverageCounts';

describe('capCounts', () => {
	test('caps counts beyond 32 bits, wherever they are', () => {
		const report = {
			'/src/a.ts': {
				s: { '0': 5_063_292_972, '1': 3 },
				f: { '0': 2 ** 40 },
				b: { '0': [2 ** 33, 0] }
			}
		};
		expect(JSON.parse(JSON.stringify(report, capCounts))).toEqual({
			'/src/a.ts': {
				s: { '0': MAX_COUNT, '1': 3 },
				f: { '0': MAX_COUNT },
				b: { '0': [MAX_COUNT, 0] }
			}
		});
	});

	test('leaves counts that fit, and everything else, as they are', () => {
		const report = {
			path: '/src/a.ts',
			s: { '0': MAX_COUNT, '1': 0 },
			statementMap: { '0': { start: { line: 1, column: 0 } } }
		};
		expect(JSON.parse(JSON.stringify(report, capCounts))).toEqual(report);
	});
});
