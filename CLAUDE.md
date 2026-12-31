# CLAUDE.md

Guidance for Claude Code in this repository. UI conventions are in [CLAUDE-UI.md](./CLAUDE-UI.md);
the domain areas are documented in `docs/architecture/` (index below) — **read the matching file
before working in that area**.

## Project Overview

MUNify DELEGATOR: SvelteKit app for Model United Nations conference registration, delegation
assignment and organisation, built for DMUN e.V. It shares stack and structure with the sibling
project MUNify CHASE: when something is not answered here, how chase does it is the intended answer.

**Stack:** SvelteKit + Svelte 5 (runes, `experimental.async`), TailwindCSS 4 + DaisyUI, PostgreSQL
via Drizzle ORM (relational API, drizzle-kit migrations), GraphQL via
[rumble](https://github.com/m1212e/rumble) 1.0 (a Rust engine in wasm: drizzle + ability layer) with a
generated typed client over urql, OIDC auth (Logto; oidc-mock locally), Paraglide-JS i18n (default
German), Bun as package manager/runtime, OpenTelemetry, pino logging.

## Commands

```bash
bun install
bun run dev              # Docker (Postgres, RustFS S3 bucket, …) + dev server
bun run dev:docker / dev:server
bunx lefthook install    # git hooks

bun run db:generate      # write a migration for src/api/db/schema/
bun run db:migrate       # apply migrations
bun run db:push          # push schema without migration (throwaway DBs only)
bun run db:reset         # drop every table and enum
bun run db:seed:dev      # wipe + refill dev DB and bucket (all stages, personas, crowd, ~490k bulk users, ~6 min)
bun run db:seed:dev:small # same without the bulk: ~570 users, seconds
bun run dev:accounts     # rewrite oidc-mock.yaml users from seed-data/devAccounts.ts
bun scripts/buildZipCoordinates.ts # rebuild the stats map's ZIP area centres from GeoNames
bun run db:nuke          # recreate the container and migrate
bun run db:studio
bash scripts/migrationUpgrade.sh [ref] # migrate + small-seed the last release, then migrate this checkout (wipes the DB)
bash scripts/migrationBases.sh [n]     # the n tags CI upgrades from (previous release + older migration states)

bun run format
bun run check            # PREFERRED type check (svelte-check --tsgo, incremental)
bun run typecheck        # tsc only (TypeScript 7)
bun run lint             # slow (~2 min uncached); pre-push lints pushed files
bun run fallow / fallow:audit / fallow:health
bun test / test:watch / coverage
bun run test:e2e:coverage

bun run i18n:check / i18n:validate / i18n:translate / add-translation
bun run build            # app + compute workers (tsdown); jobs image: bun run build:jobs
bun run preview
```

- Dev server and `vite preview` (e2e) serve **HTTPS** (self-signed, `@vitejs/plugin-basic-ssl`) on
  :5173 / :4173 so the browser talks HTTP/2 like production. `DEV_HTTP=1` serves plain HTTP (for MCP
  clients, a linked local chase); the e2e suite follows it.
- **Coverage feeds fallow's CRAP scores**: both coverage commands end in `scripts/mergeCoverage.ts`
  → `coverage/coverage-final.json`, which the fallow scripts, hooks and CI pass to fallow. e2e
  records the browser via the `page` fixture in `e2e/support/test.ts` (specs import `test` from
  there, not `@playwright/test`) and the server via `NODE_V8_COVERAGE` mapped by
  `scripts/serverCoverage.ts` (Vite's module runner keeps no source maps for c8). Generated code is
  excluded by `scripts/coverageScope.ts`. CI scores unit coverage only.
- **If `bun run check` eats all memory** (TS7 grows without bound), a type a changed file exports
  cannot be named in a declaration: incremental TS7 emits `.d.ts` signatures for changed files and
  inlines unnamed types. The generated rumble client did this until rumble 0.33.3 exported its
  `make…` return types. Exported values with huge inferred types need an annotation
  or an exported type. A run is ~4 GB / ~10 s.

## Directory Structure

- `src/routes/` — SvelteKit routes
  - `(authenticated)/` — protected routes
    - `dashboard/` — pages about no one conference: conference list, system administration
      (`create/`, `chase-link/`, `slack-workspaces/`, via the account menu)
    - `dashboard/[conferenceId]/` — a conference's overview and everything around it, inside
      `ConferenceShell.svelte` (`+layout@(authenticated).svelte`)
      - `team/` — **every team-facing page**, one guard, one navigation (see "Team area"). No page at
        `team/` itself; the overview (`stages/TeamMember/TeamMemberDashboard.svelte`) is home:
        waiting tiles, then widgets per conference stage (`teamWidgets.ts`, CLAUDE-UI.md).
      - `paperhub/` — outside `team/`, participants and supervisors use it too
    - `registration/` — registration flows
  - `api/graphql/` — GraphQL endpoint; `api/health/` — liveness for the image's `HEALTHCHECK`
    (rolling updates wait for it; checks nothing behind the server); `auth/` — OIDC callbacks; `seats/`, `vc/`,
    `validateCertificate/` — public; `id/` — target of signed-code links; `api/csp-report/` —
    receives CSP violation reports (logged as `warn`)
- `src/api/` — backend
  - `handlers/<entity>/` — one directory per entity, three files (after avv): `<entity>.ts` GraphQL
    layer, `<entity>Permissions.ts` **all** authorization (`register<Entity>Abilities()` + every
    `assertCan…`/`can…`), `<entity>Service.ts` business logic (no schema, no abilities, **never
    checks permissions**). `register.ts` imports them all — the one place a new handler is listed.
  - `rumble.ts` — the rumble instance `r` and the app's `queryField`, `mutationField`,
    `liveQueryField`, `implementObject`, … around it
  - `context.ts` — request context (OIDC data, `mustBeLoggedIn`, `hasRole`)
  - `db/` — `schema/` (one file per app part, `index.ts` exports all, `columns.ts` shared helpers),
    `relations.ts`, `db.ts`, `reset.ts`, `seedDev.ts` (+ `seed-dev/`), faker factories in `seed-data/`
  - `graphql.remote.ts` — remote functions executing the schema in-process (SSR)
  - `services/` — logic shared by several handlers/routes (index: `services/README.md`), and
    `authHelper/`, the authorization building blocks. Never check permissions either.
- `src/lib/` — code shared by several frontend parts or by frontend and API. Backend-only code
  lives in `src/api/`, single-page-area code beside its route. Split partially shared modules
  (`#lib/assignment/weights` vs `#api/handlers/assignment/autoAssign`).
  - `api/client.ts` urql client; `api/rumbleClient/` **generated, never edit**; `components/`;
    `services/`; `schemata/` (zod); `dataGrid/` (table model); `paraglide/` (generated)
- `src/env.ts` — every environment variable, declared and validated by SvelteKit 3's explicit env.
  Import by name from `$app/env/private` (server) or `$app/env/public`. `$env/*` is off. Missing or
  malformed values stop start-up with one report. Vars needed at runtime but not during `vite build`
  use `requiredAtRuntime`. Tests mock the module (`vi.mock('$app/env/private', …)`).
- `src/jobs/` — one-shot jobs of the `delegator-jobs` CLI, own image (see
  `docs/architecture/jobs.md`). Validates its own env in `config.ts`; app code it calls reads
  `$app/env/*`, answered from `process.env` (`appEnv.ts`).
- `drizzle/` — generated migration history, never edited by hand.

## Architecture docs (`docs/architecture/`)

| File                     | Covers                                                                                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assignment.md`          | Roles, draft/apply/release, board, required applications, release masking                                                                                |
| `schools.md`             | Schools, school choice, visibility, school rules (groups, foreign schools)                                                                               |
| `emails.md`              | Automatic emails: `dueEmails`, snapshot paging, sweep, log, texts, footers, pacing                                                                       |
| `messages.md`            | Chats, inboxes, trusted persons, committee/role groups, reports, hiding messages, write rules, messaging terms                                           |
| `announcements.md`       | Announcement states, audiences, feed, reads, mails                                                                                                       |
| `team-notifications.md`  | Per-topic/channel team notifications, delay and pause, the summary, team mails on Slack, the kickoff, Slack workspaces, followed agenda items, webhooks  |
| `data-tables.md`         | DataGrid model, table engine sources, saved views, presets                                                                                               |
| `chase-link.md`          | Link to MUNify CHASE, link worker, sync, NSA cards (plan: `docs/plans/chase-link.md`)                                                                    |
| `mcp-server.md`          | `/mcp` for AI assistants: auth, confinement, classification/redaction, tools                                                                             |
| `possible-duplicates.md` | Duplicate account matching, decisions, transitive links, seed scenarios                                                                                  |
| `conference-features.md` | Calendar tracks, survey-limited entries, scanner sessions, entrance check, age limits, waiting list, withdrawal, document layouts, certificates          |
| `postal-scans.md`        | Reading scanned paper, taking in scans (browser and server), agreement details, scanners delivering by WebDAV/folder                                     |
| `pdf-templates.md`       | Typst PDFs in the DMUN corporate design: shared template, brands, fonts, papers and committee texts                                                      |
| `bank-payments.md`       | Bank payment sync from BuchhaltungsButler: matching references, `NEEDS_HUMAN_REVIEW`, `bank_transfer`                                                    |
| `files.md`               | S3 bucket, `stored_file`, upload/download flow, cleanup, adding a file field                                                                             |
| `security.md`            | Signed codes (CWT/COSE, scanners, `/id`), code-guess rate limiting                                                                                       |
| `invitation-letters.md`  | Letters for participants (visa invitation, registration confirmation, exemption request): kinds, templates, Typst letter, signed QR code and its check   |
| `user-manual.md`         | `/docs` manual, help links, tours, generated screenshots                                                                                                 |
| `jobs.md`                | Job CLI, schedule and required variables per job                                                                                                         |
| `country-information.md` | Country info for delegates/supervisors: globe, world-countries facts, World Bank figures cached by the server (plan: `docs/plans/country-comparison.md`) |
| `data-export.md`         | GDPR Art. 15 exports: export registry (every table/column decided), pseudonyms, Logto data, report, expiry                                               |
| `seo.md`                 | Search engines: indexable pages, `noindex` header, robots.txt, sitemap, `Seo` head, titles, JSON-LD                                                      |
| `review-feedback.md`     | Anonymous helpfulness ratings of reviews: hidden reviewer link, receipts, thresholds, spread between reviewers (ICC), statistics                         |
| `dependencies.md`        | **Read before upgrading anything**: pinned/patched packages and why; what stays in `dependencies`                                                        |

## GraphQL API (rumble)

- **Code-first, three files per entity.** The permissions file declares abilities and checks; the
  handler calls `register<Entity>Abilities()` first, then declares object ref, queries and
  mutations; each resolver runs its permission checks, then calls the service.

  ```ts
  // committeePermissions.ts
  export function registerCommitteeAbilities() {
  	abilities.committee.allow('read');
  	abilities.committee.allow(['update', 'delete']).when(systemAdmin);
  }
  export function assertCanCreateCommittee({
  	ctx,
  	conferenceId
  }: {
  	ctx: ApiContext;
  	conferenceId: string;
  }) {
  	return assertTeamPermission({ ctx, conferenceId, permission: 'planSeats' });
  }
  // committee.ts
  registerCommitteeAbilities();
  export const CommitteeRef = implementObject({ table: 'committee' });
  implementQuery({ table: 'committee' }); // committee(id), committees(where, limit, …)
  ```

- **Services never check permissions** (handler services and `src/api/services/` alike): no
  `ctx.guarded`, no `assertTeamPermission`, no role/ownership comparison. They take the caller's
  id or already-authorized rows/ids as plain arguments. Checks about _what_ (stage, size limit,
  uniqueness) stay in the service; checks about _who_ go in `<entity>Permissions.ts`. Applying the
  `read` ability to shape a query's result stays in the GraphQL layer; every other `ctx.guarded`
  use is a permission check. Permission functions take `ApiContext` (`#api/rumble`).
- **`authHelper/`** holds only cross-entity building blocks:
  - `callerFacts.ts` — loads the caller's facts (team roles, own registrations, people around them)
    once per root field; `liveRule` / `liveWhere` turn rules built from them into `.when()` rules.
  - `rules.ts` — who may do what: `systemAdmin`, team/participant filters, `teamConference`,
    `assertTeamPermission`, `hasPartIn`, release masks, `participantIdsOf`.
  - **Who the caller is** (`utils.ts`), picked by what the id is for (ESLint forbids
    `mustBeLoggedIn().sub` and `ctx.oidc.user.sub` in `*Permissions.ts` and `rules.ts`):
    - `actingUserId(ctx)` — who did it, for `createdById`/`uploaderId`/`recordedById` columns (an
      AI assistant acts in its user's name);
    - `callerUserId(ctx)` — the person compared with an owner (`subject !== callerUserId(ctx)`);
      undefined under MCP, so an assistant owns nothing by accident;
    - `callerAsParticipant(ctx)` — what only the person does themselves (register, chat as
      themselves, pay, answer surveys); FORBIDDEN under MCP (`onlyInPersonNotAssistant`);
    - `callerAsThemselves` — the caller outside any impersonation; `actingUserIdIfAny` in rules.
  - `utils.ts` — `grantWhere`, `callerUserId`, and row helpers that go through the caller's ability
    and answer NOT_FOUND when it doesn't reach: `assertAllowed`, `updateIfAllowed`,
    `deleteIfAllowed`. `allowed({ ctx, table, action, where })` is the ability as a `where` for
    `db.query`; it limits rows and knows no column masks, so answer with ids or refs, not its rows.
    A field of a table's type answers with the row or its id; rumble reads it through the caller's
    `read` ability (FORBIDDEN when it does not reach the row).
  - `linkTables.ts` — rumble shows a row related `through` a table only to whoever may read the
    linking row; the tables that only link are readable by all there. The participant row is no such
    table: relations lead through `participantLink` (a view of its ids, `src/api/db/participantLink.ts`)
    instead. **A new `through` needs one of the two, or the relation comes back empty.**
  - A check used once stays private in its permissions file; a check about one entity others need
    (`calendarConference`, `assertCanManageCalendarDay`, `assertCanGrantTeamRole`) is exported from
    that entity's permissions file.
- **Arguments are validated by zod schemas**, never by hand: the resolver starts with
  `validated({ args, each: { name: schema }, whole: schema })` (`#api/services/argSchemas`), `each` for
  single arguments, `whole` for all of them (with a `transform` if need be; use `z.looseObject`, a
  strict one strips unnamed args). `Date`/`DateTime` arguments arrive as text (`toDate`, `dateArg`).
  Word issues with lazy messages (`{ error: () => m.x() }`) → `INVALID_INPUT`. Whole-document JSON
  args go through `jsonDocument` (`#api/services/argSchemas`). Keep schemas in the service (or
  `#lib/schemata/` when a form shares it) so they are unit tested. Only DB-dependent checks stay in
  code.
- **Every write publishes, from the service that writes, after commit.** Pubsubs live in
  `src/api/pubsub.ts` (one per table; from the jobs, which run no rumble, the app passes the change on); never create
  one in a handler or publish from a resolver.
  After `await db.transaction(...)`, publish (`committeePubsub.updated(id)` / `created()` /
  `removed()`); if what to announce is only known inside, return it from the transaction. A helper
  given a `tx` publishes right after its write. Publish for **every** table a write touches
  (deleting a delegation announces its members). Announce by id (`updated(ids)` for bulk via
  `.returning({ id })`): rumble then reads only the live queries again that the rows concern, after
  a bare `updated()` all that read the table. Only writes a resolver makes itself (`updateIfAllowed`/`deleteIfAllowed`)
  publish in the resolver.
- **Updates are granular, never set-replacements.** `update…` takes every field but the key as
  optional and writes only given ones; `null` clears a nullable column and keeps a non-null one
  (`args.x ?? undefined`). Upserts created on first change put only given fields + `updatedAt` in
  the conflict `set`. Cross-field rules are checked on the written row inside the transaction.
  Values meaningful only whole (address, document layout) stay one argument. Clients send only
  what changed; an `undefined` argument is left out (rumble ≥ 0.34), clearing takes `null`.
- **Authorization = ability filters** (drizzle filters that compose into queries):
  `ctx.guarded.committee` reads and writes through them, `allowed`/`updateIfAllowed` wrap them. Enforced
  by `e2e/authorization/`; `service-paths.spec.ts` checks the paths that build their answer in a
  service (announcement feed, guide reader, chat contacts, statistics) against the abilities'
  answer for the same personas:
  - Rules compose from helpers (`isTeamMemberOfConference({ ...args, roles })`, `isOwnUser`,
    `isParticipantOfConference`, `isCaredForUser`, …) wrapped in `liveWhere` (`liveRule` with
    `columns`). A helper returns `undefined` for "grants nothing" (decided by context alone, never
    the facts) and never throws. Every table also gets `.allow([...]).when(systemAdmin)` (no global
    wildcard).
  - **Rules filter on the table's own columns** with ids from the caller's facts
    (`{ conferenceId: { in: ids } }`), never relation chains: rumble evaluates all relational rules
    of a table as nested `exists` in one statement, and the user table's 101 killed Postgres. One
    hop via `hop(filter, (participant) => ({ participant }))` (`NOTHING` for an empty list). An
    empty id list matches nothing (`1 = 0`). `relationalRules.test.ts` guards user/delegation.
  - Updates/deletes go through the row's own ability; load the row through it first when needed.
  - **Team checks are team permissions** (`TEAM_PERMISSIONS` in `#lib/helpers/teamRoles.ts`:
    `manageParticipants`, `planSeats`, `reviewPapers`, …, granted per `rolesWithTeamPermission`).
    Put `teamConference({ ctx, permission })` into the query that loads the row
    (`{ id, conference: await teamConference(...) }`); creates without a row use
    `assertTeamPermission({ ctx, conferenceId, permission })` (`hasTeamPermission` non-throwing).
    System admins always pass. Never compare roles by hand — add a team permission.
  - **Every id an argument names must belong where the row goes.** Anchor the row in the conference
    the resolver authorized; that other ids are of the same conference and roles of the right kind
    is the database's job (triggers, see Database) — don't look them up first. A `userId` is still
    resolved to the person's row in the authorized conference (`participantIdsOf`).
  - **A rule's `columns` mask the rows that rule matched** (rumble ≥ 0.25), so per-reader visibility
    is just rules (user table: reviewers names only, co-delegates names+email, care team care notes,
    …; conference payment/postal details; `entryCode`, `connectionCode`, invitation `token`).
    **A masked non-null column cannot be selected** — the query errors for a masked reader; only
    select it where the reader may see it. A column condition matches only rows exposing the
    column, so user searches selecting `email` filter with `EMAIL_READABLE` (`#lib/api/readableEmail`).
- **Costly fields of an `objectType` answer with a function**: rumble (≥ 1.1) calls it only when the
  field is asked for; plain values are worked out either way (`statisticsBlocks.ts`).
- Endpoint `src/routes/api/graphql/+server.ts` (`r.handle`), SSR and MCP call `r.execute`.
  `register.ts` loads every handler and builds the schema. New fields need a **dev server restart** (schema built at module init; the client is
  regenerated on start).
- **Subscriptions are server-sent events** on `/api/graphql` (urql `fetchSubscriptions`), fanned out via
  Redis; one streaming response each. HTTP/1.1 allows 6 per host, so production must stay HTTP/2
  (dev/e2e get it from HTTPS; mind the six under `DEV_HTTP=1`). A dropped stream is resubscribed
  (`rumbleExchange`, see "Frontend Data Fetching").
- `/api/graphql` sends no CORS headers (rumble default `cors: false`): same-origin only.

## Frontend Data Fetching

- **Everything goes through the generated client** with selection objects:

  ```ts
  import { client } from '#lib/api/rumbleClient/client';
  const delegations = $derived(
  	await client.subscribe.delegations({
  		__args: { where: { conferenceId: { eq: conferenceId } } },
  		school: true
  	})
  );
  await client.mutate.updateCommittee({ __args: { id, name }, name: true });
  ```

  Scalar-returning mutations for `toast.promise`: `Promise.resolve(client.mutate.deleteX({ __args: { id } }))`.

- **Fetch in the component**, top of `<script>`, not in a `load`. Use `$derived(await …)` whenever
  the query depends on a param or reactive value; a bare top-level `await` runs **once**
  (svelte-check's `state_referenced_locally` there is a real bug). Plain `await` only for one-time
  seeds (initial form values).
- **`client.subscribe` wherever a result is displayed** (it reads the cache, asks and stays current);
  `query` for one-shot reads in handlers, and for counts and own fields, which are live only when
  declared with `liveQueryField([tables])`.
  A live object that may be null is awaited as `{ current }` (it can come and go): keep that in its own
  `$derived` and read `.current` in a second one (`GuideReader.svelte`).
  After a mutation you normally do nothing — the write publishes and live queries refresh.
  `invalidateAll()` is only for load data (almost none exists). Non-live components re-call their
  fetch; children notify parents via callbacks (`onUpdate`, `onSaved`).
- **A list query answers at most `defaultLimit` rows (1000, `src/api/rumble.ts`) and says nothing
  about the rest**, nested lists per parent and `ctx.guarded.….findMany` included. A list that
  grows with a conference's people never relies on it:
  - shown: a `DataGrid` with `createServerSource`, or `PagedList` (`#lib/components/table/`) for a
    plain table or list; both page and count on the server;
  - needed whole: `fetchAllRows` (once, an export) or `fetchAllLive` (live, to group or sort in the
    browser), `#lib/api/allRows`, ordered by columns that end in a unique one;
  - in a resolver working over all rows itself: `db.query` with `where: await allowed({ … })`, which
    has no limit.
- **Totals come from the API's count queries** (`implementCount({ table })` from `#api/rumble` in the
  handler → `client.subscribe.<plural>Count`, whose live half is the app's own), never from a loaded
  list's `length`. Wrap a live one in `liveCount` (`#lib/api/liveCount`) and read `current` in a
  derived of its own: awaited bare it is a plain number that never updates. Unread and reported chats:
  `fetchChatCounts`. A count hears only rows created and removed, so a write moving a row into or out
  of what is counted (a status, `hidden`) also publishes `created()` / `removed()`.
- **Live queries survive a dropped stream** (server restart, rolling update): rumble's
  `rumbleExchange` (before `fetchExchange`) subscribes again. Nothing to do in components.
- **Each component fetches what it renders, nothing more.** Pages fetch only what decides which
  sections show (often ids) and pass ids down; sections query their own fields. Never prop-drill a
  big tree. Model: `fetchMyParticipation`. Small overlapping queries share normalized cache records.
  - **Never select `id`**: the client adds it (`autoIncludeIdField`); graphcache needs it to
    normalize. Types keyed otherwise (nation by `alpha3Code`) go in `customKeyFields`
    (`#lib/api/cacheKeys.ts`) and that field must be selected.
  - **Key queries by primitives**: pull ids out first
    (`const delegationId = $derived(member.delegation.id)`); never read a live result inside the
    `$derived` that issues a query, and read fields of a fresh result in a second `$derived`.
  - **Every property read of a live result is a subscription** (one render effect per read).
    Pages computing over many live rows copy each result once (`#lib/api/liveSnapshot`) in its own
    `$derived` and compute over copies; `memoizeLast` skips repeated work. Don't read live results
    in an `$effect` there (trips Svelte's "Batch has scheduled effects").
  - **Never read an awaited `$derived` inside a library's snippet that renders later** (map
    children after the map exists): Svelte compiles the read into an async block that never renders
    there. Pass the value to a child component as a plain prop (`stats/widgets/AreaMap.svelte`).
  - Several queries in one component: `Promise.all` in one `$derived(await …)`. A shared fetch
    function + result type module is fine when several components share a shape.
- **A layout shows the next page's skeleton while its first data loads.** Page-rendering layouts
  wrap pages in `PageBoundary` (`#lib/components/navigation/`), keyed by pathname, `pending` only in
  the browser. Fetch failures show `LoadError` (retry) inside the boundary — errors must not escape
  it (Svelte runs the template against unassigned variables). Sections with a persistent frame stop
  the outer key via `boundaryKey`. Team route skeletons: `#lib/data/teamSkeletons`. Details:
  "Navigation" in CLAUDE-UI.md.
- **`load` is only for** redirect/403 guards, page options (`ssr = false`), and pre-render cookie
  work (`auth/accept-invitation`; also the manual's markdown loads). No form-action loads. Guards
  return nothing. Never return generated-client results from `load` (unserializable proxies).
- **Route params come from the `params` prop**, never `page.params` (`page` is written in a batch
  that stays pending during first async work; a live update in that window makes derived re-runs
  see `params = {}`). Read through a primitive `$derived` (`const conferenceId = $derived(params.conferenceId)`)
  before awaited deriveds use it, layouts too. A query reading `params.x` itself is
  created anew by every navigation (`?view=` too) and can loop Svelte until the tab freezes
  (sveltejs/svelte#19265). Name it `routeParams` where `params` is taken by
  `sveltekit-search-params`. Pages under a pathname-keyed `PageBoundary` (team pages, the
  conference overview) read once: `untrack(() => params.conferenceId)` (`pageParams.test.ts`).
- **Global state in `#lib/state/*.svelte.ts`** (`getCurrentUser()`, `fetchMyParticipation(conferenceId)`).
  Cache singletons **only in the browser** — server module state is shared across requests. For the
  same reason every SSR request has a urql client of its own (`ResettableClient`, `src/lib/api/client.ts`).
- **SSR** goes through `src/api/graphql.remote.ts` (schema executed in-process; `ssrExchange` routes
  there when `!browser`). Must stay a remote function (stubbed in the browser; needs
  `experimental.remoteFunctions`). It refuses HTTP calls (`event.isRemoteRequest`), since remote
  `query`s are GET endpoints that would bypass the endpoint's checks.

## Forms

- **Every form is a superforms SPA form submitting through a mutation** — no form actions, no
  server `superValidate`:

  ```ts
  const form = superForm(defaults(initialValues, zod4Client(schema)), {
  	SPA: true,
  	resetForm: false,
  	validationMethod: 'oninput',
  	validators: zod4Client(schema),
  	onError: (e) => toast.error(errorToastMessage(e.result.error)),
  	async onUpdate({ form: validated }) {
  		if (!validated.valid) return;
  		const promise = client.mutate.updateX({ __args: { ...validated.data, id } });
  		toast.promise(promise, genericPromiseToastMessages);
  		await promise;
  	}
  });
  ```

  Mutate in `onUpdate` (runs after validation). Seed `initialValues` from a **plain `await`**
  (re-reading while typing discards edits) and build it field by field (spreading a result drags
  `subscribe` along and widens types); shared massaging goes in a helper (`#lib/api/userFormValues.ts`).

- **Fields are Formsnap underneath**: `Form*` wrappers in `#lib/components/form/` own styling and
  ids/aria wiring. Spread the `Control` snippet's `props` onto the input; never set `id`/`name`.
  Field components are generic over `N extends FormPath<A> & keyof A`; typed `bind:` (boolean,
  `Date`) via `formFieldProxy`.
- **Uploads**: `fileProxy` → `uploadFile` (`#lib/api/uploadFile`) → file id for the mutation. An
  untouched field yields `undefined` (keeps the file), `null` removes it. See `docs/architecture/files.md`.
- **Personal data uses rumble's scalars**: `PersonName`, `EmailAddress`, `PhoneNumber` (E.164),
  `Date` (calendar day, UTC midnight on the wire — convert pickers with `#lib/helpers/calendarDay`),
  `AddressInput` (libaddressinput, alpha-2; the user table keeps alpha-3, convert with
  `#lib/helpers/countryCodes`). Other sources (OIDC claims) use `normalizePersonName` /
  `normalizeEmailAddress` / `parsePhoneNumber`. Forms pre-check with `isPersonName`,
  `addressRules`/`addressIssues`, `AddressRegionField`.

## Authentication & Authorization

- **OIDC** via `@m1212e/sveltekit-oidc` (as chase). `src/api/services/oidc/OIDC.ts` builds it; its
  `handle` (in `hooks.server.ts`) protects `AUTHENTICATED_ROUTES`, serves `/auth/login-callback` and
  `/auth/logout-callback` (no `+page` files), refreshes tokens, sets `event.locals.oidc`. A
  callback it cannot redeem (stale, reloaded, provider error) goes to `/login` or `/auth/error`
  instead of its bare 400 (`loginCallback.ts`; restarts only without `state`, so no loop). No auth
  code in loads. Path guards use `routePath(event.url)` (Paraglide's `/en/` prefix). Redirect
  targets from requests go through `sameSitePath` (`startsWith('/')` lets `/\evil.example` through).
- **Locally the provider is oidc-mock**, started by the `oidcMock()` Vite plugin (no container);
  users in `oidc-mock.yaml`, login page under `/oidc`. The e2e suite signs in via its custom-claims
  form.
- **Seed small: `bun run db:seed:dev:small`** for testing, verifying and anything automated
  (scripts, CI). It has every persona, conference and scenario; only the ~490k anonymous bulk
  users (`seed-dev/bulk.ts`) are missing. Use the full `db:seed:dev` only when the volume matters
  (performance work on tables, statistics, assignment or queries).
- **Dev accounts and dev seed belong together.** `seed-data/devAccounts.ts` lists every account;
  `bun run dev:accounts` writes `oidc-mock.yaml` (never edit its users; `devAccounts.test.ts` fails
  on drift); `db:seed:dev` gives each a user row (id = `sub`) and a part. Ten conferences cover the
  stages (`seed-dev/plans.ts`). Team personas hold one team role everywhere; `[Registration]`
  personas cover application steps; `[Participant]` personas keep one role across preparation,
  active and post. **A new state the UI branches on gets a persona or conference flag in the seed.**
- **Login upsert** `src/api/services/account/upsertSelf.ts` (`userLoggedInSuccessfully`): creates/
  refreshes the row, redeems a pending team invitation (`claimPendingInvitation`, once, only for the
  invited address), redirects to `/auth/email-conflict`, `/my-account` or
  `/auth/error?type=invitation_other_email`.
- **Impersonation** is a delegated session (`OIDC.startImpersonation`): a subject token from Logto's
  Management API (`OIDC_M2M_*`; oidc-mock serves it locally) exchanged (RFC 8693) with the caller as
  actor (`#api/handlers/user/impersonation.ts`). Logto wants an opaque `openid` actor token, so
  `actorAccessTokenOf` (`#api/services/oidc/actorToken.ts`) trades the refresh token for one without
  resource (the refresh token exists only because sign-in sends `prompt: 'consent'`). Who may:
  `impersonatableBy` (`userPermissions.ts`) — admins anyone but themselves, participant care and
  project management their conferences' participants, never team members, never anybody holding a
  system role (`user.systemRoles`, stored from the role claim at each sign-in); re-checked per request by
  `impersonationHandle`. While impersonating `ctx.oidc.user` is the target, `ctx.oidc.impersonator`
  the caller, system roles only those both hold. Starting sends the page it starts from
  (`returnTo`), kept in the httpOnly `impersonation_return` cookie tied to actor and target
  (`impersonationReturn.ts`, checked with `sameSitePath`, dropped by `impersonationHandle` whenever
  no impersonation runs); `stopImpersonation` answers it, and the client loads it as a new page
  (`#lib/api/impersonation`). `startImpersonation` answers the conference of `returnTo` when the
  target takes part in it (its overview opens), else null (their dashboard).
  `e2e/authorization/impersonation.spec.ts`.
- **Managing logins** (`#api/handlers/accountManagement/`, user card tab **Login**): participant care
  (`manageAccounts`) resets passwords to a temporary one that Logto expires (needs Logto's password
  expiration policy; otherwise it mails a link to `/auth/reset-password`, which starts sign-in on
  Logto's `first_screen=reset_password` with `login_hint`, `redirectToPasswordReset`), removes second factors, unlinks social
  logins, suspends (and signs out) and signs out everywhere, for the people `lookedAfterBy` lets them
  impersonate, and only once the provider confirms the account holds no system role now
  (`providerSystemRoles`; CONFLICT when it cannot tell; oidc-mock serves no roles, so there the
  stored ones decide): taking over an admin's login would hand over the admin role; Logto calls in `#api/services/oidc/providerAccount.ts`. Each change takes a reason, is
  logged (`account_action`, history tab) and mailed (`ACCOUNT_CHANGED`, always sent, holds the
  temporary password). Refused over MCP and while impersonating. oidc-mock ≥ 0.3 serves the Management
  API endpoints. `e2e/authorization/account-management.spec.ts`.
- Context: `src/api/context.ts` reads `event.locals.oidc`. Ability actions: `read`, `update`,
  `delete` (`src/api/rumble.ts`).
- **Team roles** (`Admin`, `PROJECT_MANAGEMENT`, `PARTICIPANT_CARE`, `CONTENT_LEAD`, …) live in
  `#lib/helpers/teamRoles.ts` (re-exported by `authHelper/rules.ts`). A team keeps at least one
  `PROJECT_MANAGEMENT` member: removing/demoting the last answers `CONFLICT` (under a conference
  lock) unless a system admin does it. `CONTENT_LEAD` reaches seat planning, committees (own page
  `team/committees`: creates and edits them, only project management deletes), conference content,
  scanner and settings.
- **Team area**: everything under `dashboard/[conferenceId]/team/`, one guard (`team/+layout.ts`) and
  one registry (`#lib/data/teamRoutes.ts`: path, title, icon, section, palette keywords, roles). Side
  nav (`ConferenceShell.svelte`, `ConferenceNavMenu.svelte`), command palette and guard are generated
  from it. The menu frames every conference page for team members only (`BackToDashboard` steps aside
  by CSS, `data-conference-menu`). The overview lists what waits (`#lib/data/teamWaiting.ts`, also `team_todo` over MCP) for
  pages the caller may open. Team pages that edit what participants see link their view
  (`team/ParticipantViewLink.svelte`, `participantViewOf`). Access comes from `TeamAccess`
  (`#lib/helpers/teamAccess.ts`, `fetchTeamAccess`); page predicates (`canEditConference`, …) mirror
  the API. No redirect stubs: non-pages 404, forbidden pages 403. Folder names are kebab-case.

## Internationalization

- Paraglide-JS (`url` + `baseLocale` strategy), sources in `messages/`, used as `m.…()` from
  `#lib/paraglide/messages`; translate via Inlang CLI / `bun run i18n:translate`.
- **Inlang plugins load from `node_modules`, never a CDN**: `project.inlang/settings.json` names
  `./node_modules/@inlang/plugin-…/dist/index.js` (devDependencies, paths relative to the repo
  root). With a CDN URL and no cached copy, an unreachable CDN made Paraglide report success
  while compiling no messages.
- **The API speaks the caller's locale**: the browser sends `x-locale` (`#lib/api/localeHeader.ts`),
  `hooks.server.ts` runs the request in it (`#api/services/requestLocale.ts`). Every user-facing
  resolver message is `m.…()`, never a literal. Mails use the recipient's `user.locale`
  (`localeOfUser`, `runWithLocale`); pass enums, not translated labels. Format dates/numbers with
  `getLocale()`.
- **Errors the client recognises carry a code**: `apiError({ code, message: m.…() })`
  (`#api/services/errors.ts`), read with `hasErrorCode` / `errorCodeOf` (`$lib/api/errorCodes.ts`,
  closed `ERROR_CODES`). Never branch on message text; `isNetworkError` checks urql's
  `networkError`. **Toasts show coded errors' messages**: `errorToastMessage` (`#lib/utils/toast`,
  also `genericPromiseToastMessages.error`) shows the translated message of a coded error
  (`apiErrorMessageOf`) and the generic one otherwise; never toast `error.message` (a failed
  operation's reads "[GraphQL] …"). A handler awaiting a toasted promise catches its rejection. `UNAUTHENTICATED` is handled globally by `loginRedirectExchange`; resolvers just
  call `mustBeLoggedIn()`.
- **German is informal**: "du"/"dein" (lowercase mid-sentence), plural "ihr"/"euch" for groups,
  du-imperatives. **Gender-inclusive**: neutral forms ("Teilnehmende"), otherwise gender asterisk
  ("Delegationsleiter\*in").

## Database

- Drizzle relational API (`db.query.x.findMany({ where, with })`), `defineRelations` in
  `src/api/db/relations.ts`; camelCase in TS, snake_case in SQL (`snakeCase.table`). Row/insert
  types from Drizzle (`typeof schema.conference.$inferSelect` / `$inferInsert`, with
  `import type * as schema from '#api/db/schema/index'`).
- **A person's part in a conference is one `conferenceParticipant` row** (per user and conference,
  `ensureConferenceParticipant` on first registration). It holds payment, postal documents,
  attendance, access card, school; `delegationMember`, `singleParticipant`, `conferenceSupervisor`
  point at it (`conferenceParticipantId`). **Supervision links people** (`supervision`: supervisor →
  participant row), surviving registration changes; supervisor rules go through these relations,
  never through `user` (which matches other conferences).
- **No row says which conference it is in twice.** Rows about a person point at their participant
  row (members, single participants, supervisors, `paper.authorParticipantId`,
  `paymentTransaction.payerParticipantId`, covered people, survey answers) and have no own
  `conferenceId`/`userId`; their `user`/`conference` relations run through it. Filter with
  `conference: { id: { eq } }` / `user: { id: { eq } }` in the client, `participant: { conferenceId, userId }`
  on the server. Team-side actors (reviewer, scanner, inviter) stay plain `user` refs. Team and
  waiting list have no participant row. Participant rows survive while papers/payments name them.
- **The database keeps rows inside one conference** (not drizzle-managed; `db:push` creates none):
  - deferred `assert_same_conference` triggers (18 tables, `conference_anchor` migration) check that
    every parent path reaches the same conference at commit;
  - `conference_id_is_immutable`; `reached_conference_is_immutable` (`conference_reach_unchanged`)
    lets a link change only within the conference;
  - role kinds (`conference_role_kind`): delegations/role applications/assignment units name
    nations or NSAs, single participants and their wishes custom roles, committees seat nations;
  - **a new table with two conference-reaching parents, or such a new link, gets its trigger in its
    migration.** Triggers raise `check_violation` with a constraint name; `databaseRuleError`
    (`#api/services/errors.ts`, applied by `rumble.ts`) maps known names (`…_same_conference`,
    `…_immutable`, `…_role_kind`, `calendar_entry_track_runs_on_day`, `one_part_per_conference`) to
    a code + `m.…()` message — name new triggers to match. `e2e/authorization/same-conference.spec.ts`.
- **One part per person and conference** (delegation member, single participant, supervisor or
  team): flows refuse a second part up front (`fetchParticipationsAndTeamMembership`,
  `#api/services/registration/participation.ts`), deferred `assert_one_part` triggers at commit
  under an advisory lock. Swapping parts happens in one transaction. `e2e/authorization/one-part.spec.ts`.
- Conference states: `PRE` → `PARTICIPANT_REGISTRATION` → `PREPARATION` → `ACTIVE` → `POST`.
  Supervisor connection codes are unique across conferences. Payments: `PaymentTransaction`; the daily `bank-payment-sync` job settles them from
  BuchhaltungsButler and flags what it cannot as `NEEDS_HUMAN_REVIEW`; a transfer without a known
  reference is not flagged and still needs matching by hand (`docs/architecture/bank-payments.md`).
  Papers are versioned with reviews. **What is on its way** is the payer's and sender's word:
  `transferReportedAt` and `postalSentAt` (`reportPostalSent`, supervisors for their students);
  `postalArrivedAt` is set by the first scan or postal status, never by them; shown live in the
  statistics (`postalShipments`, `paymentTransfers`), see "In the post" in `postal-scans.md`.
- **Review drafts** (`#api/handlers/paperReviewDraft/`, `paper_review_draft`): an AI assistant
  prepares a review over MCP (`upsertPaperReviewDraft`, Markdown → TipTap in `reviewMarkdown.ts`,
  unmatched quotes from `quoteCheck.ts`), the reviewer sends it in the app. One draft per paper and
  reviewer, read only by that reviewer (not project management, not a system admin); it reaches
  no author, sends no mail, changes no status. Once edited in the app (`lastEditedVia = UI`) MCP
  writes answer CONFLICT unless `overwriteAppEdits`. `PaperReviewSection.svelte` saves edits as the
  draft (`createDraftSaver`; each save names the paper version its text was written for and the
  `updatedAt` it last saw, `expectedUpdatedAt`, and
  is refused with CONFLICT when the draft changed elsewhere, `changedSinceSeen`, until the reviewer
  loads the stored one or keeps theirs) and takes over the old browser-only `reviewDraft_<paperId>` entry;
  `createPaperReview` deletes the draft. No MCP tool sends a review or sets a status; keep it so.
  **Reviews in progress**: every `reviewPapers` holder sees the other reviewers' drafts of a paper's
  current version (`reviewDraftsInProgress`, `reviewDraftsInProgress.ts`): name, `startedAt` (kept
  by every later write, unlike `createdAt`) and last change, both cut to the hour. Never the text,
  verdict or origin: nobody may tell an assistant's draft from a human's; it does not hear draft
  updates, so it leaks no save rhythm either. Shown in the paper tables, on the paper (the editor
  asks first, the send confirmation names them, a review sent since one's own draft began is
  noted) and in `paper_queue` (`othersWorkingOnIt`, names redacted); `upsertPaperReviewDraft`
  refuses a first draft there without `alongsideOtherDrafts`.
  `e2e/papers/reviews-in-progress.spec.ts`.
  `e2e/authorization/review-drafts.spec.ts`, `e2e/papers/review-draft.spec.ts`.
- **Earlier reviews over MCP**: `paper_reviews` (a paper's versions with their reviews) and
  `PaperReview.maskedComments` give assistants review texts with the reviewer's own names masked
  (`reviewNameMask.ts`: profile name and `anonymousName`, fuzzy, initials, unknown middle names);
  fails closed: `maskedComments` reads `[redacted]` whole, `paper_reviews` answers `text: null`,
  `textWithheld: true`. Masks link targets and other attributes too. `comments`/`anonymousName`
  stay redacted. `agenda_item_papers` lists an agenda item's papers delegates can read, placed by
  region (texts on request), for pointing authors at comparable positions. `docs/mcp.md`.
- **Review snippets for assistants** (`#api/handlers/reviewerSnippet/`, `docs/mcp.md`): a
  reviewer switches `aiReadable` on per snippet in the app (off by default); their assistant then
  reads it (`review_snippets`, Markdown with placeholders) and may create or update readable ones
  over MCP, never delete one or set `aiReadable` (`appOnlyArguments` in `mcpTool`). The
  papierkorrektur skill takes a snippet named "Signatur"/"Grußformel" as the closing.
  `e2e/authorization/reviewer-snippets.spec.ts`.
- **Preparation guide** (`docs/plans/guide.md`; `#api/handlers/guidePage/`, `guideOutline/`,
  `conferenceSeries/`, pure logic in `#lib/guide/`): pages (`guide_page`, draft + published
  versions) shared by scope — everywhere, year, series (`conference_series`, system admins) or one
  conference; shared scopes reach only conferences of a series. Who may edit is `editGuide` in a
  conference the draft **and** the published scope reach (`guideReach.ts`, SQL on the page's own
  columns). Each conference has one sidebar (`guide_outline`, draft/published JSON checked by
  `outlineSchema`) with audiences and a committee template; readers never read the tables:
  `myGuide` / `guideReaderPage` build their part (`guideReaderService.ts`) once `guidePublished`
  and the release are on (the team always, with previews). The team works in one workspace
  (`team/guide/`: tree + editor, visibility, committee matrix; CLAUDE-UI.md "Guide Components"); its views and the sidebar's
  single changes are API fields too (`guideOutlineTools.ts`, all draft writes through `editOutlineDraft`, which refuses a stale
  `expectedDraftUpdatedAt`). Agenda item pages render their
  committee text with Typst on publish (`committeeText.ts`). Files in page texts are `file:<id>`,
  kept by `guide_page_file` for the cleanup job. MCP: Markdown ↔ TipTap in `guideMarkdown.ts`
  (shares `#api/services/markdownTokens` with review drafts). `e2e/authorization/guide.spec.ts`.
- **Points for discussion** (`committee_agenda_item.discussion_points`, ordered lines, live, not
  versioned; schema `#lib/schemata/discussionPoints`): what papers on an agenda item should answer.
  Set by `create`/`updateAgendaItem` (`planSeats`) or `setAgendaItemDiscussionPoints` (`planSeats`
  or `editGuide`). Authors see them in the paper forms and on their paper, reviewers next to the
  paper (`DiscussionPointsBox`); agenda item pages get them as a reader-only `discussionPoints`
  node where `{{Diskussionspunkte}}` stands, else below the title (`fillPlaceholders`), the PDF as
  a box. MCP: `agenda_item_context` (points + published committee text as Markdown via
  `agendaItemCommitteeText`, `reviewPapers` or `editGuide`). `e2e/papers/discussion-points.spec.ts`.
- **Followed agenda items and paper webhooks** (`team-notifications.md`; `#api/handlers/agendaItemSubscription/`,
  `notificationWebhook/`): papers reach somebody right away only through agenda items they follow
  (`reviewPapers`, any committee; mail, Slack, summary, one of their webhooks), never through a
  committee function (`COMMITTEE_PAPERS` is summary-only). A webhook (Claude Code routine or generic
  JSON) gets links only, once per batch, skips papers with a review draft, runs only where
  `mcpEnabled`, switches off on 400/401/403/404/410 and mails its owner. Tokens are sealed with
  `createSecretBox` (`#api/services/secretBox`) and never answered. All of it is the caller's own,
  never an AI assistant's. `e2e/authorization/agenda-item-follows.spec.ts`.
- **Changes on reviewed papers** (`team-notifications.md`; `reviewedPaperNotices.ts`,
  `#api/handlers/reviewedPaperSetting/`): whoever reviewed a paper hears of its new versions (handed
  in or saved by the team) and other reviewers' reviews (who, verdict, never the text), one choice
  per user (`reviewed_paper_setting`) for mail, Slack, summary and a webhook; nothing of their own,
  nothing before their first review or before `notices_since`, nothing a follow already told on that
  channel. `createPaperReview.showReviewedPapersHint` is true once per person.
- **Message statistics** (`messages.md`, last bullet): the statistics page counts what
  participants wrote, from materialized views that keep no text, author or trusted person; the
  by-inbox and by-committee breakdowns withhold 1–4 (`maskCounts`). The active seed conference has
  weeks of anonymous chats for it (`seed-dev/messageVolume.ts`, plan flag `with.messageVolume`).
- **No review** (`NOT_REVIEWED`, `docs/plans/paper-no-review.md`): a third review outcome that
  sends a paper back without feedback, always with a `noReviewReason` (`paper_no_review_reason`,
  labels and participant texts in `#lib/helpers/noReviewReasons`) and a comment; `DUPLICATE` names
  the paper that counts (`duplicateOfPaperId`, same delegation: deferred
  `…_duplicate_same_delegation` triggers). Such papers are hidden from everyone outside the team but
  their delegation and its supervisors (`submittedPaperOfSeatConference`, CHASE); those read of the
  `NOT_REVIEWED` review only the outcome, reason and duplicate, never the reviewer or comment
  (masked columns; `maskedComments` checks `reviewIdsWithReadableText`), and no other reviews. Left out of statistics
  (`countsInPaperStatistics`), flags and the second-paper warning; handing one in again makes it
  `SUBMITTED`, not `REVISED`. Own mail kind `PAPER_NOT_REVIEWED` with `{reason}`. Drafts (also over
  MCP) carry the reason too. `e2e/papers/no-review.spec.ts`.
- **Paper types per role** (`#lib/helpers/paperTypes`): five conference switches
  (`nsaIntroductionPapers`, `nsaPositionPapers`, `nsaWorkingPapers`, `nationPositionPapers`,
  `nationWorkingPapers`) decide which papers delegates may start; the paperhub tiles, the new paper
  forms (`fetchWritablePaperTypes`) and `paperWriteRefusal` follow them. Papers already written keep
  working. New conferences: non-state actors position papers only. `e2e/papers/paper-types.spec.ts`.
- **Who just scanned the counter's QR code** (`nametag_opening`, `#api/handlers/nametagOpening/`): the
  nametag page (`registration-mode`) records its opening only when the browser entered the app there
  (`takeEntry`, `#lib/state/entryPath`), not for links inside the app; the command palette suggests
  the last 5 for 10 minutes (`#lib/helpers/nametagOpening`) to `PARTICIPANT_CARE_ROLES`. One row per
  participant, expired rows deleted with the next scan. `e2e/team/nametag-suggestions.spec.ts`.
- **Personal data exports** (GDPR Art. 15, `docs/architecture/data-export.md`): system admins
  export a person from their card; `#api/services/dataExport/registry.ts` decides for **every**
  table and column whether it is exported, left out or pseudonymised. A new table or column does
  not compile until it has an entry there.
- Domain specifics (calendar, scanner, age limits, waiting list, certificates, document layouts):
  `docs/architecture/conference-features.md`.

## Logging

- **Log through `logger` (`#lib/logger`), never `console`** (pino; JSON on the server, pretty in dev,
  `console` in the browser): `logger.error('Sending the mail failed', error)` — fixed message, one
  value (error or fields object); ids go in fields. Lines become OTel span events (with
  `trace_id`/`span_id`); `error` marks the span failed.
- **`logger.error` is a Sentry issue** (server `pinoIntegration`, browser `forwardErrors` in
  `hooks.client.ts`) — use it for failures someone must look at; expected outcomes are `warn`/`info`.
  `graphqlLogger` is kept out of Sentry: resolver errors rumble masks are reported once where they
  are masked (`onError` in `rumble.ts`, with cause and field), and pages receiving the masked
  "Unexpected error." only warn (`isMaskedApiError`). While Postgres cannot be reached, `handleError` reports
  the first failing request and warns about the rest for five minutes
  (`#api/services/requestFailure`); an outage thrown in a handle is answered 503 by
  `createDatabaseOutageHandle` before `sentryHandle` would report every one. **Never report to Sentry by hand**: only the hooks and
  `sentryDataCollection.ts` import `@sentry/sveltekit` (ESLint enforces). Mask personal data in fields.
- **GitHub issues tracking Bugsink issues name them** (`bugsink-issue: <uuid>` lines or
  `…/issues/issue/<uuid>/` links): closing the GitHub issue as done resolves them by the next
  release (the deploy job announces it, so events from the running release are no regression), as
  not planned right away; reopening reopens them (`.github/workflows/bugsink-sync.yml`,
  `scripts/bugsinkSync.ts`; duplicates are left alone). Don't resolve them by hand.
- Tests spy on the logger (`vi.spyOn(logger, 'error')`). `console` only in `scripts/` and the seed
  overview.

## Path Aliases

No `svelte.config.js` (SvelteKit 3: options live in the `sveltekit()` plugin in `vite.config.ts`),
no aliases. `#lib`, `#api`, `#assets` are subpath imports (`package.json` `imports`) written
**without** `.js` (`#lib/helpers/formatNames`; directories as `…/index` for Bun). Exceptions keep
their extension: runes modules (`….svelte.js`) and non-scripts (`….svelte`, `….svg`). A new prefix
touches all three resolvers: Vite (`imports`), TypeScript (`paths` in `tsconfig.json`), Bun (a `bun`
condition in `imports` appending `.ts`, plus keys for Paraglide's `.js` and `….svelte.js`).

## Integrations

PDFs `pdf-lib` (custom fonts; every typed text through `#lib/api/pdfTextFont`, never `page.drawText` or a
standard font: any script must print) and Typst (papers, committee texts, resolutions; Go Noto behind Outfit;
`docs/architecture/pdf-templates.md`); barcodes/QR `@bwip-js/browser`, `@svelte-put/qr`,
`barcode-detector` (imported from `#lib/components/scanner/barcodeDetector`, which serves its wasm from the app, never a CDN); TipTap rich text (editors from `createEditor` in `#lib/components/paper/editor/`, never svelte-tiptap's: its store writes state inside a transaction); maps via `svelte-maplibre` with OpenFreeMap styles
(`#lib/components/map/`); Listmonk (`src/jobs/apis/`); S3 via `s3mini`. Logos, favicons, manifest,
launch images: `@deutschemodelunitednations/munify-brand` (`Logo`, `BrandHead`, the `munifyBrand`
Vite plugin; see "Brand" in CLAUDE-UI.md).

## UI

See **[CLAUDE-UI.md](./CLAUDE-UI.md)** (forms and `FormFieldset`, Modal/Drawer, dashboard sections,
DataGrid, navigation, badges, theming, icons). Quick rules: wrap related inputs in `FormFieldset`;
`Modal` with an `action` snippet; DaisyUI semantic classes (`bg-base-*`); Phosphor duotone icons
(`ph-duotone ph-…`, `ph-fill` for active; stored icons are bare names); URL state via
`sveltekit-search-params` v4 (`queryParameters()` returns a reactive object, no `$`).
**Update CLAUDE-UI.md when adding or significantly changing components.**

**Accessibility** (vision-impaired participants attend): dialogs via `Modal`/`Drawer` or
`modalFocus`; one `<main id="main-content">` per page; `aria-hidden="true"` on every icon
(`src/lib/icons.test.ts`); names for icon-only controls; state as `aria-pressed`/`aria-selected`/
`aria-sort`; real `disabled`. The high-contrast variant (`data-contrast="more"`) must pass 4.5:1.
`e2e/accessibility/` runs axe-core.

## Type Safety (CRITICAL)

Drizzle → rumble → generated client give end-to-end types; use them.

1. **Never `any`** unless truly unavoidable (third-party limits), with a comment.
2. **Never cast (`as Type`)** — a cast means a type definition problem to fix at the source.
3. Trust the generated types; if they surprise you, check the selection/args, the schema, or restart
   the dev server to regenerate the client. Never `as any` / `@ts-ignore`.
4. Prefer type guards, discriminated unions, null checks.
5. Unavoidable exceptions: `// TYPE-SAFETY-EXCEPTION:` comment, narrowest scope.

## Functions Only

No classes except error classes. Use `createX(...)` factories returning methods/getters with
private closure state (`$state` works in `.svelte.ts` factories); export
`type X = ReturnType<typeof createX>`; compose, don't inherit.

**Two or more parameters take one object** (`assertTeamPermission({ ctx, conferenceId, permission })`,
declared `function f({ a, b = 1 }: { a: A; b?: number })`); one parameter stays positional.
Exceptions: library callbacks (comparators, resolvers, Svelte actions, zod refinements), symmetric
`(a, b)` comparisons, type predicates, tables of interchangeable functions (the `dueEmails` rules,
participant filter conditions), and `boardState` (`memoizeLast` compares args one level deep).

## Testing

- Vitest (jsdom, v8 coverage); tests sit next to the code (`foo.ts` → `foo.test.ts`).
- **New features and behaviour changes ship with tests, unasked**: unit tests for logic (keep
  decisions in plain functions: `#lib/helpers/`, services); Playwright e2e (`e2e/`) for user flows
  incl. error and empty states — a spec that changes data gets its own fixture in `e2e/seed/`
  (registered in `e2e/seed/seed.ts`); bug fixes get a test that fails without the fix.
- **Never run the e2e suite** (`test:e2e`, `playwright test`, `test:e2e:coverage`) unless explicitly
  asked; verify with `bun run check` and `bun test`. See `e2e/README.md` (`E2E_SERVER`,
  `E2E_WORKERS`, `E2E_NICE`).
- Performance: permission rules are id lists (`callerFacts`, loaded once per request
  and again after each mutation).
  Postgres JIT is off for app connections (`-c jit=off` in `db.ts`): rumble's SQL cost seconds of JIT.

## Common Workflows

- **New GraphQL handler**: create `src/api/handlers/<entity>/` (`<entity>.ts`,
  `<entity>Permissions.ts`, optional `<entity>Service.ts`), call `register<Entity>Abilities()` at
  the top of `<entity>.ts`, import it in `register.ts`, restart the dev server.
- **Frontend feature**: components in `src/lib/components/` (or beside the route), fetch with
  `$derived(await client.subscribe.…)`, no `load`, translations in `messages/`.
- **Schema change**: edit `src/api/db/schema/` (new tables exported from `schema/index.ts`) and
  `relations.ts`; `bun run db:generate` then `db:migrate`; restart dev server; update `seed-data/`
  for new required columns; test with `bun run db:nuke && bun run db:seed:dev:small`.
- **Background job**: see `docs/architecture/jobs.md`.
- **UI change touching a manual page**: update `docs/de` and `docs/en`, keep `data-tour` anchors,
  rerun affected screenshots (`docs/architecture/user-manual.md`).
- **Every team page has a guided tour** (`src/lib/docs/tours/team/<page>.tour.ts`, exported as
  `<page>Tour`, loaded lazily in `routeHelp.ts`; `help.test.ts` fails for a page in
  `teamRoutes` without one). A new team page gets a tour, a changed one keeps its tour true.
  Anchors are `team.<page>.<part>`; tables share `grid.toolbar` / `grid.views` / `grid.table`,
  scanners `scanner.*`, chats `chat.*`. Tour text is plain (driver.js shows `**` literally).

## Environment Variables

See `.env.example` and `src/env.ts`. Core: `DATABASE_URL` (`DATABASE_POOL_SIZE`, default 20),
`NODE_ENV`, `PUBLIC_OIDC_AUTHORITY`, `PUBLIC_OIDC_CLIENT_ID`, `OIDC_SCOPES` (incl. `openid`),
`APP_URL` (links in notifications about scans, `docs/architecture/postal-scans.md`), `OIDC_ROLE_CLAIM` (claim name or dot path; `#api/services/oidc/roleClaims.ts`, userinfo fallback) +
`OIDC_ROLE_MAP` (JSON → `admin`/`member`/`service_user`), `CERTIFICATE_SECRET` (also derives the
Slack token key — changing it means re-entering tokens), `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`,
`S3_SECRET_ACCESS_KEY` (`S3_PUBLIC_ENDPOINT`, `S3_REGION`), optional OTel (`OTEL_ENDPOINT_URL` full
`…/v1/traces`, `OTEL_SERVICE_NAME`, `OTEL_TRACES_SAMPLER_ARG`), `LOG_LEVEL` (default `debug` dev,
`warn` otherwise, `info` jobs, `silent` vitest).

## Security

- OIDC on all `(authenticated)/` routes; ability filters on every query and mutation; Drizzle
  parameterised queries; GraphQL document limits (rumble). Never commit secrets.
- Participant identification uses signed codes; code lookups are rate-limited per account — see
  `docs/architecture/security.md`.
- **Response headers** (`createSecurityHeadersHandle`, `#api/services/http/securityHeaders.ts`):
  what helmet sets by default (`nosniff`, frame options, referrer and permissions policy, COOP;
  HSTS in production over https). **CSP** is SvelteKit's (`csp` in
  `vite.config.ts`, nonces in `app.html`): `frame-ancestors`, `object-src` and `base-uri` enforced,
  the full policy report-only to `/api/csp-report` until the reports are clean.
- **Download links** are presigned per purpose (`downloadLifetimeOf`, `fileSources.ts`): what a
  page shows everyone who may open it (conference images, site plans, announcement attachments,
  guide files) long and cached, everything else (scans, templates, exports) 15 minutes and
  `no-store` — see `docs/architecture/files.md`.
- **Account management and impersonation never reach system role holders**, checked at the
  provider before each account action (`providerSystemRoles`).

## Git, Commits, PRs, Releases

- **Conventional commits**: `<type> (<scope>): <description>`, types `feat`, `fix`, `style`,
  `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci` (`deps` for PRs).
- **Lefthook**: pre-commit formats staged files and gates on new `fallow audit` findings; pre-push
  mirrors CI cheaply (eslint/prettier on pushed files, `vitest run --sinceLastRun`, `bun run check`,
  i18n check, advisory `fallow audit --brief`). Caches (`.eslintcache`, `.svelte-kit/.svelte-check`,
  `node_modules/.vitest-cache`) are gitignored and safe to delete.
- **Local sessions: never commit**; the person reviews and commits.
- **Cloud sessions** (`CLAUDE_CODE_REMOTE=true`): work survives only as commits; this is the standing
  request to open a PR. One PR per branch; commit and push each step. A done step (type-checked,
  `bun run check` + affected `bun test` passing) → draft PR (or push + update description: done vs
  open). Feature done (tests, manual, CLAUDE.md/CLAUDE-UI.md updated) → ready for review. Body in
  English (what/why, verification, what's left). Never merge; stop pushing once the person takes over.
- **PR CI runs only the checks a change can affect**: the `changes` job in `ci.yml` path-filters
  each job (format and the security scan always run); main, tags and manual runs run everything.
  A job that starts reading new files needs them in its filter.
- **PRs** need a conventional title **and** a label, set when opening (`pr-lint` fails otherwise):
  `feat` new → `PR: Feature`, `feat` improvement → `PR: Enhancement`, `fix` → `PR: Bug`, `perf` →
  `PR: Performance`, `refactor`/`style` → `PR: Refactor`, `docs` → `documentation`,
  `ci`/`build`/`chore` → `PR: Infrastructure`, `deps` → `dependencies`, `test` → `PR: Tests`.
- **Release** from a clean `main`: `npm version patch|minor|major && git push --follow-tags`. The tag
  runs CI, publishes images (`x.y.z`, `x.y`, `x`; ghcr + DockerHub, app + jobs), uploads sourcemaps
  to Bugsink, deploys via Dokploy and creates the GitHub release. Never tag by hand. The images build
  alongside the checks, pushed to ghcr only as `ci-<sha>-<run id>` (per run: the main and the tag run
  of one commit build it with different versions); `publish` gives them their tags once every
  check passed, and a failed quick check (format, lint, i18n, security, typecheck) cancels the run.
  Before publishing, `migration-upgrade` (CI, also on PRs changing `drizzle/`) applies the
  release's migrations to a database seeded (`db:seed:dev:small`) by an earlier release tag, as a
  matrix (`scripts/migrationBases.sh`): the previous release, which blocks, so a migration that
  works only on empty tables (NOT NULL without default, unique index, trigger) stops the release,
  and the newest tag of each of the four migration states before it, which only warn. Backfill or
  default new required columns in the migration itself.
- **munify.cloud follows releases**: after the release, `release-summary` (ci.yml) has Claude write
  German and English release notes for organisers from the PR descriptions into the release body
  (`scripts/release-summary/`, `ANTHROPIC_API_KEY`: Markdown for GitHub plus the same notes as JSON
  in a `munify-notes-data` comment, which the website renders) and sends munify-website an
  `app-released` dispatch (`WEBSITE_DISPATCH_TOKEN`); `website-screenshots.yml` captures the site's
  shots and records its feature video (`bun run docs:screenshots marketing/`,
  `scripts/docs-screenshots/marketing.ts`; the scenes are in `marketingVideo.ts`, filmed through the
  CDP screencast and composed with brand cards, captions and music by `video/` (the same engine as
  chase's), ffmpeg, English and German, light only) and opens a PR there
  (`WEBSITE_SCREENSHOTS_TOKEN`). Without a secret its step warns and is skipped. The same job
  announces the release in Slack (`scripts/release-summary/postToSlack.ts`, `slack.ts`, identical in
  CHASE and DELEGATOR): the incoming webhook `SLACK_RELEASE_WEBHOOK_URL` picks the channel, the
  variable `SLACK_RELEASE_LOCALE` (`de` default, `en`) the language; its button leads to the release
  on munify.cloud's news page (`#<app>-<version>`).

## Dev tooling

- MCP servers in `.mcp.json`: svelte (use it for Svelte 5 code validation), daisyui, tailwind,
  github (needs `GITHUB_PERSONAL_ACCESS_TOKEN`), vitest, context7, memory, sequential-thinking,
  drizzle, **rumble-github** (rumble has no published docs — read its source when behaviour is
  unclear), fallow.
- Install dependencies as devDependencies unless needed at runtime (SvelteKit bundles them).
- Dependency pins and patches: `docs/architecture/dependencies.md`.
