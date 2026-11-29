export type CountryIndicatorFormat =
	'compact' | 'usdCompact' | 'usd' | 'decimal' | 'percent' | 'score' | 'index';

/**
 * A figure as the country information shows it, in `locale`: large numbers in the
 * locale's short scale ("83,3 Mio.", "83.3M"), money in US dollars as the World Bank reports it,
 * percentages from the World Bank's 0–100 values, governance estimates (about −2.5 to +2.5) with
 * two decimals and a sign, 0–1 indices (HDI, V-Dem) with three decimals. A value that rounds to zero shows no minus ("0 %", not "-0 %").
 */
export function formatIndicator({
	value,
	format,
	locale
}: {
	value: number;
	format: CountryIndicatorFormat;
	locale: string;
}): string {
	switch (format) {
		case 'compact':
			return new Intl.NumberFormat(locale, {
				notation: 'compact',
				maximumFractionDigits: 1
			}).format(value);
		case 'usdCompact':
			return new Intl.NumberFormat(locale, {
				style: 'currency',
				currency: 'USD',
				notation: 'compact',
				maximumFractionDigits: 1
			}).format(value);
		case 'usd':
			return new Intl.NumberFormat(locale, {
				style: 'currency',
				currency: 'USD',
				maximumFractionDigits: 0
			}).format(value);
		case 'decimal':
			return new Intl.NumberFormat(locale, {
				maximumFractionDigits: 1,
				signDisplay: 'negative'
			}).format(value);
		case 'score':
			return new Intl.NumberFormat(locale, {
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
				signDisplay: 'exceptZero'
			}).format(value);
		case 'index':
			return new Intl.NumberFormat(locale, {
				minimumFractionDigits: 3,
				maximumFractionDigits: 3
			}).format(value);
		case 'percent':
			return new Intl.NumberFormat(locale, {
				style: 'percent',
				maximumFractionDigits: 1,
				signDisplay: 'negative'
			}).format(value / 100);
	}
}
