/**
 * A `where` on users that keeps only the people whose email address the caller may read.
 *
 * `User.email` is non-null, but rumble masks it per row: a paper role reads authors by name only,
 * a teammate's teammates by identity. Selecting `email` for a row where it is masked answers `null`
 * and fails the whole query. rumble lets a column condition match only on rows that expose the
 * column, so this condition, true for every stored address, drops exactly those rows. Use it on
 * every user search that selects `email`.
 */
export const EMAIL_READABLE = { email: { isNotNull: true } } as const;
