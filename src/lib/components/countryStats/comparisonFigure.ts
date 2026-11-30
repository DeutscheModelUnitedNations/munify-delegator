import { m } from '#lib/paraglide/messages';
import { catalogueEntry } from '#lib/countryStats/catalogue';
import { formatIndicator } from '#lib/countryStats/formatIndicator';

/** A compared value as the views show it: formatted with its year, or that there is none */
export function comparedValue({
	indicator,
	value,
	year,
	locale
}: {
	indicator: string;
	value: number | null;
	year: number | null;
	locale: string;
}): string {
	if (value === null) return m.countryComparisonNoValue();
	const formatted = formatIndicator({
		value,
		format: catalogueEntry(indicator)?.format ?? 'decimal',
		locale
	});
	return year ? `${formatted} ${m.countryComparisonAsOf({ year: String(year) })}` : formatted;
}
