import { logger } from '#lib/logger';
import { AIM_SIDE, PHOTO_SIDE } from '#lib/paperScan/picture';
import { m } from '#lib/paraglide/messages';

/**
 * The camera as the scanners open it. Asked for nothing, browsers hand out 640×480, in which a
 * dense code printed small (a signed code on paper) has too few pixels to be read unless it is held
 * closer than the camera can focus. So the scanners ask for full HD (`ideal`: a camera with less
 * gives what it has), keep focusing continuously where the camera can, and offer its zoom, so the
 * paper can be held at a distance the camera focuses at and zoomed in on, and its light. Reading a whole page
 * (`page`: its fields too, `#lib/paperScan`) is aimed by small pictures of the preview and read off one
 * photo (`takePhoto`): a still of the camera's own (Image Capture, sharper and fuller than any frame of the
 * video) where the browser takes one, else a frame of a 4K stream.
 */

/** One set of constraints `applyConstraints` takes. */
type ConstraintSet = NonNullable<
	NonNullable<Parameters<MediaStreamTrack['applyConstraints']>[0]>['advanced']
>[number];

/** The constraints the browser's types do not know yet (Image Capture). */
interface CameraConstraintSet extends ConstraintSet {
	focusMode?: string;
	zoom?: number;
	torch?: boolean;
	pointsOfInterest?: { x: number; y: number }[];
}

/** What the camera's zoom can do and where it stands. */
export type CameraZoom = { min: number; max: number; step: number; value: number };

/** One capability or setting of a track by name; the typings only know the older ones. */
function readProperty({ source, name }: { source: object; name: string }): unknown {
	return Object.getOwnPropertyDescriptor(source, name)?.value;
}

const isNumber = (value: unknown): value is number =>
	typeof value === 'number' && Number.isFinite(value);

/** The capability `name` of the track, as an object; none where the browser cannot tell. */
function capabilityObject({ track, name }: { track: MediaStreamTrack; name: string }) {
	if (typeof track.getCapabilities !== 'function') return undefined;
	const capability = readProperty({ source: track.getCapabilities(), name });
	return typeof capability === 'object' && capability !== null ? capability : undefined;
}

/** How far the track's camera zooms, when it zooms at all. */
function zoomRange(track: MediaStreamTrack) {
	const range = capabilityObject({ track, name: 'zoom' });
	if (!range) return undefined;
	const min = readProperty({ source: range, name: 'min' });
	const max = readProperty({ source: range, name: 'max' });
	if (!isNumber(min) || !isNumber(max) || max <= min) return undefined;
	const step = readProperty({ source: range, name: 'step' });
	return { min, max, step: isNumber(step) && step > 0 ? step : 0.1 };
}

/** The track's zoom, when it has one that actually zooms. */
function zoomOf(track: MediaStreamTrack): CameraZoom | undefined {
	const range = zoomRange(track);
	if (!range) return undefined;
	const value = readProperty({ source: track.getSettings(), name: 'zoom' });
	return { ...range, value: isNumber(value) ? value : range.min };
}

/** Whether the track's light is on; `undefined` for a camera without one to switch. */
function torchOf(track: MediaStreamTrack): boolean | undefined {
	if (typeof track.getCapabilities !== 'function') return undefined;
	const able = readProperty({ source: track.getCapabilities(), name: 'torch' });
	// some browsers answer the values it can have
	const has = able === true || (Array.isArray(able) && able.includes(true));
	if (!has) return undefined;
	return readProperty({ source: track.getSettings(), name: 'torch' }) === true;
}

/** Focuses continuously where the camera can; a camera that cannot keeps what it does. */
async function focusContinuously(track: MediaStreamTrack) {
	if (typeof track.getCapabilities !== 'function') return;
	const modes = readProperty({ source: track.getCapabilities(), name: 'focusMode' });
	if (!Array.isArray(modes) || !modes.includes('continuous')) return;
	const advanced: CameraConstraintSet[] = [{ focusMode: 'continuous' }];
	await track.applyConstraints({ advanced }).catch(() => undefined);
}

const videoTrackOf = (stream: MediaStream) => stream.getVideoTracks().at(0);

/** The camera error messages, by the `DOMException` names browsers use for each failure. */
const cameraErrorMessages: Record<string, () => string> = {
	NotAllowedError: m.cameraAccessDenied,
	PermissionDeniedError: m.cameraAccessDenied,
	NotFoundError: m.noCameraFound,
	NotReadableError: m.cameraInUse,
	TrackStartError: m.cameraInUse,
	OverconstrainedError: m.cameraConstraintsError,
	AbortError: m.cameraAborted,
	SecurityError: m.cameraInsecureContext
};

