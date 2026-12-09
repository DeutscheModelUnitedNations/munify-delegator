import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { toast } from 'svelte-sonner';
import QuickScan from './QuickScan.svelte';

/** The camera the test hands out once the "person allowed it". */
const camera = vi.hoisted(() => {
	let allow: (stream: MediaStream) => void = () => {};
	return {
		opened: () => new Promise<MediaStream>((resolve) => (allow = resolve)),
		allow: (stream: MediaStream) => allow(stream)
	};
});

// reading codes needs the API's keys; no code is read here
vi.mock('./scanAcceptance', () => ({ acceptScan: vi.fn() }));

vi.mock('./camera', async (importOriginal) => ({
	...(await importOriginal<typeof import('./camera')>()),
	openScannerCamera: vi.fn(camera.opened)
}));

describe('QuickScan', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		document.body.replaceChildren();
	});

	test('turns the camera off when closed while the browser asked for it', async () => {
		const error = vi.spyOn(toast, 'error');
		const onclose = vi.fn();
		const target = document.body.appendChild(document.createElement('div'));
		const app = mount(QuickScan, {
			target,
			props: {
				acceptance: { conferenceId: 'c1', kinds: ['live'], printedNametags: true },
				onscan: () => {},
				onclose
			}
		});
		flushSync();
		await unmount(app);

		const track = { stop: vi.fn() };
		// TYPE-SAFETY-EXCEPTION: the fake implements only what QuickScan calls on it
		camera.allow({ getTracks: () => [track] } as unknown as MediaStream);
		await vi.waitFor(() => expect(track.stop).toHaveBeenCalled());

		expect(error).not.toHaveBeenCalled();
		expect(onclose).not.toHaveBeenCalled();
	});
});
