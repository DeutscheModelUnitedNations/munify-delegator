import type { CountryIndicatorFormat } from './formatIndicator';

/**
 * Every indicator the country information knows, with where it comes from, the topic tab it is
 * compared in and how it is formatted. One fixed catalogue for every conference
 * (`docs/plans/country-comparison.md`). The API serves only these codes, so it is no open proxy.
 * Labels are messages keyed by code (`indicatorLabels.ts`).
 */

export const INDICATOR_GROUPS = ['governance', 'economy', 'society', 'climateSecurity'] as const;
export type IndicatorGroup = (typeof INDICATOR_GROUPS)[number];

/**
 * Where an indicator comes from: the World Bank's API (`wbSource` 2 is the WDI, 3 the governance
 * set), an Our World in Data chart (republishing UNDP and V-Dem), or the IMF's DataMapper.
 */
export type IndicatorSource =
	| { provider: 'worldBank'; wbSource: 2 | 3 }
	| { provider: 'owid'; slug: string }
	| { provider: 'imf'; indicator: string };

export type CatalogueEntry = {
	code: string;
	source: IndicatorSource;
	/** The topic tab of the comparison; the figure cards show some indicators without one. */
	group: IndicatorGroup | undefined;
	format: CountryIndicatorFormat;
};

const wdi: IndicatorSource = { provider: 'worldBank', wbSource: 2 };
const wgi: IndicatorSource = { provider: 'worldBank', wbSource: 3 };
const owid = (slug: string): IndicatorSource => ({ provider: 'owid', slug });
const imf = (indicator: string): IndicatorSource => ({ provider: 'imf', indicator });

export const INDICATOR_CATALOGUE = [
	// governance: the Worldwide Governance Indicators, estimates from about −2.5 to +2.5
	{ code: 'GOV_WGI_VA.EST', source: wgi, group: 'governance', format: 'score' },
	{ code: 'GOV_WGI_PV.EST', source: wgi, group: 'governance', format: 'score' },
	{ code: 'GOV_WGI_GE.EST', source: wgi, group: 'governance', format: 'score' },
	{ code: 'GOV_WGI_RL.EST', source: wgi, group: 'governance', format: 'score' },
	{ code: 'GOV_WGI_CC.EST', source: wgi, group: 'governance', format: 'score' },
	// UNDP's Human Development Index and V-Dem's electoral democracy index, both 0 to 1
	{
		code: 'HDI',
		source: owid('human-development-index'),
		group: 'governance',
		format: 'index'
	},
	{
		code: 'VDEM_ELECTORAL',
		source: owid('electoral-democracy-index'),
		group: 'governance',
		format: 'index'
	},
	// economy
	{ code: 'NY.GDP.MKTP.CD', source: wdi, group: 'economy', format: 'usdCompact' },
	{ code: 'NY.GDP.PCAP.CD', source: wdi, group: 'economy', format: 'usd' },
	{ code: 'NY.GDP.MKTP.KD.ZG', source: wdi, group: 'economy', format: 'percent' },
	{ code: 'FP.CPI.TOTL.ZG', source: wdi, group: 'economy', format: 'percent' },
	{ code: 'SL.UEM.TOTL.ZS', source: wdi, group: 'economy', format: 'percent' },
	{ code: 'SI.POV.GINI', source: wdi, group: 'economy', format: 'decimal' },
	{ code: 'IMF_GOV_DEBT', source: imf('GGXWDG_NGDP'), group: 'economy', format: 'percent' },
	// society
	{ code: 'SP.POP.TOTL', source: wdi, group: 'society', format: 'compact' },
	{ code: 'SP.POP.GROW', source: wdi, group: 'society', format: 'percent' },
	{ code: 'SP.URB.TOTL.IN.ZS', source: wdi, group: 'society', format: 'percent' },
	{ code: 'SP.DYN.LE00.IN', source: wdi, group: 'society', format: 'decimal' },
	{ code: 'IT.NET.USER.ZS', source: wdi, group: 'society', format: 'percent' },
	// climate & security
	{ code: 'EN.GHG.CO2.PC.CE.AR5', source: wdi, group: 'climateSecurity', format: 'decimal' },
	{ code: 'EG.FEC.RNEW.ZS', source: wdi, group: 'climateSecurity', format: 'percent' },
	{ code: 'MS.MIL.XPND.GD.ZS', source: wdi, group: 'climateSecurity', format: 'percent' }
] as const satisfies readonly CatalogueEntry[];

export type IndicatorCode = (typeof INDICATOR_CATALOGUE)[number]['code'];

const byCode = new Map<string, CatalogueEntry>(
	INDICATOR_CATALOGUE.map((entry) => [entry.code, entry])
);

export function catalogueEntry(code: string): CatalogueEntry | undefined {
	return byCode.get(code);
}

export function isIndicatorCode(code: string): code is IndicatorCode {
	return byCode.has(code);
}

export function indicatorsOfGroup(group: IndicatorGroup): IndicatorCode[] {
	return INDICATOR_CATALOGUE.filter((entry) => entry.group === group).map(({ code }) => code);
}
