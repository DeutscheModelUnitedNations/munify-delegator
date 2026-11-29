import { m } from '#lib/paraglide/messages';
import type { IndicatorCode } from './catalogue';

/** What an indicator is called, and what its value means (unit, scale), in the reader's locale. */
export type IndicatorLabel = { title: () => string; desc: () => string };

const governance = (title: () => string, desc: () => string): IndicatorLabel => ({
	title,
	desc: () => `${desc()} · ${m.countryIndicatorGovernanceScale()}`
});

export const INDICATOR_LABELS: Record<IndicatorCode, IndicatorLabel> = {
	'GOV_WGI_VA.EST': governance(m.countryIndicatorVoice, m.countryIndicatorVoiceDesc),
	'GOV_WGI_PV.EST': governance(m.countryIndicatorStability, m.countryIndicatorStabilityDesc),
	'GOV_WGI_GE.EST': governance(
		m.countryIndicatorGovEffectiveness,
		m.countryIndicatorGovEffectivenessDesc
	),
	'GOV_WGI_RL.EST': governance(m.countryIndicatorRuleOfLaw, m.countryIndicatorRuleOfLawDesc),
	'GOV_WGI_CC.EST': governance(m.countryIndicatorCorruption, m.countryIndicatorCorruptionDesc),
	HDI: { title: m.countryIndicatorHdi, desc: m.countryIndicatorHdiDesc },
	VDEM_ELECTORAL: { title: m.countryIndicatorDemocracy, desc: m.countryIndicatorDemocracyDesc },
	IMF_GOV_DEBT: { title: m.countryIndicatorGovDebt, desc: m.countryIndicatorGovDebtDesc },
	'NY.GDP.MKTP.CD': { title: m.countryIndicatorGdp, desc: m.countryIndicatorGdpDesc },
	'NY.GDP.PCAP.CD': {
		title: m.countryIndicatorGdpPerCapita,
		desc: m.countryIndicatorGdpPerCapitaDesc
	},
	'NY.GDP.MKTP.KD.ZG': {
		title: m.countryIndicatorGdpGrowth,
		desc: m.countryIndicatorGdpGrowthDesc
	},
	'FP.CPI.TOTL.ZG': { title: m.countryIndicatorInflation, desc: m.countryIndicatorInflationDesc },
	'SL.UEM.TOTL.ZS': {
		title: m.countryIndicatorUnemployment,
		desc: m.countryIndicatorUnemploymentDesc
	},
	'SI.POV.GINI': { title: m.countryIndicatorGini, desc: m.countryIndicatorGiniDesc },
	'SP.POP.TOTL': { title: m.countryIndicatorPopulation, desc: m.countryIndicatorPopulationDesc },
	'SP.POP.GROW': {
		title: m.countryIndicatorPopulationGrowth,
		desc: m.countryIndicatorPopulationGrowthDesc
	},
	'SP.URB.TOTL.IN.ZS': { title: m.countryIndicatorUrban, desc: m.countryIndicatorUrbanDesc },
	'SP.DYN.LE00.IN': {
		title: m.countryIndicatorLifeExpectancy,
		desc: m.countryIndicatorLifeExpectancyDesc
	},
	'IT.NET.USER.ZS': { title: m.countryIndicatorInternet, desc: m.countryIndicatorInternetDesc },
	'EN.GHG.CO2.PC.CE.AR5': { title: m.countryIndicatorCo2, desc: m.countryIndicatorCo2Desc },
	'EG.FEC.RNEW.ZS': {
		title: m.countryIndicatorRenewables,
		desc: m.countryIndicatorRenewablesDesc
	},
	'MS.MIL.XPND.GD.ZS': { title: m.countryIndicatorMilitary, desc: m.countryIndicatorMilitaryDesc }
};