/** What to tell the person when the camera did not open. */
function cameraErrorMessage(error: unknown): string {
	if (error instanceof DOMException) return (cameraErrorMessages[error.name] ?? m.cameraFailed)();
	if (error instanceof Error) return m.cameraGenericError({ error: error.message });
	return m.cameraFailed();
}

/**
 * Logs why the camera did not open (`openScannerCamera`) and answers what to tell the person. A
 * reason of the device or the person's (denied, missing, in use, no HTTPS) is a warning, as nobody
 * has to look into it; anything else an error.
 */
export function reportCameraError(error: unknown): string {
	if (error instanceof DOMException && error.name in cameraErrorMessages) {
		logger.warn('The camera did not open', error);
	} else {
		logger.error('Error accessing camera', error);
	}
	return cameraErrorMessage(error);
}

/**
 * Opens the camera facing `facingMode` for scanning a code, or a whole `page` (see the module
 * comment). Browsers offer cameras only over HTTPS (and on localhost); elsewhere this fails with a
 * `SecurityError`, as `getUserMedia` does.
 */
export async function openScannerCamera({
	facingMode,
	page = false
}: {
	facingMode: 'environment' | 'user';
	page?: boolean;
}) {
	if (!navigator.mediaDevices) {
		throw new DOMException('Cameras need a secure context', 'SecurityError');
	}
	// `ideal` falls back to whatever camera exists, e.g. a laptop's single webcam
	// a photo of the camera's own needs no large stream; a frame of the video is all there is otherwise
	const large = page && !takesStills();
	const stream = await navigator.mediaDevices.getUserMedia({
		video: {
			facingMode: { ideal: facingMode },
			width: { ideal: large ? 3840 : 1920 },
			height: { ideal: large ? 2160 : 1080 }
		}
	});
	const track = videoTrackOf(stream);
	if (track) await focusContinuously(track);
	return stream;
}

/**
 * Shows `stream` in `video` and answers the element, or stops the stream and answers `undefined`
 * when `video` is gone. The camera opens only once the person allowed it, by when the scanner may
 * have been closed and its `<video>` unmounted; its stream would otherwise keep the camera on unseen.
 */
export function showStream({
	stream,
	video
}: {
	stream: MediaStream;
	video: HTMLVideoElement | null | undefined;
}): HTMLVideoElement | undefined {
	if (!video?.isConnected) {
		stream.getTracks().forEach((track) => track.stop());
		return undefined;
	}
	video.srcObject = stream;
	return video;
}

/** Whether the browser takes photos of the camera's own (Image Capture: Chromium). */
const takesStills = () => typeof ImageCapture !== 'undefined';

/** The video's track, while it shows a stream. */
function trackOf(video: HTMLVideoElement | undefined) {
	const stream = video?.srcObject;
	return stream instanceof MediaStream ? videoTrackOf(stream) : undefined;
}

/** What the camera shows right now, small, to aim by (`#lib/paperScan/camera/aim`); none before it has a picture. */
export async function previewPicture(video: HTMLVideoElement): Promise<ImageBitmap | undefined> {
	const { videoWidth: width, videoHeight: height } = video;
	if (width === 0 || height === 0) return undefined;
	const scale = Math.min(1, AIM_SIDE / Math.max(width, height));
	return createImageBitmap(video, {
		resizeWidth: Math.round(width * scale),
		resizeHeight: Math.round(height * scale),
		resizeQuality: 'low'
	});
}

/**
 * How wide a photo is asked for: 12 MP, what phone cameras take by default. A page is read at
 * `PHOTO_SIDE`, so a larger one (50 MP and more on recent phones) only takes longer to take, hand over
 * and decode. Cameras take the size they have closest to it.
 */
const PHOTO_WIDTH = Math.max(4000, PHOTO_SIDE);

/** A track's photo taker and what it can do, asked once: asking takes a while on phones. */
const stillTakers = new WeakMap<
	MediaStreamTrack,
	{ capture: ImageCapture; capabilities: ReturnType<ImageCapture['getPhotoCapabilities']> }
>();

function stillTakerOf(track: MediaStreamTrack) {
	const known = stillTakers.get(track);
	if (known) return known;
	const capture = new ImageCapture(track);
	const taker = { capture, capabilities: capture.getPhotoCapabilities() };
	// asked again next time, should it fail
	taker.capabilities.catch(() => stillTakers.delete(track));
	stillTakers.set(track, taker);
	return taker;
}

