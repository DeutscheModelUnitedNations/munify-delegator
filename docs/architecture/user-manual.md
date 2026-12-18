# User manual, help and tours

The in-app manual at `/docs`, the help button on every page, the guided tours and the generated
screenshots. The kit behind them is `@deutschemodelunitednations/docs-kit` (shared with chase).

## The manual

- **Pages are Markdown** in `docs/<locale>/user-manual/` (`de`, `en`) at the repository root,
  bundled into the server build by `#lib/docs/content.server.ts` (`import.meta.glob`). A page
  missing in a locale falls back to German. `docs/review/` and `docs/architecture/` are internal and
  not served.
- **Routes**: `src/routes/docs/` (`+layout.server.ts` loads the titles, `[...slug]` a page). This
  is one of the few server loads the app keeps: the manual is content, not API data. English lives
  below `/en/docs`.
- **Sidebar**: `#lib/docs/nav.ts` holds only the order and category labels; titles come from each
  file's frontmatter. Slugs are paths below `docs/<locale>/` without `.md`.
- **Rendering**: `renderDelegatorDoc` (`#lib/docs/render.ts`) renders a page for a locale (which
  picks the screenshots' language) and keeps links inside the locale's base path. Admonitions use
  the app's icons (`ph-duotone`).
- Pages are written for organisers and participants, in plain words. German is informal and
  gender-inclusive like the app (CLAUDE.md, Internationalization).

## Help button

`HelpButton.svelte` in the authenticated header offers the current route's manual page (and
section) and tour. The map is `routeHelp` in `#lib/docs/routeHelp.ts`, keyed by `RouteId`, so
renaming or removing a route breaks the type check until the map follows. A route without an
entry gets the manual's start page (`helpForRoute`, `specific` false). Routes serving several
audiences pick their tour from the screen (the paper hub reads which view is shown; a paper shows
the reviewer's tour where the review form is).

## Tours

- driver.js tours, loaded lazily (`runTour`, `takeTour`): driver.js and its styles arrive only when
  a tour starts, and the tours' copy is not in every page's bundle.
- **Every team page has one**: `src/lib/docs/tours/team/<page>.tour.ts`, exported as
  `<page>Tour`, wired in `routeHelp.ts`. `help.test.ts` fails for a page in `teamRoutes` without
  one. Participant tours sit beside them (`participantDashboard`, `registrationChoice`,
  `paperhub/`).
- Steps point at `data-tour` anchors named `team.<page>.<part>`; shared parts use `grid.toolbar`,
  `grid.views`, `grid.table`, `scanner.*`, `chat.*`. `tourAnchorsSuite` in `docs.test.ts` fails
  when a component loses an anchor a tour still uses, so keep anchors when restyling.
- Texts are Paraglide messages (`m.tour…`). They are shown as plain text: driver.js prints `**`
  literally.

## Screenshots

- A page embeds a screenshot as `![alt](shot:<id>)`. Every id is listed in
  `scripts/docs-screenshots/shots.ts` (`SHOTS`), captured in each locale and in light and dark into
  `static/docs-assets/screenshots/<locale>/<theme>/`.
- `bun run docs:screenshots [prefix]` (`run.ts`) migrates and small-seeds its own database
  (`DOCS_DATABASE_URL`, default `delegator_docs`), never the dev one, and starts its own dev server
  over HTTPS (live queries need HTTP/2). Stop your own dev server first: both need ports 5173 and 8090. `DOCS_LOCALES` / `DOCS_THEMES` narrow a run.
- Shots only look, they never change data: the seed is loaded once per run.
- The `marketing/` prefix captures munify.cloud's shots and records its feature video instead
  (`marketing.ts`, `marketingVideo.ts`, `video/`); see "munify.cloud follows releases" in
  CLAUDE.md.

## Checks

`src/lib/docs/docs.test.ts` (`docsSuite` from the kit) fails when a page is missing from the
sidebar or from one locale, a link, section or help target points nowhere, a `shot:` id is not in
the list or not captured, or a listed shot is used nowhere. `help.test.ts` checks the route map and
that every tour loads with its words in place.

## When the UI changes

Update `docs/de` and `docs/en`, keep the `data-tour` anchors (or move the tour with them), keep
the page's tour true, and rerun the affected screenshots (`bun run docs:screenshots team/…`).
