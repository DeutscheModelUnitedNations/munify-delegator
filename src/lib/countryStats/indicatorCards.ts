import { m } from '#lib/paraglide/messages';
import { COUNTRY_INDICATORS, type CountryIndicatorCode } from './indicators';
import { catalogueEntry } from './catalogue';
import { INDICATOR_LABELS } from './indicatorLabels';
import { formatIndicator } from './formatIndicator';

function formatOf(code: CountryIndicatorCode) {
	return catalogueEntry(code)?.format ?? 'decimal';
}

export type IndicatorFigure = { indicator: string; value: number | null; year: number | null };

/** What a card says when there is a value: its unit, and the year when known. */
function describe({ code, year }: { code: CountryIndicatorCode; year: number | null }) {
	const desc = INDICATOR_LABELS[code].desc();
	return year ? `${desc} · ${m.countryIndicatorAsOf({ year: String(year) })}` : desc;
}

/**
 * One card per indicator of the country information, in display order, from what the API
 * answered; an indicator it has no value for reads "–" and says so.
 */
export function indicatorCards({
	figures,
	locale
}: {
	figures: IndicatorFigure[];
	locale: string;
}) {
	return COUNTRY_INDICATORS.map(({ code, icon }) => {
		const format = formatOf(code);
		const figure = figures.find(({ indicator }) => indicator === code);
		const title = INDICATOR_LABELS[code].title();
		if (figure?.value == null)
			return { code, icon, title, value: '–', desc: m.countryIndicatorNoData() };
		return {
			code,
			icon,
			title,
			value: formatIndicator({ value: figure.value, format, locale }),
			desc: describe({ code, year: figure.year })
		};
	});
}
