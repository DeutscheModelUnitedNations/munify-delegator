/**
 * Keeps Bugsink in step with the GitHub issues that track its errors.
 *
 * A GitHub issue names its Bugsink issues in its body, as `bugsink-issue: <uuid>` lines or as links
 * to `…/issues/issue/<uuid>/`. When the GitHub issue is closed as done (`completed`), those Bugsink
 * issues are resolved **by the next release**: the fix is merged, but production runs it only once
 * the next tag is deployed, so events until then are no regression (Bugsink's `resolve-next`; it pins
 * the fix to the first release it sees after the close, which the deploy job announces). Closed as not
 * planned, nothing will ship, so they are resolved right away. When it is reopened, they are
 * reopened. A GitHub issue closed as a duplicate leaves them alone: the issue it duplicates carries
 * the work. Each change gets a comment in Bugsink linking the GitHub issue.
 *
 * Only a close or reopen by someone with triage, write, maintain or admin access counts: anyone may
 * open an issue and close it again, and must not be able to resolve Bugsink issues that way. A backfill
 * reads issue texts as they are now, which their authors may have edited since the close, so it
 * also requires a trusted author.
 *
 *   bun scripts/bugsinkSync.ts event                  the `issues` event in $GITHUB_EVENT_PATH
 *   bun scripts/bugsinkSync.ts backfill <YYYY-MM-DD>  every issue closed since that day
 *   bun scripts/bugsinkSync.ts release <version>      tells Bugsink a release is being deployed
 *
 * Environment: BUGSINK_URL (base URL of the instance), BUGSINK_TOKEN (an API token with
 * `issues:triage`; `issues:comment` for the comments, which are skipped without it; for `release`
 * `projects:read` and `releases:create`), GITHUB_TOKEN and GITHUB_REPOSITORY (not for `release`),
 * BUGSINK_PROJECT (the project's slug, for `release`), DRY_RUN=true to only list the requests it
 * would send. Run by `.github/workflows/bugsink-sync.yml` and the deploy job in `ci.yml`.
 */
import { appendFileSync, readFileSync } from 'node:fs';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const MARKER = new RegExp(`^\\s*bugsink-issue:\\s*(${UUID})\\s*$`, 'gim');
// The id must end its path segment: `…/<uuid>g/` names no issue.
const LINK = new RegExp(`/issues/issue/(${UUID})(?=[/?#)\\]>\\s"']|$)`, 'gim');

/** The Bugsink issue ids a GitHub issue body names, each once, in order of appearance. */
export function bugsinkIssueIds(body: string | null | undefined): string[] {
	if (!body) return [];
	const found = [...body.matchAll(MARKER), ...body.matchAll(LINK)]
		.sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
		.map((match) => match[1].toLowerCase());
	return [...new Set(found)];
}

/** Bugsink's issue actions, named as their endpoints (`/issues/<id>/<action>/`). */
export type BugsinkAction = 'resolve' | 'resolve-next' | 'reopen';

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
	// `duplicate`: the issue it duplicates decides. Not planned: no fix will ship, so no release
	// to wait for. Older closes carry no reason and mean done.
	if (stateReason === 'duplicate') return null;
	return stateReason === 'not_planned' ? 'resolve' : 'resolve-next';
}

/**
 * Whether a repository role may decide over Bugsink issues: anyone who may close other people's
 * issues (triage and up). `role_name` names custom and `maintain`/`triage` roles, `permission` only
 * the classic ones.
 */
export function isTrustedRole({
	permission,
	role_name
}: {
	permission?: string | null;
	role_name?: string | null;
}): boolean {
	const trusted = ['admin', 'maintain', 'write', 'triage'];
	return trusted.includes(role_name ?? '') || trusted.includes(permission ?? '');
}

