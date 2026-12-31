# Data tables

The team's big lists (participants, waiting list, team, schools) are searched, filtered, sorted,
grouped and paged **in the database**, through one engine, and shown by one grid component. Small
tables held in the browser (a parsed import file, the seat overview) use a local engine that
means the same. The grid's UI and column options are in CLAUDE-UI.md ("DataGrid"); this file is the
model behind it.

## Pieces

| Where                                                                  | What                                                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `#lib/dataGrid/stateSchema.ts`, `tableState.ts`                        | The grid state (search, filter, sort, grouping, columns, page size), its zod schema, the table's base view  |
| `#lib/dataGrid/operators.ts`, `conditionCases.ts`, `dateConditions.ts` | What each column type can be filtered by, and what it means                                                 |
| `#lib/dataGrid/tables/`                                                | Column metadata per table, shared by page and API; `presetViews.ts`                                         |
| `#lib/dataGrid/tableKeys.ts`                                           | `participants`, `waitingList`, `teamMembers`, `schools`: the server tables, stable (stored views name them) |
| `#lib/dataGrid/localEngine.ts`                                         | The engine for rows in the browser                                                                          |
| `handlers/dataTable/source.ts`, `sources/`                             | One source per table: a `select` with an `id` and one output column per column id                           |
| `handlers/dataTable/sql/`                                              | The SQL engine: conditions, filters, ordering, grouping, statements                                         |
| `handlers/dataTable/dataTable.ts`                                      | `dataTablePage` (one page of ids for a state) and `dataTableGroups` (group headers with counts)             |
| `handlers/dataTable/dataTablePermissions.ts`                           | `DATA_TABLE_PERMISSION`, `assertCanReadDataTable`                                                           |
| `handlers/tableView/`, `schema/tableViews.ts`                          | Saved views                                                                                                 |
| `#lib/components/dataGrid/DataGrid.svelte`                             | The grid                                                                                                    |

## How a page loads

1. The grid sends its state to `dataTablePage` (with `limit` and `offset`), and for grouped views
   to `dataTableGroups`.
2. `assertCanReadDataTable` checks the table's team permission (participant care for
   participants, waiting list and schools; `manageTeam` for the team) and answers what else the
   caller reads (`DataTableAccess.teamDetails`).
3. The source builds its `select` for that access; the engine adds search, filter, order, grouping
   and paging under the alias `t`, at most 1000 rows a page.
4. The answer is **ids** (group headers with counts from `dataTableGroups`). The page reads the
   rows through the ordinary generated client, so the abilities and column masks decide what each
   cell shows.

`dataTablePage` is not live: the page asks again when rows it shows change.

## What a caller may not see never leaves the source

Filtering, sorting or grouping by a value is a way to read it: "address contains Musterstraße"
tells who lives there. So a source yields `null` for every column the caller may not read (a
teammate's address, gender or diet without `manageTeam`), and the engine works on that, never on
the real value. A new column with restricted values needs the same in its source; the row's
ability alone does not protect it here.

## Both engines mean the same

The SQL engine and `localEngine.ts` must answer the same for the same state:
`localEngine.test.ts` and `sql/conditionSql.test.ts` check the same cases. Column types decide the
operators and SQL types (`text` for text and enums, numbers, `date` or timestamps filtered and
grouped by day, `boolean`, `text[]` for multi-enums). Columns with nearly one value per row (names,
contact details, ids, free text) are never groupable (`groupable.test.ts`).

## Saved views

A view (`table_view`: `tableKey`, `name`, `state` as JSON, `shared`, `conferenceId`,
`ownerUserId`, `isDefault`) is personal or shared, and for one conference or global:

| View               | Who changes it                              |
| ------------------ | ------------------------------------------- |
| personal           | its owner                                   |
| shared, conference | `manageTableViews` there, and system admins |
| shared, global     | system admins                               |

Every team member of the conference reads its shared views, every signed-in person the global
ones; a system admin reads every shared view but nobody's personal ones. One view per table and
conference can be the default (`isDefault`); a person can pick their own default
(`table_view_default`). AI assistants may create and change views (`mcpTool`);
`mcp/viewStateGuard.ts` checks their states.

**Presets** are global shared views every installation starts with (`presetViews.ts`). Migrations
insert exactly these rows and the dev seed inserts them again; `presetViews.test.ts` checks that
the migrations match.

## Adding a server table

1. A key in `tableKeys.ts` and its permission in `DATA_TABLE_PERMISSION`.
2. Column metadata in `#lib/dataGrid/tables/<table>.ts`, used by page and source.
3. A source in `handlers/dataTable/sources/`, registered in `sources/index.ts`, yielding `null` for
   what the caller may not read.
4. The page renders `DataGrid` with `views` and a tour (`user-manual.md`).
