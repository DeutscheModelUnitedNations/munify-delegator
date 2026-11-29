import type { Dataset } from './fetchSource';

/**
 * Where a country stands among others for one indicator. Rank 1 is the highest value; it says
 * nothing about better or worse (the comparison is neutral). Countries without a current figure
 * are not counted.
 */
export type Standing = { rank: number; count: number; median: number };

export function median(values: number[]): number | undefined {
	if (values.length === 0) return undefined;
	const sorted = values.toSorted((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	const upper = sorted[middle];
	const lower = sorted[middle - 1];
	if (upper === undefined) return undefined;
	return sorted.length % 2 === 1 || lower === undefined ? upper : (lower + upper) / 2;
}

/** `alpha3Code`'s standing among the countries `members` lets in; undefined without a figure. */
export function standingIn({
	dataset,
	alpha3Code,
	members = () => true
}: {
	dataset: Dataset;
	alpha3Code: string;
	members?: (alpha3Code: string) => boolean;
}): Standing | undefined {
	const own = dataset[alpha3Code];
	if (!own) return undefined;
	const values = Object.entries(dataset)
		.filter(([code]) => members(code))
		.map(([, figure]) => figure.value);
	const higher = values.filter((value) => value > own.value).length;
	const middle = median(values);
	if (middle === undefined) return undefined;
	return { rank: higher + 1, count: values.length, median: middle };
}