export type SyncOutcome =
	'changed' | 'unchanged' | 'not-found' | 'failed' | 'comment-failed' | 'planned';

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
	const what = {
		reopen: 'Reopened',
		resolve: issue.state_reason === 'not_planned' ? 'Resolved (closed as not planned)' : 'Resolved',
		'resolve-next': 'Resolved by the next release'
	}[action];
	return `${what} by GitHub issue #${issue.number} (${issue.title}): ${issue.html_url}`;
}

export type ReleaseOutcome = 'created' | 'exists' | 'failed' | 'planned';

/**
 * Reads Bugsink's answer to creating a release. A release it already knows (an event of the new
 * version came first, or the deploy runs again) answers 400 and is no failure.
 */
export function releaseOutcomeOf({
	status,
	body
}: {
	status: number;
	body: string;
}): ReleaseOutcome {
	if (status >= 200 && status < 300) return 'created';
	if (status === 400 && /already exists/i.test(body)) return 'exists';
	return 'failed';
}

type GithubIssue = {
	number: number;
	title: string;
	body: string | null;
	html_url: string;
	state?: string;
	state_reason?: string | null;
	closed_at?: string | null;
	user?: { login: string } | null;
	closed_by?: { login: string } | null;
	pull_request?: unknown;
};

type Row = { issue: GithubIssue; action: BugsinkAction; id: string; outcome: SyncOutcome };

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is not set`);
	return value;
}

export function createGithub({ repository, token }: { repository: string; token: string }) {
	// Actions sets GITHUB_API_URL (GitHub Enterprise answers elsewhere)
	const api = `${process.env.GITHUB_API_URL ?? 'https://api.github.com'}/repos/${repository}`;
	const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
	const trusted = new Map<string, boolean>();

	async function get<T>(path: string): Promise<T> {
		const response = await fetch(`${api}${path}`, { headers });
		if (!response.ok) throw new Error(`GET ${path}: ${response.status} ${await response.text()}`);
		return response.json();
	}

	return {
		/** Whether this account may decide over Bugsink issues; nobody without a login does. */
		async trusts(login: string | null | undefined): Promise<boolean> {
			if (!login) return false;
			const known = trusted.get(login);
			if (known !== undefined) return known;
			const response = await fetch(`${api}/collaborators/${encodeURIComponent(login)}/permission`, {
				headers
			});
			// 404: not a collaborator. Any other refusal stops the run rather than skipping silently.
			if (!response.ok && response.status !== 404) {
				throw new Error(
					`Reading ${login}'s permission: ${response.status} ${await response.text()}`
				);
			}
			const answer = response.ok && isTrustedRole(await response.json());
			trusted.set(login, answer);
			return answer;
		},
		issue: (number: number) => get<GithubIssue>(`/issues/${number}`),
		/** Issues closed since that day; `since` filters by last update, at or after the close. */
		async closedIssueNumbersSince(since: string): Promise<number[]> {
			const numbers: number[] = [];
			for (let page = 1; ; page++) {
				const batch = await get<GithubIssue[]>(
					`/issues?state=closed&since=${since}T00:00:00Z&per_page=100&page=${page}`
				);
				for (const issue of batch) {
					if (!issue.pull_request && (issue.closed_at ?? '') >= since) numbers.push(issue.number);
				}
				if (batch.length < 100) return numbers;
			}
		}
	};
}

type Github = ReturnType<typeof createGithub>;

