import { z } from 'zod';
import { addFigure, fetchSource, yearWindow, type Dataset } from './fetchSource';

/**
 * The most recent value of an IMF DataMapper indicator (World Economic Outlook) for every
 * country. The World Economic Outlook projects the current year and the coming ones; only years
 * up to last year count, so every figure is a reported (or estimated) one, not a forecast.
 */
export async function fetchImfDataset({
	indicator,
	now = Date.now
}: {
	indicator: string;
	now?: () => number;
}): Promise<Dataset | undefined> {
	const thisYear = yearWindow(now());
	const window = { oldest: thisYear.oldest, newest: thisYear.newest - 1 };
	const years = Array.from(
		{ length: window.newest - window.oldest + 1 },
		(_, i) => window.oldest + i
	);
	return fetchSource({
		url: `https://www.imf.org/external/datamapper/api/v1/${encodeURIComponent(indicator)}?periods=${years.join(',')}`,
		source: 'IMF',
		indicator,
		read: async (response) => extractImfDataset({ data: await response.json(), indicator, window })
	});
}

/**
 * `{ values: { <indicator>: { <ISO3>: { <year>: number } } } }`. The IMF mixes in odd entries
 * (`"": null` among the indicators), so each level is read leniently: what is not a record counts
 * as none, without voiding the rest.
 */
const lenientRecord = <T extends z.ZodType>(entries: T) =>
	z.record(z.string(), entries).nullable().catch(null);
const imfResponse = z.object({
	values: lenientRecord(lenientRecord(lenientRecord(z.unknown())))
});

export function extractImfDataset({
	data,
	indicator,
	window
}: {
	data: unknown;
	indicator: string;
	window: { oldest: number; newest: number };
}): Dataset | undefined {
	const parsed = imfResponse.safeParse(data);
	const countries = parsed.success ? parsed.data.values?.[indicator] : undefined;
	// another shape, or not the indicator asked for: no answer, not "no data"
	if (!countries) return undefined;
	const dataset: Dataset = {};
	for (const [code, byYear] of Object.entries(countries)) {
		for (const [year, value] of Object.entries(byYear ?? {})) {
			if (typeof value !== 'number') continue;
			addFigure({ dataset, code, figure: { value, year: Number(year) }, window });
		}
	}
	return dataset;
}
