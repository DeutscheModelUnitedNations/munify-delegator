# Dependencies: pins and patches

Packages kept at a version or patched (`patchedDependencies` in `package.json`, files in
`patches/`), and why. Check the entry before upgrading the package; drop a patch once the upstream
release carries the fix (its test keeps passing without it).

## `@m1212e/rumble@0.36.2` (patched)

A live list query is a smart subscription: on every change it runs the list resolver again with
the arguments of its first run. The list and count resolvers replaced `args.where` by the guarded
where (`guardFilterInput`, which adds the related tables' read rules to relation filters and the
exposing rules to column filters), so every re-run guarded the guarded where again. The statement
roughly doubled per change, and after a dozen changes drizzle overflowed the stack building it
(`RangeError: Maximum call stack size exceeded` in `collectRelationalQuery`, #684). The patch has
both resolvers guard a copy of `args`. rumble 0.36.2 still has the bug (the test fails without the patch); the patch was
carried over.

Guarded by `src/api/services/authHelper/subscriptionWhere.test.ts`. To be fixed in rumble itself;
then upgrade and remove the patch.

## `@pothos/core` (pinned, also in `overrides`)

Kept at the version rumble needs, so one copy is installed: rumble 0.36 imports
`fieldBuilderCloneKey`, which `@pothos/core` has from 4.18. Bump it together with rumble.
