import worldCountries from 'world-countries';

/**
 * Pure helpers of comparing countries (`CountryComparison.svelte`): positions on the neutral
 * strips, the countries to pick from, the remembered comparison partner, committee rankings.
 */

/** The country a comparison starts with when none was picked before */
export const DEFAULT_PARTNER = 'DEU';
/** For the rare case the own country is the default, the next best known one */
const FALLBACK_PARTNER = 'FRA';
const PARTNER_KEY = 'countryComparison.partner';

/**
 * Where a rank sits on a strip from the lowest value (0) to the highest (1). By rank, not value:
 * dollars, percentages and governance estimates all read the same way, and outliers do not
 * squeeze everyone else into a corner.
 */
export function stripPosition({ rank, count }: { rank: number; count: number }): number {
	if (count <= 1) return 0.5;
	return Math.min(1, Math.max(0, (count - rank) / (count - 1)));
}

export type CountryOption = { alpha3Code: string; alpha2Code: string; name: string };

/**
 * Every independent country or UN member state to compare with, by its name in `locale`
 * (world-countries ships German names; anything else reads the English common name).
 */
export function countryOptions(locale: string): CountryOption[] {
	const collator = new Intl.Collator(locale);
	return worldCountries
		.filter(({ independent, unMember }) => independent || unMember)
		.map((country) => ({
			alpha3Code: country.cca3,
			alpha2Code: country.cca2.toLowerCase(),
			name: (locale === 'de' ? country.translations.deu?.common : undefined) ?? country.name.common
		}))
		.toSorted((a, b) => collator.compare(a.name, b.name));
}

/** Germany, or for Germany itself France */
export function defaultPartner(own: string | undefined): string {
	return own === DEFAULT_PARTNER ? FALLBACK_PARTNER : DEFAULT_PARTNER;
}

type PartnerStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): PartnerStorage | undefined {
	try {
		return typeof localStorage === 'undefined' ? undefined : localStorage;
	} catch {
		return undefined;
	}
}

const isKnownCode = (code: string) => worldCountries.some(({ cca3 }) => cca3 === code);

function readStored(storage: PartnerStorage | undefined): string | null {
	try {
		return storage?.getItem(PARTNER_KEY) ?? null;
	} catch {
		return null;
	}
}

/**
 * The partner picked last time in this browser, else Germany; never the own country. Storage
 * can be missing or refuse (private windows), so it only ever falls back.
 */
export function rememberedPartner({
	own,
	storage = browserStorage()
}: {
	own: string | undefined;
	storage?: PartnerStorage;
}): string {
	const stored = readStored(storage);
	const candidate = stored && isKnownCode(stored) ? stored : DEFAULT_PARTNER;
	return partnerFor({ own, picked: candidate });
}

/**
 * The partner to compare with: the picked one, or the default where it is the own country (also
 * when the own country changes to the picked one while the page stays open).
 */
export function partnerFor({ own, picked }: { own: string | undefined; picked: string }): string {
	return picked === own ? defaultPartner(own) : picked;
}

export function rememberPartner({
	code,
	storage = browserStorage()
}: {
	code: string;
	storage?: PartnerStorage;
}) {
	try {
		storage?.setItem(PARTNER_KEY, code);
	} catch {
		// a convenience only; nothing to do without storage
	}
}

export type RankedCountry = { alpha3Code: string; value: number | null };

/**
 * A committee's countries for one indicator, highest value first, those without a figure last,
 * each with its bar length: from a sliver for the lowest to full for the highest, so negative
 * governance estimates get bars too.
 */
export function committeeRanking<T extends RankedCountry>(
	countries: T[]
): { country: T; share: number | undefined }[] {
	const values = countries.flatMap(({ value }) => (value === null ? [] : [value]));
	const min = Math.min(...values);
	const max = Math.max(...values);
	const share = (value: number) => (max === min ? 1 : 0.05 + (0.95 * (value - min)) / (max - min));
	return countries
		.toSorted((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity))
		.map((country) => ({
			country,
			share: country.value === null ? undefined : share(country.value)
		}));
}