export function createBugsink({
	url,
	token,
	dryRun
}: {
	url: string;
	token: string;
	dryRun: boolean;
}) {
	const api = `${url.replace(/\/+$/, '')}/api/canonical/0`;
	const headers = {
		Authorization: `Bearer ${token}`,
		'Content-Type': 'application/json',
		Accept: 'application/json'
	};
	let commentsAllowed = true;

	async function comment({ id, text }: { id: string; text: string }): Promise<boolean> {
		if (!commentsAllowed) return true;
		const response = await fetch(`${api}/issue-comments/`, {
			method: 'POST',
			headers,
			body: JSON.stringify({ issue: id, comment: text })
		});
		if (response.ok) return true;
		if (response.status === 401 || response.status === 403) {
			commentsAllowed = false;
			console.log(
				'::warning::The Bugsink token may not comment (issues:comment); skipping comments'
			);
			return true;
		}
		console.log(`::error::Comment on ${id} failed: ${response.status}`);
		return false;
	}

	return {
		/**
		 * Creates the release `version` in the project with the slug `project`. Bugsink pins every
		 * issue resolved by the next release to the first new release it sees; creating it at the
		 * deploy makes that the release being deployed rather than whichever event comes first.
		 */
		async announceRelease({
			project,
			version
		}: {
			project: string;
			version: string;
		}): Promise<ReleaseOutcome> {
			if (dryRun) return 'planned';
			// Bugsink pages its lists; `next` names the following page until the last
			let page: string | null = `${api}/projects/`;
			let found: { id: number; slug: string } | undefined;
			while (page && !found) {
				const response = await fetch(page, { headers });
				if (!response.ok) {
					console.log(`::error::Listing Bugsink projects: ${response.status}`);
					return 'failed';
				}
				const body: { next: string | null; results: { id: number; slug: string }[] } =
					await response.json();
				found = body.results.find((candidate) => candidate.slug === project);
				page = body.next;
			}
			if (!found) {
				console.log(`::error::Bugsink has no project ${project}, or the token cannot see it`);
				return 'failed';
			}
			const response = await fetch(`${api}/releases/`, {
				method: 'POST',
				headers,
				body: JSON.stringify({ project: found.id, version })
			});
			const body = await response.text();
			const outcome = releaseOutcomeOf({ status: response.status, body });
			if (outcome === 'failed') {
				console.log(
					`::error::Creating release ${version}: ${response.status} ${body.slice(0, 300)}`
				);
			}
			return outcome;
		},
		/** Changes one Bugsink issue and, when it changed, comments where the change came from. */
		async apply({
			id,
			action,
			commentText
		}: {
			id: string;
			action: BugsinkAction;
			commentText: string;
		}): Promise<SyncOutcome> {
			if (dryRun) return 'planned';
			const response = await fetch(`${api}/issues/${id}/${action}/`, { method: 'POST', headers });
			const body = await response.text();
			const outcome = outcomeOf({ status: response.status, body });
			if (outcome === 'failed') {
				console.log(`::error::${action} ${id}: ${response.status} ${body.slice(0, 300)}`);
			}
			if (outcome !== 'changed') return outcome;
			return (await comment({ id, text: commentText })) ? outcome : 'comment-failed';
		}
	};
}

type Bugsink = ReturnType<typeof createBugsink>;

/**
 * Syncs one GitHub issue's Bugsink issues, as asked by `action` (a GitHub event action) and done by
 * `actor`. Untrusted actors change nothing.
 */
async function syncIssue({
	github,
	bugsink,
	issue,
	action,
	actor
}: {
	github: Github;
	bugsink: Bugsink;
	issue: GithubIssue;
	action: string;
	actor: string | null | undefined;
}): Promise<Row[]> {
	const bugsinkAction = bugsinkActionFor({ action, stateReason: issue.state_reason });
	const ids = bugsinkIssueIds(issue.body);
	if (!bugsinkAction || ids.length === 0) return [];
	if (!(await github.trusts(actor))) {
		console.log(
			`::notice::#${issue.number} was ${action} by ${actor ?? 'nobody known'}, who may not change Bugsink issues; skipped`
		);
		return [];
	}
	const commentText = commentFor({ action: bugsinkAction, issue });
	const rows: Row[] = [];
	for (const id of ids) {
		const outcome = await bugsink.apply({ id, action: bugsinkAction, commentText });
		rows.push({ issue, action: bugsinkAction, id, outcome });
	}
	return rows;
}

function syncEvent({ github, bugsink }: { github: Github; bugsink: Bugsink }): Promise<Row[]> {
	const event = JSON.parse(readFileSync(requireEnv('GITHUB_EVENT_PATH'), 'utf8'));
	return syncIssue({
		github,
		bugsink,
		issue: event.issue,
		action: event.action,
		actor: event.sender?.login
	});
}

