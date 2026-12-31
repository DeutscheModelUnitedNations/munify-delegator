import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { dateArg, jsonDocument, toDate, validated } from './argSchemas';

const schema = jsonDocument({
	schema: z.object({ name: z.string() }),
	malformed: () => 'malformed',
	invalid: (details) => `invalid: ${details}`
});

const messages = (value: unknown) =>
	schema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];

describe('jsonDocument', () => {
	it('takes the document as a JSON string or already parsed', () => {
		expect(schema.parse('{"name":"a"}')).toEqual({ name: 'a' });
		expect(schema.parse({ name: 'a' })).toEqual({ name: 'a' });
	});

	it('refuses text that is not JSON', () => {
		expect(messages('{nope')).toEqual(['malformed']);
	});

	it('refuses a document that does not fit, with one issue naming the details', () => {
		const [message, ...rest] = messages({ name: 1 });
		expect(rest).toEqual([]);
		expect(message).toMatch(/^invalid: .*name/s);
	});
});

describe('validated', () => {
	const even = z.number().refine((n) => n % 2 === 0, { error: 'even numbers only' });

	it('answers each argument as its schema gives it and keeps the others', () => {
		expect(validated({ args: { day: '2026-01-02', id: 'a' }, each: { day: dateArg } })).toEqual({
			day: new Date('2026-01-02'),
			id: 'a'
		});
	});

	it('leaves out what was left out, unless its schema gives it a value', () => {
		const args: { n?: number; m?: number } = {};
		expect(validated({ args, each: { n: even.optional(), m: even.default(4) } })).toEqual({ m: 4 });
		expect('n' in validated({ args, each: { n: even.optional() } })).toBe(false);
	});

	it('refuses with the words of the schema', () => {
		expect(() => validated({ args: { n: 3 }, each: { n: even } })).toThrow('even numbers only');
	});

	it('checks all of them together after each', () => {
		const whole = z.looseObject({ n: z.number().max(4, { error: 'too many' }) });
		const each = { n: z.string().transform(Number) };
		expect(validated({ args: { n: '4', id: 'a' }, each, whole })).toEqual({ n: 4, id: 'a' });
		expect(() => validated({ args: { n: '5' }, each, whole })).toThrow('too many');
	});
});

describe('toDate', () => {
	it('keeps null and undefined apart', () => {
		expect(toDate('2026-01-02')).toEqual(new Date('2026-01-02'));
		expect(toDate(null)).toBeNull();
		expect(toDate(undefined)).toBeUndefined();
	});
});
