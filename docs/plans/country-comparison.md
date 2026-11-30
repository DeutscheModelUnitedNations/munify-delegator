# Comparing countries (plan)

Status: **built** (all five phases); how it works: `docs/architecture/country-information.md`. Builds on the country information
(`docs/architecture/country-information.md`). Sources, licences and endpoints below are from
desk research and are marked _verify_ where they must be checked before building on them.

## Goal

A delegate preparing a country should be able to put its numbers in context: _is 3 % unemployment
much? how does my country stand next to the others in my committee?_ Supervisors see the same in
their drawer.

## Decisions

| Topic        | Decision                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Indicators   | **One fixed catalogue** in code, the same for every conference. Governance: WGI (rule of law, control of corruption, voice & accountability, government effectiveness, political stability), HDI, V-Dem democracy index. Economy & society: CO₂ per capita, renewable share, military spending % GDP, internet users, urban population, population growth, Gini, GDP growth, inflation, government debt (IMF). |
| Rankings     | Freedom House, RSF press freedom, TI CPI: **links only**, per country, no numbers (licences).                                                                                                                                                                                                                                                                                                                  |
| Layout       | **Tabs per topic group**: Governance · Economy · Society · Climate & security. Latest value with its year only, no history.                                                                                                                                                                                                                                                                                    |
| Colouring    | **Neutral**: bars and dots show position only, never good/bad colours.                                                                                                                                                                                                                                                                                                                                         |
| Country view | Own country **plus one other**. Germany preselected; another pick is remembered in the browser (`localStorage`, per-viewer convenience).                                                                                                                                                                                                                                                                       |
| Committee    | **One committee at a time** (the delegation's committees); pick an indicator, see the committee's nations as a sorted bar list, own country highlighted.                                                                                                                                                                                                                                                       |
| World/region | Rank and percentile among all countries and within the **UN regional group**, with both medians.                                                                                                                                                                                                                                                                                                               |
| Base country | Always the assigned nation; no country browser. **NSA delegations** get the comparison too, picking both countries themselves.                                                                                                                                                                                                                                                                                 |
| Audience     | Delegates and supervisors, where the country information is (dashboard section, supervisor drawer).                                                                                                                                                                                                                                                                                                            |
| Delivery     | Own branch **stacked on** the country information PR, own draft PR; built in the phases below.                                                                                                                                                                                                                                                                                                                 |

## Candidate sources

| Source                                                                            | What                                                                                                                                                         | Access                                                                                             | Licence                                                                        | Coverage / cadence                           |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------- |
| **World Bank WDI**                                                                | CO₂ per capita, military spending % GDP, internet users, health/education spending, Gini, urbanisation, electricity access, population growth                | same API as today: `api.worldbank.org/v2/country/{all\|ISO3}/indicator/{code}?format=json&mrnev=1` | CC BY 4.0                                                                      | ~217 economies, yearly                       |
| **Worldwide Governance Indicators** (WB)                                          | voice & accountability, political stability, government effectiveness, regulatory quality, rule of law, control of corruption (−2.5…2.5 and percentile rank) | WB API, source 3 (_verify_: codes were renamed in the 2024 revision)                               | CC BY 4.0                                                                      | ~214 countries, yearly                       |
| **UNDP Human Development Report**                                                 | HDI, gender inequality index, inequality-adjusted HDI                                                                                                        | CSV downloads; API at hdrdata.org needs a free key (_verify_)                                      | CC BY 3.0 IGO (_verify_)                                                       | ~190, yearly                                 |
| **V-Dem**                                                                         | electoral / liberal democracy index                                                                                                                          | CSV (large), or via Our World in Data                                                              | CC BY-SA 4.0                                                                   | ~180, yearly                                 |
| **Our World in Data**                                                             | ready-made series incl. HDI, V-Dem, CO₂, energy mix, life satisfaction; one consistent format                                                                | `ourworldindata.org/grapher/<slug>.csv` + `.metadata.json` (_verify_ query params)                 | CC BY 4.0 for OWID work; third-party data keep their licence (check per chart) | varies                                       |
| **IMF DataMapper**                                                                | GDP growth, inflation, government debt, current account, incl. projections                                                                                   | `imf.org/external/datamapper/api/v1/{indicator}/{ISO3}`, no key                                    | IMF terms, reuse with attribution (_verify_)                                   | ~190, twice a year                           |
| **WHO GHO**                                                                       | health: UHC index, physicians per 1000, child mortality                                                                                                      | OData API `ghoapi.azureedge.net/api/{indicator}`                                                   | CC BY-NC-SA 3.0 IGO (_verify_ — NC may be fine for a non-profit)               | ~194, yearly                                 |
| **ND-GAIN**                                                                       | climate vulnerability and readiness                                                                                                                          | CSV download                                                                                       | open, attribution (_verify_)                                                   | ~185, yearly                                 |
| Freedom House, RSF Press Freedom, TI CPI, EIU Democracy Index, Global Peace Index | well-known rankings                                                                                                                                          | downloads                                                                                          | restrictive (permission, ND or registration)                                   | **links only** unless permission is obtained |

## Shape

### Data

The current cache is per country and indicator. Ranks, region medians and committee peers need an
indicator **for every country**, and the World Bank gives that in one call
(`country/all/indicator/{code}?mrnev=1&per_page=400`, _verify_ `mrnev` with `all`). So:

1. Turn the cache into **datasets**: one entry per (source, indicator) with the value and year of
   every country, `refreshAt` as today. Seven indicators today = seven requests a week instead of
   seven per country. The country figures read from the dataset.
2. A **provider** per source (`worldBank`, `owid`, `imf`, …) with one function: indicator →
   `{ [alpha3]: { value, year } }`. The cache and everything above stay source-agnostic.
3. Indicator definitions grow from `COUNTRY_INDICATORS` into a catalogue: source, code, unit/format,
   direction (is higher better? for colouring only, never judging), group (governance, economy,
   climate…), licence/attribution text.
4. Still no table: datasets are public, small (≈ 200 numbers each) and rebuilt from the source.
   If the outage behaviour is not enough, a weekly `delegator-jobs` job can pre-warm them.

### API

- `countryComparison(alpha3Codes: [String!]!, group: String)` → for each indicator of the group:
  values of the asked countries, plus world and region median, the asked countries' rank and
  percentile.
- Committee peers come from what the client already knows (the delegate's committees and their
  nations); the client passes their codes. No new permission: the data is public, the peer list is
  the caller's own.

### UI sketch

Below the World Bank figures, a "Compare" card:

- A **country picker** (search with flags, Germany preselected) and a **tab bar**: _Country_ ·
  _Committee_ · _World & region_.
- _Country_: two columns (your country, the other) per indicator, the better-ranked one not
  highlighted as "better" — MUN is about perspective, the bar just shows the position.
- _Committee_: one indicator at a time (select), the committee's nations as a sorted bar list, your
  country highlighted. Good for spotting likely allies.
- _World & region_: per indicator a strip with all countries as dots, your country, the region
  median and the world median marked, plus "rank 34 of 189".
- Groups as small headings: Governance & democracy, Economy, Society, Climate.
- Every figure with its year and source; the sources line lists the licences used.

## Open questions

- Network access for UNDP, Our World in Data and IMF from the build container (asked for when phase 5 starts).
- Exact WGI codes after the 2024 revision, `mrnev` with `country/all` (_verify_ in phase 1).

## Phases

1. Dataset cache + World Bank `all` provider; switch today's figures to it (no UI change).
2. Comparison API + "Country" tab with Germany default and the picker.
3. World & region tab (ranks, medians).
4. Committee tab.
5. Further providers (OWID/V-Dem, UNDP, IMF) behind the catalogue.
