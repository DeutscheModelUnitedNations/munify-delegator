import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	bugsinkActionFor,
	createBugsink,
	createGithub,
	bugsinkIssueIds,
	commentFor,
	isTrustedRole,
	outcomeOf,
	syncBackfill
} from './bugsinkSync';

const A = '02c4c61e-7ac1-4f4b-807b-6fccbf42ba36';
const B = '5f54ffad-fe0a-4f5d-9fee-0bfdd2a01e38';
const C = '8dae52de-b331-4190-8b8e-46a3462ff155';

describe('bugsinkIssueIds', () => {
	it('reads the marker line and the links, each id once, in order', () => {
		const body = [
			'## Bugsink',
			`- [MUNIFY-DELEGATOR-37](https://bugsink.dmun.de/issues/issue/${B}/): 212 events`,
			`- [MUNIFY-DELEGATOR-598](https://bugsink.dmun.de/issues/issue/${C}/): 16 events`,
			'',
			`- Bugsink: [MUNIFY-DELEGATOR-67](https://bugsink.dmun.de/issues/issue/${A}/)`,
			'---',
			`bugsink-issue: ${A}`
		].join('\n');
		expect(bugsinkIssueIds(body)).toEqual([B, C, A]);
	});

	it('normalises upper case ids', () => {
		expect(bugsinkIssueIds(`bugsink-issue: ${A.toUpperCase()}`)).toEqual([A]);
	});

	it('ignores truncated ids and ids that are not on a marker line or in a link', () => {
		const body = [
			'bugsink-issue: 2930a85a-4',
			`The trace id ${A} is unrelated.`,
			`See /issues/issue/${B}0/ (one digit too many)`,
			`and /issues/issue/${C}g/ (a letter after the id)`
		].join('\n');
		expect(bugsinkIssueIds(body)).toEqual([]);
	});

	it('reads links ending the path, a query, a bracket or the line', () => {
		const body = [
			`https://bugsink.dmun.de/issues/issue/${A}`,
			`(https://bugsink.dmun.de/issues/issue/${B}?event=1)`,
			`<https://bugsink.dmun.de/issues/issue/${C}>`
		].join('\n');
		expect(bugsinkIssueIds(body)).toEqual([A, B, C]);
	});

	it('answers nothing for an empty body', () => {
		expect(bugsinkIssueIds(null)).toEqual([]);
		expect(bugsinkIssueIds('')).toEqual([]);
	});
});

describe('bugsinkActionFor', () => {
	it('resolves on a close as done or not planned, and on a close without reason', () => {
		expect(bugsinkActionFor({ action: 'closed', stateReason: 'completed' })).toBe('resolve');
		expect(bugsinkActionFor({ action: 'closed', stateReason: 'not_planned' })).toBe('resolve');
		expect(bugsinkActionFor({ action: 'closed', stateReason: null })).toBe('resolve');
	});

	it('leaves duplicates to the issue they duplicate', () => {
		expect(bugsinkActionFor({ action: 'closed', stateReason: 'duplicate' })).toBeNull();
	});

	it('reopens on a reopen and ignores other actions', () => {
		expect(bugsinkActionFor({ action: 'reopened', stateReason: 'reopened' })).toBe('reopen');
		expect(bugsinkActionFor({ action: 'edited', stateReason: null })).toBeNull();
	});
});

describe('isTrustedRole', () => {
	it("trusts those who may close other people's issues", () => {
		expect(isTrustedRole({ permission: 'admin', role_name: 'admin' })).toBe(true);
		expect(isTrustedRole({ permission: 'write', role_name: 'maintain' })).toBe(true);
		expect(isTrustedRole({ permission: 'write', role_name: 'write' })).toBe(true);
		expect(isTrustedRole({ permission: 'read', role_name: 'triage' })).toBe(true);
	});

	it('does not trust readers and people outside the repository', () => {
		expect(isTrustedRole({ permission: 'read', role_name: 'read' })).toBe(false);
		expect(isTrustedRole({ permission: 'none', role_name: null })).toBe(false);
		expect(isTrustedRole({})).toBe(false);
	});
});

describe('outcomeOf', () => {
	it('reads Bugsink answers', () => {
		expect(outcomeOf({ status: 200, body: '{}' })).toBe('changed');
		expect(outcomeOf({ status: 404, body: '' })).toBe('not-found');
		expect(outcomeOf({ status: 400, body: '{"detail":"Issue is already resolved."}' })).toBe(
			'unchanged'
		);
		expect(outcomeOf({ status: 400, body: '{"detail":"Issue is not resolved."}' })).toBe(
			'unchanged'
		);
		expect(outcomeOf({ status: 400, body: '{"detail":"Project has no releases."}' })).toBe(
			'failed'
		);
		expect(outcomeOf({ status: 403, body: '' })).toBe('failed');
		expect(outcomeOf({ status: 502, body: 'upstream request failed' })).toBe('failed');
	});
});