/** The camera's own photo, about `PHOTO_WIDTH` wide, without the flash (glare on paper hides ink). */
async function stillOf({ track, torch }: { track: MediaStreamTrack; torch: boolean }) {
	const { capture, capabilities: asked } = stillTakerOf(track);
	const capabilities = await asked;
	const range = capabilities.imageWidth;
	const width = range?.max && Math.max(range.min ?? 0, Math.min(range.max, PHOTO_WIDTH));
	const noFlash = !torch && capabilities.fillLightMode?.includes('off');
	return capture.takePhoto({
		...(width ? { imageWidth: width } : {}),
		...(noFlash ? { fillLightMode: 'off' } : {})
	});
}

/**
 * A photo of what the camera `video` shows, to read a page off: the camera's own where the browser
 * takes one, else the video's picture as it is. None before it has a picture.
 */
export async function takePhoto(video: HTMLVideoElement): Promise<Blob | ImageBitmap | undefined> {
	const track = trackOf(video);
	if (track && takesStills() && track.readyState === 'live') {
		try {
			return await stillOf({ track, torch: torchOf(track) === true });
		} catch (error) {
			// some cameras refuse while the preview runs: its picture does too
			logger.warn('Taking a photo failed', error);
		}
	}
	if (video.videoWidth === 0 || video.videoHeight === 0) return undefined;
	return createImageBitmap(video);
}

/**
 * Where in the picture `box` (as the page lays it out) a tap at `at` went, as shares of its width and
 * height; its middle for a click of the keyboard, which has no place.
 */
export function tappedPoint({
	box,
	at,
	byPointer
}: {
	box: { left: number; top: number; width: number; height: number };
	at: { x: number; y: number };
	byPointer: boolean;
}) {
	if (!byPointer || box.width <= 0 || box.height <= 0) return { x: 0.5, y: 0.5 };
	return { x: (at.x - box.left) / box.width, y: (at.y - box.top) / box.height };
}

/**
 * Focuses the camera `video` shows on a point of it (shares of its width and height), where the camera
 * can; one that cannot keeps focusing as it does.
 */
export async function focusAt({
	video,
	x,
	y
}: {
	video: HTMLVideoElement | undefined;
	x: number;
	y: number;
}) {
	const track = trackOf(video);
	if (!track) return;
	const advanced: CameraConstraintSet[] = [{ pointsOfInterest: [{ x, y }] }];
	await track.applyConstraints({ advanced }).catch(() => undefined);
}

/** The zoom of the stream's camera, when it has one. */
export function streamZoom(stream: MediaStream) {
	const track = videoTrackOf(stream);
	return track ? zoomOf(track) : undefined;
}

/** Whether the light of the stream's camera is on; `undefined` when it has none to switch. */
export function streamTorch(stream: MediaStream) {
	const track = videoTrackOf(stream);
	return track ? torchOf(track) : undefined;
}

/**
 * Switches the light of the camera `video` shows; answers whether it is on, or undefined once the
 * camera is off. It goes out with the camera.
 */
export async function switchTorch({
	video,
	on
}: {
	video: HTMLVideoElement | undefined;
	on: boolean;
}) {
	const stream = video?.srcObject;
	if (!(stream instanceof MediaStream)) return undefined;
	const track = videoTrackOf(stream);
	if (!track) return undefined;
	const advanced: CameraConstraintSet[] = [{ torch: on }];
	try {
		await track.applyConstraints({ advanced });
	} catch (error) {
		logger.warn('Switching the camera light failed', error);
		return video?.srcObject === stream ? torchOf(track) : undefined;
	}
	// not every browser reports it back in the settings
	return video?.srcObject === stream ? on : undefined;
}

/** Zooms the stream's camera to `value`; answers where it ended up. */
export async function zoomStream({ stream, value }: { stream: MediaStream; value: number }) {
	const track = videoTrackOf(stream);
	if (!track) return undefined;
	const advanced: CameraConstraintSet[] = [{ zoom: value }];
	try {
		await track.applyConstraints({ advanced });
	} catch (error) {
		logger.warn('Zooming the camera failed', error);
	}
	return zoomOf(track);
}

/**
 * Zooms the camera `video` shows to `value`; answers where it ended up, or undefined once the
 * camera is off (also when it went off while zooming, so the slider does not come back).
 */
export async function zoomVideo({
	video,
	value
}: {
	video: HTMLVideoElement | undefined;
	value: number;
}) {
	const stream = video?.srcObject;
	if (!(stream instanceof MediaStream)) return undefined;
	const zoom = await zoomStream({ stream, value });
	return video?.srcObject === stream ? zoom : undefined;
}

/** Turns off the camera `video` shows. */
export function stopVideoStream(video: HTMLVideoElement | undefined) {
	// `MediaStream` does not exist during SSR, where this runs as a scanner is torn down.
	if (typeof MediaStream === 'undefined' || !(video?.srcObject instanceof MediaStream)) return;
	video.srcObject.getTracks().forEach((track) => track.stop());
	video.srcObject = null;
}
