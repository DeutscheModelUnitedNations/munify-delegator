# Country information

What delegates (preparation stage dashboard, "Information on your country") and their supervisors
(**Country information** on a supervised delegation's card, a `Drawer`) see about an assigned
nation. One component, `#lib/components/countryStats/CountryStats.svelte`, in three parts that load
independently, each in its own `<svelte:boundary>` with a skeleton and `LoadError`:

| Part    | Component                          | Data                                                                              |
| ------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| Globe   | `CountryGlobe` → `CountryGlobeMap` | world-countries outlines (`#lib/countryStats/countryShapes`), OpenFreeMap basemap |
| Facts   | `CountryFacts`                     | world-countries (`#lib/countryStats/countryFacts`), bundled, no request           |
| Figures | `CountryIndicatorStats`            | `countryIndicators` query → World Bank, cached by the server                      |

## Figures: catalogue, sources, cache

- **Catalogue** (`#lib/countryStats/catalogue.ts`): every indicator with its source, topic group
  (`governance`, `economy`, `society`, `climateSecurity`) and format; one fixed list for every
  conference. The API serves only these codes, so it is no open proxy. Labels are messages keyed by
  code (`indicatorLabels.ts`), formatting is `formatIndicator` (Intl: short scales, USD, percent,
  ±governance estimates, 0–1 indices; a value rounding to zero shows no minus). The figure cards are
  a few catalogue entries with an icon (`indicators.ts`, `indicatorCards.ts`).
- **Sources** (`#api/handlers/countryIndicator/`), each answering a whole dataset (one indicator,
  every country) in one request through `fetchSource.ts` (15 s timeout, a user agent naming the
  project — the IMF answers Node's default `node` with 403):
  - `worldBank.ts`: `country/all/indicator/<code>?mrnev=1` (WDI source 2, governance indicators
    `GOV_WGI_*` source 3).
  - `ourWorldInData.ts`: a chart's CSV (`grapher/<slug>.csv`) — UNDP's HDI, V-Dem's electoral
    democracy index.
  - `imf.ts`: DataMapper (`GGXWDG_NGDP`, government debt); only years up to last year, the current
    one is still a projection.
    Values older than ten years and aggregates are dropped, on fetch and again on every read
    (`currentFigures`: a cached figure ages out); Kosovo (`XKX`, `OWID_KOS`, `UVK`) becomes
    world-countries' `UNK`.
- **Cache** (`datasetCache.ts`): Redis (`country-data:v1:<code>`, kept 180 days) when `REDIS_URL`
  is set, else process memory — public data, nobody's. A dataset is fresh for 7 days, then fetched
  again on the next request; a failed fetch serves the stale one (or none) and is retried after 15
  minutes, so an outage neither empties the page nor sends every view to the source. Concurrent
  requests for one dataset share one fetch. Bump the key's version when the entry shape changes.
- **API**: `countryIndicators(alpha3Code)` (the cards) and `countryComparison(group, alpha3Codes)`:
  per indicator of the group each country's figure, rank and median in the world and in its UN
  regional group (`ranking.ts`; rank 1 is the highest value, neutral). Anybody signed in
  (`countryIndicatorPermissions.ts`); no abilities, no table, no pubsub (one-shot `client.query`).
  Classified visible for MCP.

## Globe

- MapLibre with `projection: { type: 'globe' }` and the app's OpenFreeMap style (`mapStyle()`).
- Outlines: world-countries ships one GeoJSON file per country (9 MB together, Russia 0.8 MB). Only
  their URLs are bundled (`import.meta.glob(…, { query: '?url', eager: true })`); the browser fetches
  the country's and its neighbours' (`borders`) when the globe shows. A neighbour failing is left
  out; the country failing throws into the boundary's `LoadError`.
- Country filled blue, neighbours gold with their name on hover; countries under 30 000 km² also get
  a dot. Zoom from the area (`zoomForArea`, 1.5–2.5, so the globe stays round). A crosshair control
  flies back to the country.
- `CountryGlobeMap` takes everything as plain props: layers render in the map's children, where an
  awaited `$derived` read never renders (as `stats/widgets/AreaMap.svelte`).

## Facts

From world-countries: capital(s), area, region/subregion (translated by `worldRegions.ts`; a name
the package adds later shows untranslated), landlocked, neighbours with flags, languages and
currencies (`Intl.DisplayNames`, falling back to the package's English names), demonym (English
only — the package has no German ones), calling code (`callingCodeOf`: root + suffix for a single
suffix, the root alone for shared plans like +1 and +7), TLD, ISO codes.

## Comparing countries

`CountryComparison` (decisions: `docs/plans/country-comparison.md`), below the figures
(`CountryStats` with `comparison`) and, for non-state actor delegations, on its own in their
section (`CountryComparisonSection`). A view switch and topic tabs; each view queries
`countryComparison` itself:

- `CompareWithCountry`: the own country next to one other; Germany preselected (France for
  Germany), another pick remembered in the browser (`rememberedPartner`, read after mount so server
  and browser render alike). Without an own country both are picked.
- `CompareInCommittee`: one of the delegation's committees at a time (its role's committees, all
  committees with nations when it sits in none), one indicator as a sorted bar list
  (`committeeRanking`), the own country highlighted.
- `CompareInWorld`: rank and median worldwide and in the UN regional group (`StandingPanel`).

**Loading**: a view's pickers render at once; its figures (`CountryPairFigures`,
`CommitteeRankingFigures`, `WorldStandingFigures`) load in a `LoadingBoundary` keyed by topic and
countries. A click on a view, topic or country therefore shows at once with grey blocks until the
(possibly uncached, seconds-long) sources answer. Without the key Svelte would keep the old figures
and hold back the click itself until the new ones arrive. Another indicator in the committee view
needs no request (the query loads the whole topic). `CountryComparison.dom.svelte.test.ts`.

Positions sit on `PositionStrip`s **by rank, not value** (`stripPosition`), so every scale reads the
same way and the median is the middle; no good/bad colours. Freedom House, RSF and TI are links
only (`RankingLinks`): their licences do not let us show their figures. The topic tabs sit in a
`w-0 min-w-full` wrapper, so they scroll on phones instead of widening the page.
