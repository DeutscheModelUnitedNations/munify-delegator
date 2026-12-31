/**
 * The most rows a document may return, as rumble adds them up before it runs one: each list with its
 * `limit` (1000 without one), multiplied with those around it. It keeps an anonymous visitor from
 * asking for lists within lists within lists, which held the server for many seconds. A list within
 * a list therefore names a limit (`#lib/api/listLimits`); `scripts/queryRows.test.ts` checks every
 * query the app sends.
 */
export const MAX_ROWS = 250_000;
