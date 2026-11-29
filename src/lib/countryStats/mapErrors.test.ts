import { describe, expect, test } from 'vitest';
import { GPUInitializationError } from 'maplibre-gl';
import { isMapUnavailable } from './mapErrors';

describe('isMapUnavailable', () => {
	test('is true when WebGL cannot start', () => {
		expect(isMapUnavailable(new GPUInitializationError({}, null))).toBe(true);
	});

	test.each([
		['a failed tile', new Error('Failed to fetch')],
		['an aborted request', new DOMException('aborted', 'AbortError')],
		['nothing', undefined]
	])('is false for %s', (_label, error) => {
		expect(isMapUnavailable(error)).toBe(false);
	});
});
