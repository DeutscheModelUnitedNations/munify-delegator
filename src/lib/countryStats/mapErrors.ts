import { GPUInitializationError } from 'maplibre-gl';

/**
 * Whether a map error means the map cannot be drawn at all (no WebGL, or switched off), so the
 * card shows a message instead of a blank globe. Every other error (a failed tile or style
 * request) leaves the map usable.
 */
export function isMapUnavailable(error: unknown): boolean {
	return error instanceof GPUInitializationError;
}
