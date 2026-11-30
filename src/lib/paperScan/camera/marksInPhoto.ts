import type { ExpectedMarker } from '../markers';
import type { Aim } from './aim';

/**
 * Where the marks the preview showed (`seen`, as shares of it) lie in a photo the same camera took a
 * moment later, in its pixels. The still shows all the camera sees and the video its middle, as large
 * as fits (a 16:9 stream of a 4:3 sensor); a frame of the video is the same picture. Only where to look
 * first: what is not there is looked for in the whole photo.
 */
export function marksInPhoto({
	seen,
	photo
}: {
	seen: Pick<Aim, 'width' | 'height' | 'marks'>;
	photo: { width: number; height: number };
}): ExpectedMarker[] {
	const scale = Math.min(photo.width / seen.width, photo.height / seen.height);
	const left = (photo.width - seen.width * scale) / 2;
	const top = (photo.height - seen.height * scale) / 2;
	return seen.marks.map(({ corner, at }) => ({
		corner,
		at: { x: left + at.x * seen.width * scale, y: top + at.y * seen.height * scale }
	}));
}
