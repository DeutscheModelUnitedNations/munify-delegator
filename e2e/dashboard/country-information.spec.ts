import { test, expect, type Page } from '../support/test';
import { fixedTestUser, loginAs } from '../support/auth';
import {
	E2E_COUNTRY_INFO_CONFERENCE_ID,
	E2E_COUNTRY_INFO_DELEGATE_ID,
	E2E_COUNTRY_INFO_SUPERVISOR_ID
} from '../seed/countryInfo';

// Covers the country information a delegate sees on the preparation dashboard and a supervisor
// opens from a supervised delegation's card: facts (bundled, no request), the World Bank figures
// (loaded in the browser, on their own) with their missing-data and failure states.
//
// The figures and the comparison come from the World Bank (and OWID, the IMF) through the server's
// cache; a spec must not depend on those services, so the browser's queries are answered here. The map's tiles are refused for the same
// reason: the globe has a boundary of its own and is not what this spec checks.

type FigureAnswer = 'figures' | 'error';

/** The variables of a GraphQL request, sent as GET parameters or as a POST body */
function variablesOf(request: {
	url(): string;
	postData(): string | null;
}): Record<string, unknown> {
	const body = request.postData();
	if (body) return JSON.parse(body).variables ?? {};
	return JSON.parse(new URL(request.url()).searchParams.get('variables') ?? '{}');
}

/** One indicator of the asked group for the asked countries, each ranked 124th of 207 */
function comparison(request: { url(): string; postData(): string | null }) {
	const variables = Object.values(variablesOf(request));
	const codes = variables.find((value): value is string[] => Array.isArray(value)) ?? [];
	return {
		data: {
			countryComparison: [
				{
					__typename: 'CountryComparisonIndicator',
					id: `GOV_WGI_VA.EST:${codes.join(',')}`,
					indicator: 'GOV_WGI_VA.EST',
					group: 'governance',
					worldCount: 207,
					worldMedian: 0.02,
					countries: codes.map((alpha3Code) => ({
						__typename: 'CountryStanding',
						id: `GOV_WGI_VA.EST.${alpha3Code}`,
						alpha3Code,
						value: -0.33,
						year: 2025,
						worldRank: 124,
						regionalGroup: 'African Group',
						regionRank: 15,
						regionCount: 54,
						regionMedian: -0.95
					}))
				}
			]
		}
	};
}

/** Answers the `countryIndicators` query; every other request goes to the app as usual. */
async function answerFigures(page: Page, answer: { current: FigureAnswer }) {
	await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
	await page.route('**/api/graphql**', async (route) => {
		const request = route.request();
		const operation = decodeURIComponent(request.url()) + (request.postData() ?? '');
		if (operation.includes('countryComparison'))
			return route.fulfill({ json: comparison(request) });
		if (!operation.includes('countryIndicators')) return route.continue();
		if (answer.current === 'error') {
			return route.fulfill({
				json: { errors: [{ message: 'The World Bank is down', extensions: { code: 'INTERNAL' } }] }
			});
		}
		const figure = (indicator: string, value: number | null, year: number | null) => ({
			__typename: 'CountryIndicator',
			id: `KEN.${indicator}`,
			alpha3Code: 'KEN',
			indicator,
			value,
			year
		});
		return route.fulfill({
			json: {
				data: {
					countryIndicators: [
						figure('SP.POP.TOTL', 57_532_493, 2025),
						figure('NY.GDP.MKTP.CD', 135_941_278_878, 2025),
						figure('NY.GDP.PCAP.CD', 2362.9, 2025),
						figure('SP.DYN.LE00.IN', 63.8, 2024),
						figure('SP.URB.TOTL.IN.ZS', null, null),
						figure('SL.UEM.TOTL.ZS', 5.4, 2025)
					]
				}
			}
		});
	});
}

test('a delegate sees their country, its figures, and gets them back after a failure', async ({
	page
}) => {
	const answer: { current: FigureAnswer } = { current: 'error' };
	await answerFigures(page, answer);
	await loginAs(page, fixedTestUser(E2E_COUNTRY_INFO_DELEGATE_ID), {
		startUrl: `/dashboard/${E2E_COUNTRY_INFO_CONFERENCE_ID}`
	});

	// the innermost section around the heading: the dashboard section, not a page-wide one
	const section = page
		.locator('section', {
			has: page.getByRole('heading', { name: 'Informationen zu deinem Land' })
		})
		.last();
	// Facts are bundled and show whatever the figures do
	await expect(section.getByText('Nairobi')).toBeVisible({ timeout: 30_000 });
	// a neighbour in the facts; the comparison's country picker lists it too, as an option
	await expect(section.getByRole('listitem').filter({ hasText: 'Tansania' })).toBeVisible();
	await expect(section.getByText('Ostafrika (Afrika)')).toBeVisible();

	// The figures failed on their own: a retry, nothing else of the section lost
	const retry = section.getByRole('button', { name: /Erneut versuchen/ });
	await expect(retry).toBeVisible({ timeout: 15_000 });
	answer.current = 'figures';
	await retry.click();

	await expect(section.getByText('57,5 Mio.')).toBeVisible({ timeout: 15_000 });
	await expect(section.getByText(/Einwohnerzahl · Stand 2025/)).toBeVisible();
	// A figure the World Bank has none of says so
	await expect(section.getByText('Keine Daten der World Bank')).toBeVisible();
	await expect(section.getByText('Nairobi')).toBeVisible();

	// Comparing countries: Kenya next to Germany, then in the world and its regional group
	const comparing = section.getByRole('region', { name: 'Länder vergleichen' });
	await expect(comparing.getByText('Mitsprache & Rechenschaft')).toBeVisible({ timeout: 15_000 });
	await expect(comparing.getByText('Platz 124 von 207').first()).toBeVisible();
	await comparing.getByRole('button', { name: 'Welt & Region' }).click();
	await expect(comparing.getByText('Afrikanische Gruppe')).toBeVisible({ timeout: 15_000 });
	await expect(comparing.getByText(/Platz 15 von 54/)).toBeVisible();
});

test('a supervisor opens the country information of a supervised delegation', async ({ page }) => {
	await answerFigures(page, { current: 'figures' });
	await loginAs(page, fixedTestUser(E2E_COUNTRY_INFO_SUPERVISOR_ID), {
		startUrl: `/dashboard/${E2E_COUNTRY_INFO_CONFERENCE_ID}`
	});

	await page.getByRole('button', { name: 'Länderinfos' }).click({ timeout: 30_000 });
	const drawer = page.getByRole('dialog', { name: 'Informationen zu Kenia' });
	await expect(drawer).toBeVisible();
	await expect(drawer.getByText('Nairobi')).toBeVisible();
	await expect(drawer.getByText('57,5 Mio.')).toBeVisible({ timeout: 15_000 });

	// Closing gives the page its scrolling back
	await page.keyboard.press('Escape');
	await expect(drawer).toBeHidden();
	await expect(page.locator('body')).not.toHaveClass(/overflow-hidden/);
});
