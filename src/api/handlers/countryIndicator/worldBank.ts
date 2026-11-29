import { z } from 'zod';
import { addFigure, fetchSource, yearWindow, type Dataset } from './fetchSource';

/**
 * The most recent value of `indicator` for every country from the World Bank's open API, in one
 * request (`country/all`, `mrnev=1`: most recent non-empty value). Regional aggregates
 * ("Africa Eastern and Southern") and values older than ten years are left out. `undefined` when
 * the API did not answer usably, so the cache keeps what it had.
 */
export async function fetchWorldBankDataset({
	indicator,
	wbSource,
	now = Date.now
}: {
	indicator: string;
	wbSource: number;
	now?: () => number;
}): Promise<Dataset | undefined> {
	const response = await fetchSource({
		url: `https://api.worldbank.org/v2/country/all/indicator/${encodeURIComponent(indicator)}?format=json&mrnev=1&per_page=400&source=${wbSource}`,
		source: 'World Bank',
		indicator
	});
	if (!response) return undefined;
	return extractDataset({ data: await response.json(), window: yearWindow(now()) });
}

/** An entry of the data page; anything that is not one carrying a number counts as no value. */
const indicatorEntry = z
	.object({ countryiso3code: z.string(), value: z.number(), date: z.coerce.number().int() })
	.nullable()
	.catch(null);

/** The API answers `[paging, entries]`; an unknown indicator answers a message instead. */
const indicatorResponse = z.tuple([z.unknown(), z.array(indicatorEntry)], z.unknown());

function extractDataset({
	data,
	window
}: {
	data: unknown;
	window: { oldest: number; newest: number };
}): Dataset {
	const parsed = indicatorResponse.safeParse(data);
	const dataset: Dataset = {};
	if (!parsed.success) return dataset;
	for (const entry of parsed.data[1]) {
		if (!entry) continue;
		addFigure({
			dataset,
			code: entry.countryiso3code,
			figure: { value: entry.value, year: entry.date },
			window
		});
	}
	return dataset;
}
