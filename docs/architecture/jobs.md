# Jobs

Background work runs as one-shot commands of the `delegator-jobs` CLI (`src/jobs/cli.ts`, after
avv's `jobs` CLI), from their own image (`Dockerfile.jobs`, built with `bun run build:jobs` from
`tsdown.jobs.config.ts`). An external scheduler starts them: a cron job or a Dokploy schedule. The
schedules live there, not in this repository; the intervals below are what each job is built for.

## Running

```bash
delegator-jobs <command> [--dry-run] [options]   # in the jobs image
bun run jobs <command> …                         # from a checkout: builds, then runs
```

Every command is imported when it runs, so a command needs only what it uses. `runJob`
(`src/jobs/logs.ts`) logs the start, the end with its duration and exit code, or the failure (exit
1), and makes each run one trace (`job <name>`) when `OTEL_ENDPOINT_URL` is set. Jobs log at `info`
unless `LOG_LEVEL` says otherwise.

## Commands

| Command              | Interval                    | What it does                                                                                                                                                                                                        | Options                              |
| -------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `send-emails`        | every few minutes           | Sends the due automatic mails of the kinds switched to automatic (`emails.md`), releases scheduled announcements to open pages, sends what waited a team member's delay and the summaries (`team-notifications.md`) | none                                 |
| `refresh-statistics` | every few minutes to hourly | Refreshes the statistics' materialized views `CONCURRENTLY`; an overlapping run skips (advisory lock)                                                                                                               | none                                 |
| `bank-payment-sync`  | daily                       | Settles payments from BuchhaltungsButler's bank transfers (`bank-payments.md`)                                                                                                                                      | `--lookback-days` (60), `--dry-run`  |
| `file-cleanup`       | daily                       | Deletes unused files, expired data exports, stale unassigned scans, orphaned objects (`files.md`)                                                                                                                   | `--grace-hours` (24), `--dry-run`    |
| `invitation-cleanup` | daily                       | Deletes team invitations that expired longer ago than the retention                                                                                                                                                 | `--retention-days` (30), `--dry-run` |
| `mail-sync`          | daily                       | Syncs users and their conference lists to Listmonk (`src/jobs/mailSync/`)                                                                                                                                           | none                                 |

Without `send-emails` no automatic mail goes out and no delayed team notification arrives; the
team can still send mails by hand from the e-mail page.

## Environment

Jobs run outside SvelteKit. `src/jobs/config.ts` validates their own variables per group, on first
use, so a job needs only the ones it reads; app code the jobs call reads `$app/env/*`, which
`appEnv.ts` answers from `process.env`.

| Job                 | Needs                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| every job           | `DATABASE_URL`                                                                                                        |
| `send-emails`       | `APP_URL` (links in mails) and the app's mail variables (SMTP, Redis)                                                 |
| `file-cleanup`      | `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (`S3_PUBLIC_ENDPOINT`, `S3_REGION`)                         |
| `bank-payment-sync` | `BUCHHALTUNGSBUTLER_API_CLIENT`, `_SECRET`, `_KEY` (`_URL`, https only)                                               |
| `mail-sync`         | `LISTMONK_API_URL`, `LISTMONK_API_USER`, `LISTMONK_API_KEY` (`MAIL_SYNC_BATCH_SIZE`); without the URL the sync aborts |

`.env.example` lists them under the jobs' sections.

## Adding a job

1. The run in `src/jobs/<job>.ts`, exporting `run<Job>(options)`; logic shared with the app stays in
   `src/api/` and is imported.
2. A `defineCommand` in `cli.ts` that validates its options and calls it through `runJob`, with a
   `--dry-run` where it deletes or writes.
3. Its variables in a group of `config.ts`, and in `.env.example`.
4. A row in the table above, and the schedule in the deployment.