export async function syncBackfill({
	github,
	bugsink,
	since
}: {
	github: Github;
	bugsink: Bugsink;
	since: string;
}): Promise<Row[]> {
	const rows: Row[] = [];
	for (const number of await github.closedIssueNumbersSince(since)) {
		// Read again right before acting: an issue reopened since the listing keeps its reopen.
		const issue = await github.issue(number);
		if (issue.state !== 'closed') continue;
		// The body is read now, not as it was at the close: its author may have edited it since, so
		// the author must be trusted as well as the closer.
		if (!(await github.trusts(issue.user?.login))) {
			if (bugsinkIssueIds(issue.body).length > 0) {
				console.log(
					`::notice::#${issue.number} was opened by ${issue.user?.login ?? 'nobody known'}, whose text may have changed since the close; skipped (closing it again syncs it)`
				);
			}
			continue;
		}
		rows.push(
			...(await syncIssue({
				github,
				bugsink,
				issue,
				action: 'closed',
				actor: issue.closed_by?.login
			}))
		);
	}
	return rows;
}

function report(rows: Row[]) {
	const lines = [
		'| GitHub issue | Bugsink issue | Action | Outcome |',
		'| --- | --- | --- | --- |',
		...rows.map(
			({ issue, action, id, outcome }) =>
				`| #${issue.number} | \`${id}\` | ${action} | ${outcome} |`
		)
	];
	const text = rows.length ? lines.join('\n') : 'No Bugsink issues to change.';
	console.log(text);
	const summary = process.env.GITHUB_STEP_SUMMARY;
	if (summary) appendFileSync(summary, `## Bugsink sync\n\n${text}\n`);
	for (const { issue, id } of rows.filter((row) => row.outcome === 'not-found')) {
		console.log(
			`::warning::Bugsink has no issue ${id} (named by #${issue.number}), or the token cannot see it`
		);
	}
}

function bugsinkFromEnv(dryRun: boolean): Bugsink {
	return createBugsink({
		url: requireEnv('BUGSINK_URL'),
		token: requireEnv('BUGSINK_TOKEN'),
		dryRun
	});
}

/** `release <version>`: tells Bugsink the release being deployed. */
async function announce({ version, dryRun }: { version: string; dryRun: boolean }) {
	const outcome = await bugsinkFromEnv(dryRun).announceRelease({
		project: requireEnv('BUGSINK_PROJECT'),
		version
	});
	console.log(`Release ${version}: ${outcome}`);
	if (outcome === 'failed') process.exitCode = 1;
}

/** `event` or `backfill <since>`: syncs closed and reopened GitHub issues. */
async function sync({ since, dryRun }: { since: string | undefined; dryRun: boolean }) {
	const github = createGithub({
		repository: requireEnv('GITHUB_REPOSITORY'),
		token: requireEnv('GITHUB_TOKEN')
	});
	const bugsink = bugsinkFromEnv(dryRun);
	const rows = since
		? await syncBackfill({ github, bugsink, since })
		: await syncEvent({ github, bugsink });
	if (dryRun) console.log('Dry run: these requests were not sent to Bugsink.');
	report(rows);
	if (rows.some((row) => row.outcome === 'failed' || row.outcome === 'comment-failed')) {
		process.exitCode = 1;
	}
}

async function main([mode, argument]: string[]) {
	const dryRun = process.env.DRY_RUN === 'true';
	if (mode === 'release' && argument) return announce({ version: argument, dryRun });
	if (mode === 'event') return sync({ since: undefined, dryRun });
	if (mode === 'backfill' && /^\d{4}-\d{2}-\d{2}$/.test(argument ?? '')) {
		return sync({ since: argument, dryRun });
	}
	throw new Error('Usage: bugsinkSync.ts event | backfill <YYYY-MM-DD> | release <version>');
}

if (import.meta.main) await main(process.argv.slice(2));
