import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { logger } from '#lib/logger';

/**
 * The outlines world-countries ships, one GeoJSON file per country (9 MB together, Russia alone
 * 0.8 MB). Only their URLs are bundled; the globe fetches the country's and its neighbours' when
 * it shows, so nobody downloads the world.
 */
const shapeUrls = import.meta.glob<string>('/node_modules/world-countries/data/*.geo.json', {
	query: '?url',
	import: 'default',
	eager: true
});

export function shapeUrlOf(alpha3Code: string): string | undefined {
	return shapeUrls[`/node_modules/world-countries/data/${alpha3Code.toLowerCase()}.geo.json`];
}

export type ShapeRole = 'country' | 'neighbour';
export type ShapeProperties = { alpha3Code: string; role: ShapeRole; name: string };
export type CountryShapes = FeatureCollection<Geometry, ShapeProperties>;

function isFeatureCollection(value: unknown): value is FeatureCollection {
	return (
		typeof value === 'object' &&
		value !== null &&
		'type' in value &&
		value.type === 'FeatureCollection' &&
		'features' in value &&
		Array.isArray(value.features)
	);
}

/** The features of one country's file, tagged; none when it cannot be had. */
async function shapeOf({
	alpha3Code,
	role,
	name,
	fetcher
}: {
	alpha3Code: string;
	role: ShapeRole;
	name: string;
	fetcher: typeof fetch;
}): Promise<Feature<Geometry, ShapeProperties>[]> {
	const url = shapeUrlOf(alpha3Code);
	if (!url) return [];
	const response = await fetcher(url);
	if (!response.ok) throw new Error(`Loading the outline of ${alpha3Code} failed`);
	const data: unknown = await response.json();
	if (!isFeatureCollection(data)) return [];
	return data.features.map((feature) => ({
		type: 'Feature',
		geometry: feature.geometry,
		properties: { alpha3Code, role, name }
	}));
}

/**
 * The country's outline and its neighbours', in one collection for the globe's layers to filter
 * by `role`. A neighbour that fails to load is left out; the country itself failing throws
 * (`tryLoadCountryShapes` turns that into an answer).
 */
export async function loadCountryShapes({
	alpha3Code,
	borders,
	nameOf,
	fetcher = fetch
}: {
	alpha3Code: string;
	borders: string[];
	nameOf: (alpha3Code: string) => string;
	fetcher?: typeof fetch;
}): Promise<CountryShapes> {
	const [country, ...neighbours] = await Promise.all([
		shapeOf({ alpha3Code, role: 'country', name: nameOf(alpha3Code), fetcher }),
		...borders.map((border) =>
			shapeOf({ alpha3Code: border, role: 'neighbour', name: nameOf(border), fetcher }).catch(
				() => []
			)
		)
	]);
	// neighbours first, so the country is drawn over shared border lines
	return { type: 'FeatureCollection', features: [...neighbours.flat(), ...(country ?? [])] };
}

/**
 * `loadCountryShapes`, answering `'failed'` instead of throwing when the country's own outline
 * cannot be had, so the globe offers to try again. A failure is expected, not a fault: the
 * outlines are content-hashed assets, and a tab opened before a release asks for files the new
 * build no longer has (#755). It is only logged as a warning; thrown, it would reach
 * `handleError` and Bugsink even inside a `<svelte:boundary>`, which hands every error it
 * catches to SvelteKit's `handleError` first.
 */
export async function tryLoadCountryShapes(
	args: Parameters<typeof loadCountryShapes>[0]
): Promise<CountryShapes | 'failed'> {
	try {
		return await loadCountryShapes(args);
	} catch (error) {
		logger.warn('Loading the country outline failed', error);
		return 'failed';
	}
}

/**
 * A zoom at which the country takes about a third of a card of 400 px, leaving room for its
 * neighbours: at zoom z the world is 512·2^z px wide, about 40 000 km, so a country of width √area
 * spans 130 px at 2^z ≈ 6 500 / √area. Kept between a whole globe and 2.5, above which the
 * globe's curve no longer shows, so even Monaco shows where it lies on a round globe.
 */
export function zoomForArea(area: number): number {
	const zoom = Math.log2(6_500 / Math.sqrt(Math.max(area, 1)));
	return Math.min(2.5, Math.max(1.5, zoom));
}
