import { describe, expect, it } from 'vitest';
import {
	conditionSchema,
	documentConditionSchema,
	factKeysOf,
	evaluate,
	fieldsReadBy,
	isConditionTooDeep,
	type Condition
} from './conditions';

const facts = { minor: true, participation: 'DELEGATE' } as const;

describe('evaluate', () => {
	it('holds without a condition', () => {
		expect(evaluate({ condition: undefined, facts, answers: {} })).toBe(true);
	});

	it('reads the facts', () => {
		expect(evaluate({ condition: { minor: true }, facts, answers: {} })).toBe(true);
		expect(evaluate({ condition: { minor: false }, facts, answers: {} })).toBe(false);
		expect(
			evaluate({ condition: { participation: ['SINGLE', 'DELEGATE'] }, facts, answers: {} })
		).toBe(true);
		expect(evaluate({ condition: { participation: ['SUPERVISOR'] }, facts, answers: {} })).toBe(
			false
		);
	});

	it('reads answers', () => {
		const answers = { a: true, b: ['x', 'y'], c: 'x', d: '  ' };
		expect(evaluate({ condition: { field: 'a', equals: true }, facts, answers })).toBe(true);
		expect(evaluate({ condition: { field: 'b', includes: 'y' }, facts, answers })).toBe(true);
		expect(evaluate({ condition: { field: 'c', includes: 'x' }, facts, answers })).toBe(true);
		expect(evaluate({ condition: { field: 'd', filled: true }, facts, answers })).toBe(false);
		expect(evaluate({ condition: { field: 'missing', filled: false }, facts, answers })).toBe(true);
	});

	it('combines', () => {
		const condition: Condition = {
			all: [{ minor: true }, { any: [{ participation: ['SINGLE'] }, { not: { minor: false } }] }]
		};
		expect(evaluate({ condition, facts, answers: {} })).toBe(true);
		expect(evaluate({ condition, facts: { ...facts, minor: false }, answers: {} })).toBe(false);
	});
});

describe('conditionSchema', () => {
	it('refuses unknown shapes and empty combinations', () => {
		expect(conditionSchema.safeParse({ all: [] }).success).toBe(false);
		expect(conditionSchema.safeParse({ field: 'a' }).success).toBe(false);
		expect(conditionSchema.safeParse({ minor: true, extra: 1 }).success).toBe(false);
		expect(conditionSchema.safeParse({ participation: ['TEAM'] }).success).toBe(false);
		expect(conditionSchema.safeParse({ not: { field: 'a', filled: true } }).success).toBe(true);
	});
});

describe('fieldsReadBy and depth', () => {
	it('lists every field read, at any depth', () => {
		expect(
			fieldsReadBy({ all: [{ field: 'a', filled: true }, { not: { field: 'b', equals: 1 } }] })
		).toEqual(['a', 'b']);
	});

	it('refuses deep nesting', () => {
		let condition: Condition = { minor: true };
		for (let i = 0; i < 6; i++) condition = { not: condition };
		expect(isConditionTooDeep(condition)).toBe(true);
	});
});

describe('document conditions', () => {
	it('read facts only, and know which facts they hold for', () => {
		expect(documentConditionSchema.safeParse({ minor: true }).success).toBe(true);
		expect(documentConditionSchema.safeParse({ field: 'x', filled: true }).success).toBe(false);
		expect(factKeysOf(null)).toHaveLength(6);
		expect(factKeysOf({ all: [{ minor: false }, { participation: ['SUPERVISOR'] }] })).toEqual([
			'SUPERVISOR:false'
		]);
	});
});
