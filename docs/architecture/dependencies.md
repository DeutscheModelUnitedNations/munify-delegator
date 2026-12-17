# Dependencies: pins and patches

Packages kept at a version or patched (`patchedDependencies` in `package.json`, files in
`patches/`), and why. Check the entry before upgrading the package; drop a patch once the upstream
release carries the fix (its test keeps passing without it).

## What stays in `dependencies`

adapter-node bundles `devDependencies` into the server build and keeps `dependencies` external; the
image installs only the latter (`bun install --production`, `Dockerfile`). So a package goes in
`dependencies` only when the built server must load it from `node_modules`:

- native code or binaries: `@napi-rs/canvas`, `pg` (optional native bindings), `typst` (the
  compiler is resolved by path, `#api/services/typst`);
- what the image runs itself: `drizzle-kit` (migrations at start) with `drizzle-orm`;
- OpenTelemetry: the instrumentations patch `pg`, `ioredis` and `http` as Node loads them
  (`import-in-the-middle`), so those and the SDK stay external, `@opentelemetry/api` as the one
  shared copy;
- `pino`: its transports start worker threads from files of the package, which a bundle lacks
  (the build fails with `__dirname is not defined`).

Everything else is bundled: install it as a devDependency. To check, build, install with
`--production` beside `build/` and import every file under `build/server` and `build/compute`; none
may fail with `ERR_MODULE_NOT_FOUND`.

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
