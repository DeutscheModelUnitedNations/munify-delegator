# Dependencies: pins and patches

Packages kept at a version or patched (`patchedDependencies` in `package.json`, files in
`patches/`), and why. Check the entry before upgrading the package; drop a patch once the upstream
release carries the fix (its test keeps passing without it).

## `@m1212e/rumble` (at least 0.36.3)

Before 0.36.3 a live list query's smart subscription re-ran the list resolver with the arguments
of its first run, and the list and count resolvers replaced `args.where` by the guarded where, so
every change guarded the guarded where again. The statement roughly doubled per change until
drizzle overflowed the stack building it (`RangeError: Maximum call stack size exceeded` in
`collectRelationalQuery`, #684). 0.36.3 guards a copy of the arguments; don't go below it.
Guarded by `src/api/services/authHelper/subscriptionWhere.test.ts`.

## `@pothos/core` (pinned, also in `overrides`)

Kept at the version rumble needs, so one copy is installed: rumble 0.36 imports
`fieldBuilderCloneKey`, which `@pothos/core` has from 4.18. Bump it together with rumble.
