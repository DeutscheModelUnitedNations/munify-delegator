import { describe, expect, it } from 'vitest';
import type { DocumentField } from '#lib/documents/schema';
import {
	answerFromInput,
	inputAttrsOf,
	inputValueOf,
	selectedOptions,
	toggledOption
} from './fieldInput';

const base = { fieldId: 'f', label: 'L', required: false };
const number: DocumentField = { ...base, fieldType: 'number', integer: true, min: 1, max: 9 };
const text: DocumentField = { ...base, fieldType: 'text', multiline: false, maxLength: 20 };
const date: DocumentField = { ...base, fieldType: 'date', min: '2026-01-01' };
const checkbox: DocumentField = { ...base, fieldType: 'checkbox' };
const choice = (multiple: boolean): DocumentField => ({
	...base,
	fieldType: 'choice',
	multiple,
	options: [
		{ optionId: 'a', label: 'A' },
		{ optionId: 'b', label: 'B' }
	]
});

describe('field inputs', () => {
	it('gives each kind of input its attributes', () => {
		expect(inputAttrsOf(number)).toEqual({ type: 'number', step: 1, min: 1, max: 9 });
		expect(inputAttrsOf({ ...number, integer: false })).toMatchObject({ step: 'any' });
		expect(inputAttrsOf(text)).toEqual({ type: 'text', maxlength: 20 });
		expect(inputAttrsOf(date)).toEqual({ type: 'date', min: '2026-01-01', max: undefined });
		expect(inputAttrsOf(checkbox)).toEqual({});
	});

	it('shows only answers of the field’s kind', () => {
		expect(inputValueOf({ field: number, value: 3 })).toBe(3);
		expect(inputValueOf({ field: number, value: 'x' })).toBe('');
		expect(inputValueOf({ field: text, value: 'hi' })).toBe('hi');
		expect(inputValueOf({ field: text, value: 3 })).toBe('');
	});

	it('reads raw input as an answer', () => {
		expect(answerFromInput({ field: text, raw: ' ' })).toBeUndefined();
		expect(answerFromInput({ field: text, raw: 'x' })).toBe('x');
		expect(answerFromInput({ field: number, raw: '4.5' })).toBe(4.5);
		expect(answerFromInput({ field: number, raw: 'e' })).toBeUndefined();
	});

	it('ticks options of a single and a multiple choice', () => {
		expect(selectedOptions(['a'])).toEqual(['a']);
		expect(selectedOptions('b')).toEqual(['b']);
		expect(selectedOptions(undefined)).toEqual([]);
		expect(toggledOption({ field: choice(false), selected: ['a'], optionId: 'b' })).toBe('b');
		expect(toggledOption({ field: choice(true), selected: ['a'], optionId: 'b' })).toEqual([
			'a',
			'b'
		]);
		expect(toggledOption({ field: choice(true), selected: ['a'], optionId: 'a' })).toBeUndefined();
	});
});
