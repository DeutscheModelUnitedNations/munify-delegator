/**
 * The most times a statement, branch or function may be counted in `coverage/coverage-final.json`.
 * fallow reads counts as unsigned 32-bit numbers and refuses the whole file over a larger one, and
 * the image loops of the paper scan tests run billions of times: summed over the CI's test shards,
 * one came to 5,063,292,972. Coverage only asks whether code ran, so a count is capped here.
 */
export const MAX_COUNT = 2 ** 32 - 1;

/** A `JSON.stringify` replacer that caps every number at `MAX_COUNT`. */
export function capCounts(_key: string, value: unknown) {
	return typeof value === 'number' && value > MAX_COUNT ? MAX_COUNT : value;
}
