import { describe, expect, test } from 'vitest';
import { createStrokeInput, minPointDistance, PEN_REST_MS } from './signatureInput';

const finger = (pointerId: number) => ({ pointerId, pointerType: 'touch', button: 0 });
const pen = (pointerId: number) => ({ pointerId, pointerType: 'pen', button: 0 });

describe('createStrokeInput', () => {
	test('draws one stroke at a time, by the pointer that started it', () => {
		const input = createStrokeInput();
		expect(input.start(finger(1), 0)).toBe(true);
		expect(input.start(finger(2), 10)).toBe(false);
		expect(input.moves(finger(2), 20)).toBe(false);
		expect(input.moves(finger(1), 20)).toBe(true);
		expect(input.end(finger(2))).toBe(false);
		expect(input.end(finger(1))).toBe(true);
		expect(input.moves(finger(1), 30)).toBe(false);
	});

	test('ignores a resting hand while the pen is in use', () => {
		const input = createStrokeInput();
		expect(input.start(pen(1), 0)).toBe(true);
		expect(input.start(finger(2), 100)).toBe(false);
		input.end(pen(1));
		expect(input.start(finger(3), 500)).toBe(false);
	});

	test('takes a hovering pen as in use too', () => {
		const input = createStrokeInput();
		input.moves(pen(1), 1000);
		expect(input.start(finger(2), 1500)).toBe(false);
	});

	test('lets a finger draw again once the pen has been away for a while', () => {
		const input = createStrokeInput();
		input.start(pen(1), 0);
		input.end(pen(1));
		expect(input.start(finger(2), PEN_REST_MS + 1)).toBe(true);
	});

	test('draws with the mouse, but with its main button only', () => {
		const input = createStrokeInput();
		expect(input.start({ pointerId: 1, pointerType: 'mouse', button: 2 }, 0)).toBe(false);
		expect(input.start({ pointerId: 1, pointerType: 'mouse', button: 0 }, 0)).toBe(true);
	});
});

describe('minPointDistance', () => {
	test('keeps finer points from a pen', () => {
		expect(minPointDistance('pen')).toBeLessThan(minPointDistance('touch'));
		expect(minPointDistance('mouse')).toBe(minPointDistance('touch'));
	});
});
