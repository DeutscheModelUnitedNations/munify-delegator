import { describe, expect, test } from 'vitest';
import { marksInPhoto } from './marksInPhoto';

const seen = {
	width: 1280,
	height: 720,
	marks: [
		{ corner: 0, at: { x: 0, y: 0 } },
		{ corner: 2, at: { x: 0.5, y: 1 } }
	]
};

describe('marksInPhoto', () => {
	test('scales the marks of a frame of the video', () => {
		expect(marksInPhoto({ seen, photo: { width: 3840, height: 2160 } })).toEqual([
			{ corner: 0, at: { x: 0, y: 0 } },
			{ corner: 2, at: { x: 1920, y: 2160 } }
		]);
	});

	test('places the video in the middle of a still that shows more', () => {
		// a 4:3 still, of which the 16:9 video is the middle band
		expect(marksInPhoto({ seen, photo: { width: 4000, height: 3000 } })).toEqual([
			{ corner: 0, at: { x: 0, y: 375 } },
			{ corner: 2, at: { x: 2000, y: 2625 } }
		]);
	});
});
