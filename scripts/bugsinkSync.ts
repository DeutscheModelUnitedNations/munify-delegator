/**
 * Keeps Bugsink in step with the GitHub issues that track its errors.
 *
 * A GitHub issue names its Bugsink issues in its body, as `bugsink-issue: <uuid>` lines or as links
 * to `…/issues/issue/<uuid>/`. When the GitHub issue is closed as done (`completed`) or as not
 * planned, those Bugsink issues are resolved; when it is reopened, they are reopened. A GitHub issue
 * closed as a duplicate leaves them alone: the issue it duplicates carries the work. Each change gets
 * a comment in Bugsink linking the GitHub issue.
 *
 *   bun scripts/bugsinkSync.ts event                  the `issues` event in $GITHUB_EVENT_PATH
 *   bun scripts/bugsinkSync.ts backfill <YYYY-MM-DD>  every issue closed since that day
 *
 * Environment: BUGSINK_URL (base URL of the instance), BUGSINK_TOKEN (an API token with
 * `issues:triage`; `issues:comment` for the comments, which are skipped without it), GITHUB_TOKEN
 * and GITHUB_REPOSITORY for `backfill`, DRY_RUN=true to only print what would change.
 * Run by `.github/workflows/bugsink-sync.yml`.
 */
import { appendFileSync, readFileSync } from 'node:fs';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const MARKER = new RegExp(`^\\s*bugsink-issue:\\s*(${UUID})\\s*$`, 'gim');
const LINK = new RegExp(`/issues/issue/(${UUID})(?![0-9a-f-])`, 'gi');

/** The Bugsink issue ids a GitHub issue body names, each once, in order of appearance. */
export function bugsinkIssueIds(body: string | null | undefined): string[] {
	if (!body) return [];
	const found = [...body.matchAll(MARKER), ...body.matchAll(LINK)]
		.sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
		.map((match) => match[1].toLowerCase());
	return [...new Set(found)];
}

export type BugsinkAction = 'resolve' | 'reopen';

/** What a GitHub issue event asks of its Bugsink issues; `null` for nothing. */
export function bugsinkActionFor({
	action,
	stateReason
}: {
	action: string;
	stateReason: string | null | undefined;
}): BugsinkAction | null {
	if (action === 'reopened') return 'reopen';
	if (action !== 'closed') return null;
	// `duplicate`: the issue it duplicates decides. Older closes carry no reason and mean done.
	return stateReason === 'duplicate' ? null : 'resolve';
}

export type SyncOutcome = 'changed' | 'unchanged' | 'not-found' | 'failed';

/**
 * Reads Bugsink's answer to a resolve/reopen. It refuses with 400 when the issue is already in the
 * asked state ("Issue is already resolved." / "Issue is not resolved."), which is no failure here.
 */
export function outcomeOf({ status, body }: { status: number; body: string }): SyncOutcome {
	if (status >= 200 && status < 300) return 'changed';
	if (status === 404) return 'not-found';
	if (status === 400 && /already resolved|is not resolved/i.test(body)) return 'unchanged';
	return 'failed';
}

export function commentFor({
	action,
	issue
}: {
	action: BugsinkAction;
	issue: { number: number; title: string; html_url: string; state_reason?: string | null };
}): string {
	const what =
		action === 'reopen'
			? 'Reopened'
			: issue.state_reason === 'not_planned'
				? 'Resolved (closed as not planned)'
				: 'Resolved';
	return `${what} by GitHub issue #${issue.number} (${issue.title}): ${issue.html_url}`;
}

