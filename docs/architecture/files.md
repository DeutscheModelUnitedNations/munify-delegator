# Files

Every uploaded or generated file lives in one S3 bucket (RustFS locally, `bun run dev` starts it)
and has a `stored_file` row. Rows that hold a file keep the row's id in a column (`logoFileId`,
`fileId`, …), a foreign key to `stored_file`. The bytes never pass through the app server: uploads
and downloads go straight between browser and bucket through presigned URLs.

## Pieces

| Where                                          | What                                                                                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `stored_file` (`schema/storedFile.ts`)         | `key` in the bucket, `purpose`, `mimeType`, `size`, `fileName`, `uploadedById`                                           |
| `handlers/storedFile/fileSources.ts`           | `FILE_SOURCES`: every file field by kind and field, with its column, types, size, team permission; `downloadLifetimeOf`  |
| `handlers/storedFile/storageClient.ts`         | s3mini client, presigned upload and download URLs, object keys, `Content-Disposition`                                    |
| `handlers/storedFile/storedFileService.ts`     | Recording an upload, `ensureUploadComplete`, `downloadUrl` / `downloadUrlOf`                                             |
| `handlers/storedFile/storedFilePermissions.ts` | Who reads a file (`registerStoredFileAbilities`), who uploads (`assertCanUploadFile`), who claims (`assertCanClaimFile`) |
| `#lib/api/uploadFile`                          | The browser side: `requestFileUpload`, PUT the bytes, hand back the id                                                   |
| `src/jobs/fileCleanup.ts`, `fileReferences.ts` | The `file-cleanup` job (below)                                                                                           |

Configuration: `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, and
`S3_PUBLIC_ENDPOINT` when browsers reach the bucket under another address than the server does
(URLs are signed for the public one).

## Upload

1. The form asks `requestFileUpload(conferenceId, kind, field, fileName, mimeType, size)`. Only who
   holds the field's team permission (a system admin always) may, and only an allowed type and
   size (`uploadRefusal`). The row gets a key under `conferences/<id>/<purpose>/…` (files of a
   person without a conference: `users/<id>/<purpose>/…`); the answer carries the file's id and a
   presigned PUT URL, good for 15 minutes and signed for the announced type and size.
2. The browser PUTs the bytes to the bucket.
3. The mutation saving the row takes the file id as an argument and calls
   `assertCanClaimFile` (the caller uploaded it, for that field of that conference; its key proves
   which) and `ensureUploadComplete` (the object is there in full). `undefined` keeps the current
   file, `null` removes it.

The uploader is recorded as the account that acted (`actingUserId`), so an AI assistant claims what
it uploaded with its account.

## Download

Readers select the holding row's file relation (`conference.logoFile { url }`). The `storedFile`
read ability mirrors the holding rows' rules (a conference's pictures wherever the conference may
be read, its templates for the people with a part in it, a site plan with the calendar, a
resolution with the resolution, a postal scan for participant care, the uploader always); a
reader whose column mask hides the file id gets no file. A new file field needs its relation and
a rule there, or only its uploader reads it.

Some services hand out URLs themselves, for readers who never read the rows: the announcement
feed (attachments), the guide's reader view (guide files, committee texts), the unassigned scans.
Each calls `downloadUrl` only after deciding who reads.

**How long a URL lives** depends on the file's purpose (`downloadLifetimeOf`):

| Lifetime | Purposes                                                                                              | URL                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `cached` | conference image, emblem, logo; site plans; announcement attachments; guide files and committee texts | 12 hours, shared by every reader for 6 hours, `private, max-age, immutable`, so the browser keeps it |
| `brief`  | everything else: postal scans, templates, resolutions, exports, …                                     | 15 minutes, signed fresh for each request, `private, no-store`                                       |

A URL in a browser history, a log or a forwarded message is the file for as long as it lives;
that is why personal and members-only files get brief ones. Downloads carry
`Content-Disposition: inline` with the upload's name.

## Cleanup

The `file-cleanup` job (`jobs.md`) deletes, older than the grace period (24 hours by default):

- files no column points at (`fileReferenceColumns` finds every column through the foreign keys, so
  a new file field is covered the moment the schema declares it): uploads never claimed, replaced
  files, the files of deleted rows;
- the archives of personal data exports whose time is up (`data-export.md`) and the pages that
  waited too long in a scanner owner's queue (`postal-scans.md`);
- then objects in the bucket without a row.

Guide page texts name files as `file:<id>` inside their JSON, which no foreign key sees:
`guide_page_file` records them per page so the cleanup keeps them.

## Adding a file field

1. A column `…FileId: fileRef()` on the table, and its relation to `storedFile` in `relations.ts`.
2. An entry in `FILE_SOURCES` (column, types, size, team permission), and in `CACHED_PURPOSES` only
   if every reader of the page should share one long-lived URL.
3. A read rule in `registerStoredFileAbilities` matching the holding row's.
4. The mutation claims it: `assertCanClaimFile`, then `ensureUploadComplete`.
5. The form uploads through `fileProxy` → `uploadFile`.
6. The data export registry decides the column (`data-export.md`).
