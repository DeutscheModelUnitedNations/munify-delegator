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

## `@m1212e/rumble` (exactly 1.0.0-rc.2, a release candidate)

In `dependencies`: its engine is a WebAssembly file read from the installed package at runtime,
which a bundle lacks. Its peer is `drizzle-orm` 1.0.0-rc.6, so `drizzle-orm`, `drizzle-kit` and
`drizzle-seed` move with it; drizzle-kit rc.6 needs the migration snapshots of version 10
(`drizzle-kit up`, done). What the app works around, to check with each release:

- rules take no `RAW` SQL: conditions between rows are looked up as ids first
  (`latestSubmittedVersions`);
- a relation `through` a table hides its rows unless the reader may read the linking row
  (`linkTables.ts`, `participantLink.ts`);
- the first `r.changed` builds the schema, so `hooks.server.ts` loads `register.ts` at start;
- importing it starts the engine and reads the wasm file from the package, so the jobs' bundle has its error class
  instead (`src/jobs/rumbleError.ts`), and what a job writes is announced by the app (`src/api/pubsub.ts`);
- it opens an event stream with the first answer, which `vite preview` compresses and holds back when it is longer than
  1 KiB (`uncompressedEventStreams` in `vite.config.ts`);
- `guarded` in a subscription field answers with the rights of the event before: after a right was
  taken away, one more event goes out with it;
- a nullable object field declared with `liveQueryField` or `subscriptionField` adds "Unexpected error." to a `null`
  answer (as a query it is fine), so such live fields answer a list of at most one (`myGuide`, `myPaperReviewDraft`, …);
- it refuses to sort by a column the reader sees on some rows only (`memberCount`): sort on the client;
- a change reaches live queries about 100 ms after it (`subscriptionDebounceMs`), so what a component compares with a
  live value right after a save may be the old one (`EmailPaceCard.svelte`);
- error codes are a closed set: `apiError` sends the app's own along in `columns`
  (`#lib/api/errorCodes`);
- the plural `conferenceSeries` needs a `refName`; `drizzle.mock` is refused as `db`.