describe('commentFor', () => {
	const issue = {
		number: 627,
		title: 'Stale chunks',
		html_url: 'https://github.com/o/r/issues/627'
	};

	it('names the GitHub issue and why', () => {
		expect(commentFor({ action: 'resolve', issue: { ...issue, state_reason: 'completed' } })).toBe(
			'Resolved by GitHub issue #627 (Stale chunks): https://github.com/o/r/issues/627'
		);
		expect(
			commentFor({ action: 'resolve', issue: { ...issue, state_reason: 'not_planned' } })
		).toBe(
			'Resolved (closed as not planned) by GitHub issue #627 (Stale chunks): https://github.com/o/r/issues/627'
		);
		expect(commentFor({ action: 'reopen', issue })).toBe(
			'Reopened by GitHub issue #627 (Stale chunks): https://github.com/o/r/issues/627'
		);
	});
});

describe('syncBackfill', () => {
	const GITHUB = 'https://api.github.test';
	const BUGSINK = 'https://bugsink.test';
	const roles: Record<string, string> = {
		maintainer: 'maintain',
		helper: 'triage',
		reader: 'read'
	};
	// GitHub's classic `permission` for each role
	const classicPermission: Record<string, string> = {
		maintain: 'write',
		triage: 'read',
		read: 'read'
	};

	function closedIssue({
		number,
		author,
		closer
	}: {
		number: number;
		author: string;
		closer: string;
	}) {
		return {
			number,
			title: `Issue ${number}`,
			html_url: `https://github.test/o/r/issues/${number}`,
			body: `bugsink-issue: ${A}`,
			state: 'closed',
			state_reason: 'completed',
			closed_at: '2026-12-03T10:00:00Z',
			user: { login: author },
			closed_by: { login: closer }
		};
	}

	/** Answers GitHub and Bugsink as a stand-in, recording every Bugsink request. */
	function stubServices(issues: ReturnType<typeof closedIssue>[]) {
		const bugsinkRequests: string[] = [];
		vi.stubGlobal('fetch', async (input: string, init?: Parameters<typeof fetch>[1]) => {
			const url = new URL(input);
			const path = url.pathname;
			if (url.origin === BUGSINK) {
				bugsinkRequests.push(`${init?.method ?? 'GET'} ${path}`);
				return Response.json({});
			}
			const permission = /\/collaborators\/([^/]+)\/permission$/.exec(path);
			if (permission) {
				const role = roles[permission[1]];
				return role
					? Response.json({ permission: classicPermission[role], role_name: role })
					: new Response('', { status: 404 });
			}
			if (path === '/repos/o/r/issues') return Response.json(issues);
			const one = issues.find((issue) => path === `/repos/o/r/issues/${issue.number}`);
			return one ? Response.json(one) : new Response('', { status: 404 });
		});
		return bugsinkRequests;
	}

	async function runBackfill() {
		vi.stubEnv('GITHUB_API_URL', GITHUB);
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const github = createGithub({ repository: 'o/r', token: 'g' });
		const bugsink = createBugsink({ url: BUGSINK, token: 'b', dryRun: false });
		return syncBackfill({ github, bugsink, since: '2026-12-01' });
	}

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it('resolves what a trusted author wrote and a trusted person closed', async () => {
		const requests = stubServices([
			closedIssue({ number: 1, author: 'maintainer', closer: 'helper' })
		]);
		const rows = await runBackfill();
		expect(rows.map(({ id, outcome }) => ({ id, outcome }))).toEqual([
			{ id: A, outcome: 'changed' }
		]);
		expect(requests).toEqual([
			`POST /api/canonical/0/issues/${A}/resolve/`,
			'POST /api/canonical/0/issue-comments/'
		]);
	});

	it('sends nothing for an untrusted author, even when a maintainer closed the issue', async () => {
		const requests = stubServices([
			closedIssue({ number: 2, author: 'reader', closer: 'maintainer' })
		]);
		expect(await runBackfill()).toEqual([]);
		expect(requests).toEqual([]);
	});

	it("sends nothing for an untrusted closer, even of a trusted author's issue", async () => {
		const requests = stubServices([
			closedIssue({ number: 3, author: 'maintainer', closer: 'outsider' })
		]);
		expect(await runBackfill()).toEqual([]);
		expect(requests).toEqual([]);
	});

	it('leaves an issue alone that was reopened since the listing', async () => {
		const issue = closedIssue({ number: 4, author: 'maintainer', closer: 'maintainer' });
		const requests = stubServices([issue]);
		vi.stubGlobal(
			'fetch',
			((original) => async (input: string, init?: Parameters<typeof fetch>[1]) =>
				new URL(input).pathname === '/repos/o/r/issues/4'
					? Response.json({ ...issue, state: 'open' })
					: original(input, init))(globalThis.fetch)
		);
		expect(await runBackfill()).toEqual([]);
		expect(requests).toEqual([]);
	});
});
