# MCP server

`/mcp` lets a conference's team work with an AI assistant. What an assistant sees, the tools and
how to set it up for people are in `docs/mcp.md`; this file is how it is built and what keeps it
confined.

## Pieces

| Where                                      | What                                                                                                                                            |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `routes/mcp/+server.ts`, `mcp/endpoint.ts` | Streamable HTTP, stateless, one server per request; 401 with the protected resource metadata without a token; 404 while `MCP_RESOURCE` is unset |
| `routes/.well-known/oauth-*`               | Protected resource metadata (RFC 9728) naming Logto, and the authorization server's                                                             |
| `mcp/auth.ts`                              | Checks the bearer token (a JWT for the API resource `MCP_RESOURCE`) against Logto's keys; `sub` is the user                                     |
| `mcp/mcpPermissions.ts`                    | `assertCanUseMcpIn`: the conference switched MCP on (`mcpEnabled`) and the caller is on its team (a system admin anywhere it is on)             |
| `mcp/server.ts`                            | The tools; every tool but `whoami` names its conference, which is checked first                                                                 |
| `mcp/execute.ts`                           | Runs GraphQL in-process through yoga, with the caller's abilities narrowed by `locals.mcp`                                                      |
| `mcp/operationGuard.ts`                    | Refuses a query that filters, sorts or searches by anything redacted, before it runs                                                            |
| `mcp/classification.ts`, `redact.ts`       | Every leaf field is `visible`, `aggregate` or `redacted`; answers are redacted on the way out                                                   |
| `mcp/mcpTool.ts`, `mutationTools.ts`       | Mutations opt in with `extensions: mcpTool({…})`; the tool is built from the field                                                              |
| `mcp/curatedReads.ts`, `teamTodo.ts`, …    | Task-shaped reads computed over ordinary queries                                                                                                |
| `handlers/mcpAuditEntry/`                  | Every call is logged per conference (`team/ai-log`, and the person's own log)                                                                   |

## Confinement

1. **Who.** The token names a user; the request acts with that account and no system role
   (`requestIdentity`: `roleLessUser`, `ctx.mcp = { isAdmin, conferenceId }`). A system admin's
   assistant gets the admin flag only for being on every team; it reaches nothing beyond
   conferences that switched MCP on.
2. **Where.** `assertCanUseMcpIn` refuses a conference that is off or where the person is not on
   the team, before anything runs. Then every rule reaches only that conference:
   `isTeamMemberOf` answers with it alone, and the participant rules see nobody (`callerUserId`
   is undefined over MCP, and the person takes no other part in a conference they are on the team
   of).
3. **What it acts as.** An assistant acts for the team, never as a participant. Permission checks
   that mean the person themselves use `callerAsParticipant`, which refuses it; owner comparisons
   use `callerUserId`, so it falls through to the team check (`security.md`). Some things it never
   does: login management, impersonation, sending a review, setting a paper's status, letting
   assistants read a snippet (`appOnlyArguments`).
4. **What goes out.** `classifyField` lists every leaf field of every type; a field nobody
   classified is redacted, and `classification.test.ts` fails until it is classified. Redacted
   fields read `[redacted]`, counts by redacted attributes `<5` for groups under five. The few
   exceptions are built on purpose: `maskedComments` and `paper_reviews` mask the reviewer's names
   and fail closed.
5. **What comes in.** Tools never take person scalars (`PersonName`, `EmailAddress`, …) and take
   free text only where `textArguments` declares it is about things. Arguments that could spell
   out personal data through a filter (`users(where: { familyName: { like } })`) are refused by
   the operation guard; free-form arguments only where `ALLOWED_FREE_ARGUMENTS` lists them.
6. **Outward effects.** A mutation marked `outward` (mails, what participants see) only previews
   until called again with `confirm: true`, after the user agreed.

## Adding to it

- **A new column or type**: classify it in `classification.ts`, or it stays redacted (the test
  says so).
- **A mutation as a tool**: `extensions: mcpTool({ … })` next to the field; name free-text
  arguments about things in `textArguments`, mark `outward` where it reaches people outside the
  team, `appOnlyArguments` for what only a person decides. `mutationTools.test.ts` catches a
  required argument the tool cannot take.
- **A curated read**: the queries in a tool of `server.ts`, the computing in a pure module with its
  test, answers through `redact`.

Tests: `src/api/mcp/*.test.ts`; `e2e/authorization/mcp.spec.ts`, `mcp-schools.spec.ts`.