type GithubIssue = {
	number: number;
	title: string;
	body: string | null;
	html_url: string;
	state_reason?: string | null;
	closed_at?: string | null;
	pull_request?: unknown;
};

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is not set`);
	return value;
}

function createBugsink({ url, token, dryRun }: { url: string; token: string; dryRun: boolean }) {
	const api = `${url.replace(/\/+$/, '')}/api/canonical/0`;
	const headers = {
		Authorization: `Bearer ${token}`,
		'Content-Type': 'application/json',
		Accept: 'application/json'
	};
	let commentsAllowed = true;

	return {
		async apply({ id, action }: { id: string; action: BugsinkAction }): Promise<SyncOutcome> {
			if (dryRun) return 'changed';
			const response = await fetch(`${api}/issues/${id}/${action}/`, { method: 'POST', headers });
			const body = await response.text();
			const outcome = outcomeOf({ status: response.status, body });
			if (outcome === 'failed')
				console.log(`::error::${action} ${id}: ${response.status} ${body.slice(0, 300)}`);
			return outcome;
		},
		async comment({ id, comment }: { id: string; comment: string }) {
			if (dryRun || !commentsAllowed) return;
			const response = await fetch(`${api}/issue-comments/`, {
				method: 'POST',
				headers,
				body: JSON.stringify({ issue: id, comment })
			});
			if (response.ok) return;
			if (response.status === 401 || response.status === 403) {
				commentsAllowed = false;
				console.log(
					'::warning::The Bugsink token may not comment (issues:comment); skipping comments'
				);
				return;
			}
			console.log(`::warning::Comment on ${id} failed: ${response.status}`);
		}
	};
}

type Bugsink = ReturnType<typeof createBugsink>;

async function syncIssue({
	bugsink,
	issue,
	action
}: {
	bugsink: Bugsink;
	issue: GithubIssue;
	action: BugsinkAction;
}): Promise<{ id: string; outcome: SyncOutcome }[]> {
	const results = [];
	for (const id of bugsinkIssueIds(issue.body)) {
		const outcome = await bugsink.apply({ id, action });
		if (outcome === 'changed')
			await bugsink.comment({ id, comment: commentFor({ action, issue }) });
		results.push({ id, outcome });
	}
	return results;
}

async function closedIssuesSince(since: string): Promise<GithubIssue[]> {
	const repository = requireEnv('GITHUB_REPOSITORY');
	const headers = {
		Authorization: `Bearer ${requireEnv('GITHUB_TOKEN')}`,
		Accept: 'application/vnd.github+json'
	};
	const issues: GithubIssue[] = [];
	// `since` filters by last update, which is at or after the close; closed_at narrows it down.
	for (let page = 1; ; page++) {
		const url = `https://api.github.com/repos/${repository}/issues?state=closed&since=${since}T00:00:00Z&per_page=100&page=${page}`;
		const response = await fetch(url, { headers });
		if (!response.ok)
			throw new Error(`Listing issues failed: ${response.status} ${await response.text()}`);
		const batch: GithubIssue[] = await response.json();
		issues.push(
			...batch.filter((issue) => !issue.pull_request && (issue.closed_at ?? '') >= since)
		);
		if (batch.length < 100) return issues;
	}
}

function report(
	rows: { issue: GithubIssue; action: BugsinkAction; id: string; outcome: SyncOutcome }[]
) {
	const lines = [
		'| GitHub issue | Bugsink issue | Action | Outcome |',
		'| --- | --- | --- | --- |',
		...rows.map(
			({ issue, action, id, outcome }) =>
				`| #${issue.number} | \`${id}\` | ${action} | ${outcome} |`
		)
	];
	const text = rows.length ? lines.join('\n') : 'No Bugsink issues named.';
	console.log(text);
	const summary = process.env.GITHUB_STEP_SUMMARY;
	if (summary) appendFileSync(summary, `## Bugsink sync\n\n${text}\n`);
}

async function main(argv: string[]) {
	const [mode, since] = argv;
	const dryRun = process.env.DRY_RUN === 'true';
	const bugsink = createBugsink({
		url: requireEnv('BUGSINK_URL'),
		token: requireEnv('BUGSINK_TOKEN'),
		dryRun
	});

	let work: { issue: GithubIssue; action: BugsinkAction }[];
	if (mode === 'event') {
		const event = JSON.parse(readFileSync(requireEnv('GITHUB_EVENT_PATH'), 'utf8'));
		const action = bugsinkActionFor({
			action: event.action,
			stateReason: event.issue?.state_reason
		});
		work = action ? [{ issue: event.issue, action }] : [];
	} else if (mode === 'backfill' && since && /^\d{4}-\d{2}-\d{2}$/.test(since)) {
		const issues = await closedIssuesSince(since);
		work = issues.flatMap((issue) => {
			const action = bugsinkActionFor({ action: 'closed', stateReason: issue.state_reason });
			return action ? [{ issue, action }] : [];
		});
	} else {
		throw new Error('Usage: bugsinkSync.ts event | backfill <YYYY-MM-DD>');
	}

	const rows = [];
	for (const { issue, action } of work) {
		for (const result of await syncIssue({ bugsink, issue, action }))
			rows.push({ issue, action, ...result });
	}
	if (dryRun) console.log('Dry run: nothing was changed in Bugsink.');
	report(rows);
	for (const { issue, id } of rows.filter((row) => row.outcome === 'not-found')) {
		console.log(
			`::warning::Bugsink has no issue ${id} (named by #${issue.number}), or the token cannot see it`
		);
	}
	if (rows.some((row) => row.outcome === 'failed')) process.exitCode = 1;
}

if (import.meta.main) await main(process.argv.slice(2));
