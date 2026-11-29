import type { IndicatorCode } from './catalogue';

/**
 * The figure cards below the country facts, in display order: a few catalogue indicators with an
 * icon. Where they come from and how they are formatted is the catalogue's (`catalogue.ts`).
 */
export const COUNTRY_INDICATORS = [
	{ code: 'SP.POP.TOTL', icon: 'users' },
	{ code: 'NY.GDP.MKTP.CD', icon: 'chart-line-up' },
	{ code: 'NY.GDP.PCAP.CD', icon: 'coins' },
	{ code: 'SP.DYN.LE00.IN', icon: 'heartbeat' },
	{ code: 'SP.URB.TOTL.IN.ZS', icon: 'buildings' },
	{ code: 'SL.UEM.TOTL.ZS', icon: 'briefcase' }
] as const satisfies readonly { code: IndicatorCode; icon: string }[];

export type CountryIndicatorCode = (typeof COUNTRY_INDICATORS)[number]['code'];

export const COUNTRY_INDICATOR_CODES: readonly CountryIndicatorCode[] = COUNTRY_INDICATORS.map(
	({ code }) => code
);
