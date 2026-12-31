# Link to MUNify CHASE

One DELEGATOR instance can be linked to one CHASE instance. DELEGATOR owns conferences,
committees, agenda, roles, people, working papers and NSA cards; CHASE owns presence, adopted
resolutions and everything about running the sessions. The design and its decisions are in
`docs/plans/chase-link.md`; this file is what lives in the code now and what to mind when changing
it.

## Pieces

| Where                                                             | What                                                                                                  |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `handlers/chaseLink/linkAuth.ts`                                  | Client credentials tokens for CHASE's API; checking CHASE's token on requests to us                   |
| `handlers/chaseLink/linkCaller.ts`, `hooks.server.ts`             | `linkHandle`: a request with `x-munify-link-token` becomes the link principal                         |
| `handlers/chaseLink/linkWorker.ts`                                | The worker: one per deployment (Postgres advisory lock), started from the server's `init`             |
| `handlers/chaseLink/liveTable.ts`, `chaseTables.ts`               | Live queries over CHASE's tables through the generated client (`chaseClient/`, `bun run link:client`) |
| `handlers/chaseLink/resolutionSync.ts`, `adoptedResolutions.ts`   | Adopted resolutions from CHASE, rendered in DELEGATOR's header and stored as `resolution`             |
| `handlers/chaseLink/presenceMirror.ts`, `handlers/chasePresence/` | Presence read from CHASE when the attendance import opens; nothing is copied                          |
| `handlers/chaseLink/linkSync.ts`                                  | "Sync now" (`requestLinkSync`), passed to the instance holding the worker                             |
| `instance_link` (`schema/chaseLink.ts`)                           | The link's state: remote URL, last event, last reconcile, last error                                  |
| `handlers/nsaCard/`                                               | Printed NSA cards with signed codes (`security.md`)                                                   |
| `dashboard/chase-link/`                                           | The status page for system admins                                                                     |

Configuration: `LINK_REMOTE_URL`, `LINK_REMOTE_RESOURCE`, `LINK_RESOURCE` (falls back to
`OIDC_RESOURCE`), `OIDC_M2M_CLIENT_ID` / `OIDC_M2M_CLIENT_SECRET`. Without them there is no link;
removing them ends it at the next start (resolutions lose `chasePaperId` and become ordinary).

## Trust

Both instances sign people in at the same OIDC provider, so a person has the same id in both, and
each trusts the other only through the provider:

- the worker gets a token for CHASE's API with the client credentials grant (scope `delegator`);
- CHASE calls us with a token for our API granting the link role `chase`, in the
  `x-munify-link-token` header (not `Authorization`, which the session library takes);
- `linkHandle` checks signature, audience and role once per request and sets `locals.linkCaller`.
  The context then holds the role `chase` (`LINK_ROLE`); a session never does, and the role is
  never stored on a user row (`personalRolesOf`).

## What the link reads

Every table CHASE mirrors has a read rule `linkedChase({ where, columns })` (`authHelper/rules.ts`)
with only the mirrored columns, mostly `MIRRORED_CONFERENCE` (conferences not yet in `POST`),
and participants only once `assignmentReleased` is set (`RELEASED_MIRRORED_CONFERENCE`). It
never matches a user rule, so masks and participant rules stay as they are. A new column CHASE
needs is added to the rule's `columns` on purpose; a new table needs its own rule.
`e2e/authorization/chase-link.spec.ts` checks that the link reads exactly this.

## Sync

- **DELEGATOR → CHASE**: CHASE's worker pulls with live queries; DELEGATOR only answers them.
- **CHASE → DELEGATOR**: our worker watches CHASE's concluded resolution papers. A paper whose
  vote is ADOPTED is rendered with Typst in our header and upserted by `chasePaperId`; a newer
  snapshot replaces only the file. A paper no longer adopted deletes its resolution. While linked,
  nobody deletes such a resolution here.
- **Presence**: `chasePresence` (participant care) asks CHASE's `conferenceUsers` when the
  attendance import opens and scores it as the file import does; the team applies it.
- Every reconnect asks every table again; there is no timer. "Sync now" (`requestLinkSync`,
  system admins and the other instance) signals the worker through Redis and asks CHASE to do the
  same.

## Things to keep

- The worker runs inside the app process, on one instance only. Keep its queries paged (1000 rows)
  and filtered where tables are large.
- The link principal only reads, apart from asking for a sync (`requestLinkSync`). Resolutions are
  written by our own worker, never by CHASE.
- `#lib/signedCode/` is copied into CHASE for the NSA scanner; a format change needs the same
  change there.
