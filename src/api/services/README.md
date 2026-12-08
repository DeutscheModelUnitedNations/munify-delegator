# `src/api/services`

Logic shared by several handlers or routes. Like the handlers' services, nothing here checks
permissions (CLAUDE.md, "GraphQL API"), except the building blocks in `authHelper/`, which the
`*Permissions.ts` files compose their checks from. One line per module; read the module's header
for the details.

## Top level

- `argSchemas.ts` — zod schemas for arguments: `jsonDocument` for a whole JSON document argument.
- `args.ts` — optional GraphQL arguments as drizzle `set` values (`nullToUndefined`).
- `batcher.ts` — loads the keys asked for within one event-loop turn together (`createBatcher`).
- `codeGuessLimit.ts` — how many wrong entry or connection codes an account may try before it waits.
- `computeWorker.ts` — runs CPU-bound work on a worker thread (`runComputeWorker`).
- `documentStatusSql.ts` — application document status, minority and age at the conference in SQL.
- `errors.ts` — `apiError` (coded errors the client recognises) and the database rule errors.
- `failureLimit.ts` — per-caller attempt counting: failed code guesses and expensive work.
- `fileResponse.ts` — `content-disposition` headers and the `pdfResponse` of personal downloads.
- `iconName.ts` — Phosphor icon names and the icon argument schema.
- `markdownTokens.ts` — what the Markdown converters for assistants share (review drafts, guide).
- `maskErrors.ts` — masks unexpected resolver errors and reports them once (`reportingMaskError`).
- `pageNumbers.ts` — page numbers drawn on the document PDFs, counted through merged files.
- `redisClient.ts` — the app's Redis client, closed on shutdown.
- `requestBatch.ts` — per-request batching of rows a list field resolves for every row.
- `requestFailure.ts` — recognising an unreachable Postgres and reporting it once per outage.
- `requestLocale.ts` — the locale an API request asks for (`x-locale`).
- `sameSitePath.ts` — redirect targets taken from requests, kept on this site.
- `schemaFile.ts` — writes the API schema as sorted SDL (`schema.graphql`).
- `secretBox.ts` — secrets at rest (Slack and webhook tokens), encrypted under `CERTIFICATE_SECRET`.
- `shutdown.ts` — ends the process once the HTTP server has shut down.
- `ssrErrors.ts` — GraphQL errors of SSR queries as plain, masked objects for the page.
- `typst.ts` — the Typst compiler: fonts, brand logos, compiling, temporary folders (`withTempDir`).
- `typstBranding.ts` — a conference's brand, language and logo for its Typst PDFs.

## `account/`

- `emailConflict.ts` — a sign-in whose email address another account holds: masked, logged, explained.
- `providerClaims.ts` — the identity provider's claims, parsed and normalised.
- `upsertSelf.ts` — the login upsert: creates or refreshes the user row, redeems a team invitation.

## `authHelper/`

- `callerFacts.ts` — what the rules know about the caller, loaded once per root field.
- `callerFactsCache.ts` — where a request keeps the caller's facts, apart from the database.
- `refreshCallerFactsPlugin.ts` — reloads the caller's facts at every root field.
- `rules.ts` — who may do what: the filters and checks every `*Permissions.ts` composes.
- `utils.ts` — turning filters into rules, and reading, changing or deleting a row through an ability.

## `dataExport/`

- `archive.ts` — the archive a personal data export is delivered in.
- `collect.ts` — collects a person's rows of every table, shaped by the registry.
- `identityProvider.ts` — what the identity provider (Logto) stores about the person.
- `pseudonyms.ts` — stable pseudonyms for other people named in an export.
- `registry.ts` — every table and column, and whether an export keeps, leaves out or pseudonymises it.
- `report.ts` — the readable PDF of an export.
- `subject.ts` — the ids of everything that is the person's, loaded once per export.

## `oidc/`

- `actorToken.ts` — the session's access token as an impersonation's actor token.
- `discoveryUrl.ts` — where the provider's discovery document is.
- `managementApi.ts` — Logto's Management API, with the machine-to-machine credentials.
- `oidcRoles.ts` — the system roles the identity provider grants.
- `OIDC.ts` — the OIDC client, its handles, session cookies and the password reset redirect.
- `plainAccessToken.ts` — an opaque `openid` access token for the token exchange.
- `providerAccount.ts` — a person's login at the provider, read and changed for the team.
- `retryAtStartup.ts` — asks the provider again at start-up before giving up.
- `roleClaims.ts` — which provider roles or groups grant an app role (`OIDC_ROLE_MAP`).
- `userInfoClaims.ts` — the userinfo endpoint's claims, cached for a few minutes.

## `registration/`

- `applicationArgs.ts` — what an application states besides conference and role.
- `applicationReadiness.ts` — whether registration is open and an application is complete.
- `entryCodeGenerator.ts` — new delegation entry and supervisor connection codes.
- `participation.ts` — how a user already takes part in a conference; refuses a second part.
