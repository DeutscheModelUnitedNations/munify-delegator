import { describe, expect, it } from 'vitest';
import {
	baseState,
	effectiveOrder,
	moveColumn,
	setGroupVisibility,
	stateKey,
	visibleColumnIds
} from './tableState';

const columns = [
	{ id: 'name', alwaysVisible: true },
	{ id: 'email' },
	{ id: 'phone', defaultVisible: false }
];

describe('columns', () => {
	it('keeps pinned columns in front and appends new ones', () => {
		expect(effectiveOrder({ columns, order: ['phone', 'name'] })).toEqual([
			'name',
			'phone',
			'email'
		]);
	});

	it('shows columns by their default unless the state says', () => {
		expect(visibleColumnIds({ columns, state: baseState() })).toEqual(['name', 'email']);
		expect(
			visibleColumnIds({
				columns,
				state: { ...baseState(), visibility: { phone: true, name: false } }
			})
		).toEqual(['name', 'email', 'phone']);
	});

	it('never moves a column past a pinned one', () => {
		expect(
			moveColumn({ ids: ['name', 'email', 'phone'], id: 'email', delta: -1, locked: ['name'] })
		).toEqual(['name', 'email', 'phone']);
		expect(
			moveColumn({ ids: ['name', 'email', 'phone'], id: 'email', delta: 1, locked: ['name'] })
		).toEqual(['name', 'phone', 'email']);
	});
});

describe('visibility groups', () => {
	const grouped = [
		{ id: 'name', alwaysVisible: true },
		{ id: 'committee:a', defaultVisible: false, visibilityGroup: '@fn' },
		{ id: 'committee:b', defaultVisible: false, visibilityGroup: '@fn' }
	];

	it('shows a set by its key, unless a column says otherwise', () => {
		const show = (visibility: Record<string, boolean>) =>
			visibleColumnIds({ columns: grouped, state: { ...baseState(), visibility } });
		expect(show({})).toEqual(['name']);
		expect(show({ '@fn': true })).toEqual(['name', 'committee:a', 'committee:b']);
		expect(show({ '@fn': true, 'committee:b': false })).toEqual(['name', 'committee:a']);
		expect(show({ '@fn': false, 'committee:a': true })).toEqual(['name', 'committee:a']);
	});

	it('switches a set by dropping its columns own entries', () => {
		expect(
			setGroupVisibility({
				visibility: { 'committee:a': false, phone: true },
				columns: grouped,
				group: '@fn',
				visible: true
			})
		).toEqual({ phone: true, '@fn': true });
	});
});

describe('stateKey', () => {
	it('sees an explicit default as no change', () => {
		const state = baseState();
		expect(stateKey({ state: { ...state, visibility: { phone: false } }, columns })).toBe(
			stateKey({ state, columns })
		);
		expect(stateKey({ state: { ...state, visibility: { phone: true } }, columns })).not.toBe(
			stateKey({ state, columns })
		);
	});
});
