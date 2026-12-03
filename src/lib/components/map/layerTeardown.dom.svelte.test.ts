import { describe, expect, test, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { CircleLayer } from 'svelte-maplibre';

// svelte-maplibre removes a layer when its component goes (switching the stats map between
// clusters and columns). While a new style loads, after a theme switch, MapLibre refuses that with
// "Style is not done loading" (#578); the patch in `patches/svelte-maplibre@*.patch` waits for the
// style instead. This drives the real layer component against a map that behaves like MapLibre's.

/** Just enough of a MapLibre map: a style that may be loading, layers, events. */
function createFakeMap() {
	const layers = new Set<string>();
	const listeners = new Map<string, Set<() => void>>();
	const style = { _loaded: true };
	const map = {
		style,
		addLayer: vi.fn((layer: { id: string }) => void layers.add(layer.id)),
		removeLayer: vi.fn((id: string) => {
			if (!style._loaded) throw new Error('Style is not done loading.');
			layers.delete(id);
		}),
		getLayer: (id: string) => (layers.has(id) ? { id } : undefined),
		setPaintProperty: () => {},
		setLayoutProperty: () => {},
		setFilter: () => {},
		setLayerZoomRange: () => {},
		on: () => {},
		off: () => {},
		once: (type: string, listener: () => void) => {
			const set = listeners.get(type) ?? new Set();
			set.add(listener);
			listeners.set(type, set);
		},
		fire(type: string) {
			const set = listeners.get(type);
			listeners.delete(type);
			for (const listener of set ?? []) listener();
		}
	};
	return { map, layers, style };
}

function mountLayer(map: ReturnType<typeof createFakeMap>['map']) {
	const mapContext = {
		map,
		loaded: true,
		layerInfo: new Map(),
		minzoom: 0,
		maxzoom: 24,
		eventTopMost: () => undefined
	};
	const target = document.body.appendChild(document.createElement('div'));
	const app = mount(CircleLayer, {
		target,
		props: { id: 'areas', paint: { 'circle-radius': 12 } },
		context: new Map<symbol, unknown>([
			[Symbol.for('svelte-maplibre'), mapContext],
			[Symbol.for('svelte-maplibre.source'), { value: 'areas-source' }]
		])
	});
	flushSync();
	return {
		unmount() {
			unmount(app);
			flushSync();
			target.remove();
		}
	};
}

describe('svelte-maplibre layer teardown', () => {
	test('removes the layer right away while the style is loaded', () => {
		const { map, layers } = createFakeMap();
		const layer = mountLayer(map);
		expect(layers.has('areas')).toBe(true);

		layer.unmount();
		expect(layers.has('areas')).toBe(false);
	});

	test('waits for a loading style instead of throwing, then removes the re-added layer', () => {
		const { map, layers, style } = createFakeMap();
		const layer = mountLayer(map);

		style._loaded = false;
		expect(() => layer.unmount()).not.toThrow();
		expect(map.removeLayer).not.toHaveBeenCalled();

		// The new style has loaded; MapLibre.svelte has put the old layers back on it
		style._loaded = true;
		map.fire('style.load');
		expect(layers.has('areas')).toBe(false);
	});

	test('leaves a removed map alone', () => {
		const { map } = createFakeMap();
		const layer = mountLayer(map);

		Reflect.deleteProperty(map, 'style');
		expect(() => layer.unmount()).not.toThrow();
		expect(map.removeLayer).not.toHaveBeenCalled();
	});
});
