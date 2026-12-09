import { describe, expect, it } from 'vitest';
import { INSERT_DRAG_TYPE, insertDragOf, startInsertDrag } from './insertDrag';

describe('insertDragOf', () => {
	it('reads what can be inserted', () => {
		expect(insertDragOf('{"kind":"field","key":"checkbox"}')).toEqual({
			kind: 'field',
			key: 'checkbox'
		});
		expect(insertDragOf('{"kind":"placeholder","key":"Gebühr"}')).toEqual({
			kind: 'placeholder',
			key: 'Gebühr'
		});
		expect(insertDragOf('{"kind":"link","key":"doc-1"}')).toEqual({ kind: 'link', key: 'doc-1' });
	});

	it('refuses anything else', () => {
		expect(insertDragOf(undefined)).toBeUndefined();
		expect(insertDragOf('not json')).toBeUndefined();
		expect(insertDragOf('null')).toBeUndefined();
		expect(insertDragOf('{"kind":"field","key":"signature"}')).toBeUndefined();
		expect(insertDragOf('{"kind":"placeholder","key":"Passwort"}')).toBeUndefined();
		expect(insertDragOf('{"kind":"link","key":""}')).toBeUndefined();
		expect(insertDragOf('{"kind":"section","key":"x"}')).toBeUndefined();
	});
});

describe('startInsertDrag', () => {
	it('puts the payload on the drag, to be copied', () => {
		const data = new Map<string, string>();
		const dataTransfer: Pick<DataTransfer, 'setData' | 'effectAllowed'> = {
			setData: (type, value) => void data.set(type, value),
			effectAllowed: 'all'
		};
		startInsertDrag({ dataTransfer, kind: 'placeholder', key: 'Name' });
		expect(insertDragOf(data.get(INSERT_DRAG_TYPE))).toEqual({ kind: 'placeholder', key: 'Name' });
		expect(dataTransfer.effectAllowed).toBe('copy');
	});
});
