# Security

How DELEGATOR decides who sees and changes what, and the places that work outside the GraphQL
abilities. The ability rules themselves are in CLAUDE.md ("GraphQL API" and "Authentication &
Authorization"); files are in `files.md`, the MCP server in `mcp-server.md`, the CHASE link in
`chase-link.md`.

## Layers

| Layer             | Where                                                  | What it does                                                                       |
| ----------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| OIDC session      | `#api/services/oidc/OIDC.ts`, `hooks.server.ts`        | Protects `AUTHENTICATED_ROUTES`, refreshes tokens, sets `locals.oidc`              |
| Request identity  | `#api/context.ts` (`requestIdentity`)                  | Session user, MCP account (`locals.mcp`), calendar link owner or the linked CHASE  |
| Abilities         | `handlers/<entity>/<entity>Permissions.ts`             | Row filters and column masks per table; every query and mutation goes through them |
| Permission checks | `assert…` / `can…` in the same files                   | What an ability cannot say (team permissions, stages, who acts for whom)           |
| Database rules    | triggers (`conference_anchor` and later migrations)    | Rows stay inside one conference, one part per person and conference, role kinds    |
| HTTP hardening    | `#api/services/http/securityHeaders.ts`, `csp` in Vite | Security headers and the content security policy (below)                           |
| GraphQL limits    | graphql-armor in `src/api/yoga.ts` (`armorConfig`)     | Query depth and the like; no CORS headers (same origin only)                       |
| Rate limits       | `#api/services/codeGuessLimit.ts`                      | Guessing entry and connection codes (below)                                        |

## Who the caller is

`ctx.oidc.user.sub` is the account a request acts with. That is not always the person:

- over MCP (`ctx.mcp`) it is the account an AI assistant acts with, confined to one conference the
  person is on the team of;
- for a calendar subscription link (`locals.calendarFeedUserId`) it is the link's owner;
- while impersonating, it is the target (`ctx.oidc.impersonator` is the real caller).

Permission files never read the bare id. They name what they mean (`#api/services/authHelper/utils`):

| Helper                     | Answers                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `callerAsParticipant(ctx)` | The person themselves (their registration, paper, receipts). FORBIDDEN for an AI assistant.                                           |
| `callerUserId(ctx)`        | For owner comparisons with a team permission as the other way in; undefined over MCP, so an assistant falls through to the team check |
| `callerAsThemselves(ctx)`  | What only the person can have done (watched, confirmed): undefined over MCP and while impersonating                                   |
| `actingUserId(ctx)`        | Who did something (uploader, sender, decider), an assistant's account included                                                        |
| `actingUserIdIfAny(ctx)`   | The same for a rule, which never throws                                                                                               |

An ESLint rule (`eslint.config.js`) refuses `ctx.mustBeLoggedIn().sub`, a used result of
`mustBeLoggedIn()` and `ctx.oidc.user.sub` in `*Permissions.ts` and `authHelper/rules.ts`.

## Accounts holding a system role

The user row keeps the system roles of its last sign-in (`user.systemRoles`, from the role claim
mapped by `OIDC_ROLE_MAP`, never the CHASE link role). Taking over such an account would hand over
the role, so:

- `impersonatableBy` and `lookedAfterBy` (`userPermissions.ts`) leave out everybody with a stored
  role, for system admins too;
- before every account action and in `canManageAccount`, `systemRolesAtProvider` asks Logto's
  Management API for the person's roles now (`providerSystemRoles`, `GET /users/{id}/roles`).
  A role there answers NOT_FOUND, an unreachable or unclear provider CONFLICT. oidc-mock has no
  such endpoint, so locally the stored roles decide.

`e2e/authorization/account-management.spec.ts`, `impersonation.spec.ts`.

## Signed codes

What participants carry to prove who they are (digital nametag, application documents,
certificates, NSA cards) is a signed code, not a bare user id that anybody could put in a QR code.

- **Format** (`#lib/signedCode/signedCode.ts`, shared by server, scanners and `/id`): a CWT
  (RFC 8392) in a COSE_Sign1 (RFC 9052), Ed25519, the key named in `kid`; written in a scanner-safe
  alphabet behind `/ID/` so a camera opens it as a link and a hand scanner types it on any keyboard
  layout.
- **Kinds**: `live` (nametag, 10 minutes, renewed while shown), `print` (application documents,
  with the page's field areas), `nsaCard` (until the day after the conference, only while its
  `cardNumber` is current), `certificate`.
- **Keys** (`handlers/signedCode/codeSigner.ts`, `signingKeys.ts`): derived from
  `CERTIFICATE_SECRET` per key id by HMAC, so every instance agrees without storing a key. Rotating
  appends a key id to `KEY_IDS`; dropping one revokes every code signed with it. Scanners verify
  offline against the published public keys (`signedCodeKeys`), with two minutes of clock skew.
- **Who gets a code for whom** (`assertCanIssueCodeFor`): the person, their supervisor in that
  conference, and `manageParticipants`.
- **`/id/[code]`** (`routes/id/[code]/idLink.ts`): checks the code, then sends a team member to the
  user card, the entrance scanner or the postal registration as their team access allows; anybody
  else gets nothing. Certificates never go there.
- **Certificates** have their public check at `/validateCertificate/[jwt]` (short link `/vc/[jwt]`).
  The RS256 certificate JWTs from before the signed codes still verify there.

## Codes that are secrets

A delegation's entry code and a supervisor's connection code stand between a signed-in account and
a delegation's or supervisor's details. Every lookup by code goes through `codeGuessLimiter`: ten
misses (NOT_FOUND) per account in ten minutes, then TOO_MANY_ATTEMPTS. Counted per account, not
per request, because one request can carry many aliased lookups; shared across instances through
Redis. Connection codes are unique across conferences. Both are masked columns for everybody who
may not see them.

## Paths outside the abilities

Each of these decides on its own who gets an answer; changing one means checking its rule.

| Path                                   | Who                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `/api/graphql`                         | Everything through the abilities; SSR runs the same schema in-process (`graphql.remote.ts`)            |
| `/api/pdf`                             | A paper set in a conference's branding: only for people with a part in it (`mayPrintPaperOf`)          |
| `/api/scans/[...path]`                 | WebDAV for scanners: Basic auth with a scanner login (`scannerAccess`), write-only (`postal-scans.md`) |
| `/api/csp-report`                      | Anybody; keeps directive, blocked origin and page path only, logs each kind once an hour               |
| `/api/health`                          | Anybody; checks nothing behind the server                                                              |
| `/calendar/[token].ics`                | The token stands for its owner, read without any system role                                           |
| `…/calendar/calendar.ics`              | The signed-in caller                                                                                   |
| `/mcp`, `/.well-known/oauth-*`         | AI assistants (`mcp-server.md`)                                                                        |
| `/id/[code]`, `/validateCertificate/…` | Signed codes (above)                                                                                   |
| `/auth/reset-password`, `/login`       | Start a sign-in at the provider                                                                        |
| `/schemata/*`                          | Public JSON schemas of the seeding and presence files                                                  |

Some GraphQL fields compute visibility in their service instead of through a table's ability: the
announcement feed, the guide's reader view, the chat contacts and inboxes, the statistics.
`e2e/authorization/service-paths.spec.ts` asks the same people through those paths and through the
ability-filtered tables, so the two cannot drift apart unnoticed.

## Headers and content security policy

- `createSecurityHeadersHandle` (in `hooks.server.ts`, after Sentry) sets `X-Content-Type-Options`,
  `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (camera and fullscreen for the app itself, nothing else),
  `Cross-Origin-Opener-Policy: same-origin` and, in production over HTTPS, HSTS for a year. It
  never overwrites a header a route set.
- SvelteKit's `csp` (`vite.config.ts`, `mode: 'auto'`, nonce in `app.html`) enforces
  `frame-ancestors 'self'`, `object-src 'none'` and `base-uri 'self'`. The full policy (scripts
  from the app and WebAssembly, styles inline, images and connections over HTTPS, YouTube embeds)
  runs **report-only**; reports go to `/api/csp-report` and appear as warnings. Once the reports
  are quiet, move the directives from `reportOnly` to `directives`.
