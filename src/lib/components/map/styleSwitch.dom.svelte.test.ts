import { describe, expect, test, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';

// svelte-maplibre switches the style when its `style` prop changes (the maps follow the theme,
// `mapStyle()`). It reads the current style first to keep the layers and sources added on top of
// it, but while a style loads MapLibre has none to give: `getStyle()` is undefined. A second
// switch before the first finished loading threw "undefined is not an object (evaluating
// 'e.layers')" from Svelte's flush (#699); the patch in `patches/svelte-maplibre@*.patch` keeps
// what it took from the last loaded style instead. This drives the real map component against a
// map that behaves like MapLibre's.

type StyleSpec = { layers: { id: string }[]; sources: Record<string, object> };

/** Just enough of a MapLibre map: a style that may be loading, layers, sources, events. */
function createFakeMap() {
	const listeners = new Map<string, ((event: object) => void)[]>();
	let style: StyleSpec | undefined;
	const map = {
		setStyle: vi.fn(() => {
			style = undefined; // the new style loads until `finishLoading`
		}),
		getStyle: () => style && { layers: [...style.layers], sources: { ...style.sources } },
		addLayer: vi.fn((layer: { id: string }) => style?.layers.push(layer)),
		addSource: vi.fn((id: string, source: object) => {
			if (style) style.sources[id] = source;
		}),
		on: (type: string, listener: (event: object) => void) => {
			listeners.set(type, [...(listeners.get(type) ?? []), listener]);
		},
		off: () => {},
		remove: () => {},
		getBearing: () => 0,
		getPitch: () => 0,
		loaded: () => style !== undefined,
		easeTo: () => {},
		doubleClickZoom: { enable: () => {}, disable: () => {} },
		/** The style finishes loading: MapLibre fires `style.load`. */
		finishLoading(next: StyleSpec) {
			style = next;
			for (const listener of listeners.get('style.load') ?? []) listener({ target: map });
		}
	};
	return map;
}

const fake = vi.hoisted(() => ({ map: undefined as unknown }));
vi.mock('maplibre-gl', async (importOriginal) => {
	const original = await importOriginal<typeof import('maplibre-gl')>();
	return {
		...original,
		// `new Map(...)` answers the test's fake map
		Map: function FakeMap() {
			return fake.map;
		}
	};
});

const { MapLibre } = await import('svelte-maplibre');

function mountMap(initialStyle: string) {
	const map = createFakeMap();
	fake.map = map;
	const props = $state({ style: initialStyle });
	const target = document.body.appendChild(document.createElement('div'));
	const app = mount(MapLibre, { target, props });
	flushSync();
	return {
		map,
		setStyle(next: string) {
			props.style = next;
			flushSync();
		},
		unmount() {
			unmount(app);
			target.remove();
		}
	};
}

const base = (name: string): StyleSpec => ({
	layers: [{ id: `${name}-background` }],
	sources: { [`${name}-tiles`]: {} }
});

describe('svelte-maplibre style switch', () => {
	test('switches again while the previous style still loads, keeping the added layers', () => {
		const view = mountMap('light.json');
		view.map.finishLoading(base('light'));
		// a layer and source the app put on top of the base style
		view.map.addSource('areas', { type: 'geojson' });
		view.map.addLayer({ id: 'areas-fill' });

		view.setStyle('dark.json');
		expect(view.map.setStyle).toHaveBeenLastCalledWith('dark.json', expect.anything());

		// the theme switches back before the dark style has loaded
		expect(() => view.setStyle('light.json')).not.toThrow();
		expect(view.map.setStyle).toHaveBeenLastCalledWith('light.json', expect.anything());

		// the style that loads in the end gets the app's layer and source back
		view.map.finishLoading(base('light'));
		expect(view.map.getStyle()?.layers.map((layer) => layer.id)).toEqual([
			'light-background',
			'areas-fill'
		]);
		expect(Object.keys(view.map.getStyle()?.sources ?? {})).toEqual(['light-tiles', 'areas']);
		view.unmount();
	});

	test('switches before the first style has loaded', () => {
		const view = mountMap('light.json');
		expect(() => view.setStyle('dark.json')).not.toThrow();
		expect(view.map.setStyle).toHaveBeenLastCalledWith('dark.json', expect.anything());
		view.unmount();
	});
});
