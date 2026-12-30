# Dependencies: pins and patches

Packages kept at a version or patched (`patchedDependencies` in `package.json`, files in
`patches/`), and why. Check the entry before upgrading the package; drop a patch once the upstream
release carries the fix (its test keeps passing without it).

## What stays in `dependencies`

adapter-node bundles `devDependencies` into the server build and keeps `dependencies` external; the
image installs only the latter (`bun install --production`, `Dockerfile`). So a package goes in
`dependencies` only when the built server must load it from `node_modules`:

- native code or binaries: `@m1212e/rumble` (its engine), `@napi-rs/canvas`, `pg` (optional native bindings), `typst` (the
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

## `@m1212e/rumble` (exactly 1.0.0-rc.4, a release candidate)

In `dependencies`: its engine is a WebAssembly file read from the installed package at runtime,
which a bundle lacks. Its peer is `drizzle-orm` 1.0.0-rc.6, so `drizzle-orm`, `drizzle-kit` and
`drizzle-seed` move with it; drizzle-kit rc.6 needs the migration snapshots of version 10
(`drizzle-kit up`, done). What the app works around, to check with each release:

- rules take no `RAW` SQL: conditions between rows are looked up as ids first
  (`latestSubmittedVersions`);
- a relation `through` a table hides its rows unless the reader may read the linking row
  (`linkTables.ts`, `participantLink.ts`);
- its engine is not in the jobs' image: services the jobs call throw `RumbleError` from
  `@m1212e/rumble/error`, which starts none, and what a job writes is announced by the app
  (`src/api/pubsub.ts`);
- in the client a live object that was `null` when it was read stays `null`, and one that turns `null` keeps its last
  value, so live fields that may have nothing answer a list of at most one (`myGuide`, `myPaperReviewDraft`, …);
- it refuses to sort by a column the reader sees on some rows only (`memberCount`): sort on the client;
- a change reaches live queries about 100 ms after it (`subscriptionDebounceMs`), so what a component compares with a
  live value right after a save may be the old one (`EmailPaceCard.svelte`);
- error codes are a closed set: `apiError` sends the app's own along in `columns`
  (`#lib/api/errorCodes`);
- the plural `conferenceSeries` needs a `refName`; `drizzle.mock` is refused as `db`.
