import { addFigure, fetchSource, yearWindow, type Dataset } from './fetchSource';

/**
 * The most recent value of an Our World in Data chart (`slug`) for every country, from its CSV
 * (`entity,code,year,<value>,…`). OWID republishes sources such as UNDP's HDI and V-Dem under
 * their licences; aggregates (`OWID_WRL`, no code) and values older than ten years are left out.
 */
export async function fetchOwidDataset({
	slug,
	now = Date.now
}: {
	slug: string;
	now?: () => number;
}): Promise<Dataset | undefined> {
	return fetchSource({
		url: `https://ourworldindata.org/grapher/${encodeURIComponent(slug)}.csv?v=1&csvType=full&useColumnShortNames=true`,
		source: 'Our World in Data',
		indicator: slug,
		read: async (response) =>
			extractOwidDataset({ csv: await response.text(), window: yearWindow(now()) })
	});
}

/** The fields of one CSV line; quoted fields may hold commas ("Bonaire, Sint Eustatius and Saba"). */
export function csvFields(line: string): string[] {
	const fields: string[] = [];
	let field = '';
	let quoted = false;
	for (let index = 0; index < line.length; index++) {
		const char = line[index];
		if (char === '"' && quoted && line[index + 1] === '"') {
			field += '"';
			index++;
		} else if (char === '"') quoted = !quoted;
		else if (char === ',' && !quoted) {
			fields.push(field);
			field = '';
		} else field += char;
	}
	fields.push(field);
	return fields;
}

export function extractOwidDataset({
	csv,
	window
}: {
	csv: string;
	window: { oldest: number; newest: number };
}): Dataset | undefined {
	const [header, ...lines] = csv.trim().split(/\r?\n/);
	// not an OWID chart (an error page, a changed format): no answer, not "no data"
	if (header?.split(',').slice(0, 3).join(',') !== 'entity,code,year') return undefined;
	const dataset: Dataset = {};
	for (const line of lines) {
		const [, code, year, value] = csvFields(line);
		const figure = { value: Number(value), year: Number(year) };
		if (!code || !value || !Number.isFinite(figure.value) || !Number.isInteger(figure.year))
			continue;
		addFigure({ dataset, code, figure, window });
	}
	return dataset;
}
