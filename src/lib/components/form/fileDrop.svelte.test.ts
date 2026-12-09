import { describe, expect, it } from 'vitest';
import { acceptedDrop } from './fileDrop.svelte';

const pdf = new File(['%PDF'], 'form.pdf', { type: 'application/pdf' });
const image = new File(['png'], 'photo.png', { type: 'image/png' });
const isPdf = (file: File) => file.type === 'application/pdf';

describe('acceptedDrop', () => {
	it('takes the drop when its first file fits the field', () => {
		const files = [pdf, image];
		expect(acceptedDrop({ files, accepts: isPdf })).toBe(files);
	});

	it('ignores a drop whose first file does not fit, or that holds none', () => {
		expect(acceptedDrop({ files: [image, pdf], accepts: isPdf })).toBeUndefined();
		expect(acceptedDrop({ files: [], accepts: isPdf })).toBeUndefined();
		expect(acceptedDrop({ files: undefined, accepts: isPdf })).toBeUndefined();
	});
});
