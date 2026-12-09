import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createCameraControls } from './cameraControls.svelte';

const camera = vi.hoisted(() => ({
	streamTorch: vi.fn<() => boolean | undefined>(),
	switchTorch: vi.fn(async ({ on }: { on: boolean }) => on)
}));

vi.mock('./camera', () => ({
	stopVideoStream: vi.fn(),
	streamZoom: () => undefined,
	streamTorch: camera.streamTorch,
	switchTorch: camera.switchTorch,
	zoomVideo: vi.fn()
}));

const stream = {} as MediaStream; // TYPE-SAFETY-EXCEPTION: only handed to the mocked camera
const video = document.createElement('video');

beforeEach(() => vi.clearAllMocks());

describe('createCameraControls started', () => {
	it('switches the light on when asked and the camera has one', async () => {
		camera.streamTorch.mockReturnValue(false);
		const controls = createCameraControls(() => video);
		await controls.started({ stream, light: true });
		expect(camera.switchTorch).toHaveBeenCalledWith({ video, on: true });
		expect(controls.torch).toBe(true);
	});

	it('leaves the light alone unless asked', async () => {
		camera.streamTorch.mockReturnValue(false);
		const controls = createCameraControls(() => video);
		await controls.started({ stream });
		expect(camera.switchTorch).not.toHaveBeenCalled();
		expect(controls.torch).toBe(false);
	});

	it('does nothing for a camera without a light', async () => {
		camera.streamTorch.mockReturnValue(undefined);
		const controls = createCameraControls(() => video);
		await controls.started({ stream, light: true });
		expect(camera.switchTorch).not.toHaveBeenCalled();
		expect(controls.torch).toBeUndefined();
	});
});
