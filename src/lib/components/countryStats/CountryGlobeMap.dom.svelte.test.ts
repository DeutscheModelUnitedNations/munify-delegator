import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, settled, unmount } from 'svelte';
import CountryGlobeMap from './CountryGlobeMap.svelte';

// jsdom has no matchMedia, which the map's light/dark style asks at import
vi.hoisted(() => {
	window.matchMedia ??= (query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
		addEventListener: () => {},
		removeEventListener: () => {},
		dispatchEvent: () => false
	});
});

// jsdom has no WebGL: MapLibre fails to start exactly as in a browser without it
describe('CountryGlobeMap', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	afterEach(() => {
		if (app) unmount(app);
		target.remove();
		vi.restoreAllMocks();
	});

	test('says the globe cannot be shown when WebGL is missing, instead of staying blank', async () => {
		target = document.body.appendChild(document.createElement('div'));
		app = mount(CountryGlobeMap, {
			target,
			props: {
				shapes: { type: 'FeatureCollection', features: [] },
				center: { lat: 1, lng: 38 },
				zoom: 2.5,
				name: 'Kenia',
				marker: false
			}
		});
		flushSync();
		await settled();
		await new Promise((done) => setTimeout(done, 0));
		flushSync();

		const status = target.querySelector('[role="status"]');
		expect(status?.textContent).toContain('Der Globus lässt sich in diesem Browser nicht anzeigen');
	});
});
