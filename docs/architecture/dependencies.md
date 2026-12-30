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

## `@m1212e/rumble`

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
- it refuses to sort by a column the reader sees on some rows only (`memberCount`): sort on the client;
- a change reaches live queries about 100 ms after it (`subscriptionDebounceMs`), so what a component compares with a
  live value right after a save may be the old one (`EmailPaceCard.svelte`);
- error codes are a closed set: `apiError` sends the app's own along in `columns`
  (`#lib/api/errorCodes`);
- its counts have no subscription: `implementCount` in `src/api/rumble.ts` adds one;
- every field of an `objectType` is worked out before the ones asked for are picked (0.36.3 ran a
  resolver per field), so a costly part gets a query field of its own (`getPostalShipmentStatistics`).

## `svelte` (exactly 5.60.2, by `overrides`)

Newer releases let more of a page wait for the script's `await`s:

- from 5.61.1 a component mounted while a later `await` is open renders nothing until it is through;
- from 5.62.0 the compiler also makes parts wait that use nothing declared after an `await`, such as
  `PageBoundary` in `ConferenceShell.svelte`, which breaks hydration when a link is clicked early.

`SupervisorTable.dom.svelte.test.ts` and `pageBoundaryHydration.test.ts` fail while that is so. 5.62
also deprecates `{@const}`, `class:`, `use:` and `{#await}`, which the app uses in some 160 files.

## `@typescript/native` and `@sveltejs/ts-content-mapper`

TypeScript 7.1 reads Svelte files through the content mapper named in `tsconfig.json`; without it
`bun run check` stops with "No Svelte file is part of the TypeScript program". `typescript` stays at 6
for the tools that need its JavaScript API.

## `prettier-plugin-svelte` (exactly 4.1.1)

4.2 formats inline elements differently and would rewrite some 80 files. Raise it in a change of its own.
