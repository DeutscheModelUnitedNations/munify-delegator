import { routeHelp } from '#lib/docs/routeHelp';
import { mayOpenTeamRoute, teamRouteGroupTitle, type TeamRoute } from '#lib/data/teamRoutes';
import { hasAnyRole, type TeamAccess } from '#lib/helpers/teamAccess';
import { PAPER_ROLES } from '#lib/helpers/teamRoles';
import { matchWeight, searchTerms } from './manual';

/**
 * `find_page`: where in a conference's team area something is done, from the registry the
 * navigation, the command palette and the route guard read (`#lib/data/teamRoutes`), with the
 * manual section each page's help button opens (`#lib/docs/routeHelp`). Pure but for the
 * registry's translated titles, which follow the locale the caller runs it in.
 */

/** A team page as an assistant reads it, before it is given its links. */
export interface TeamPageEntry {
	page: string;
	title: string;
	description: string | undefined;
	/** The navigation section it is in. */
	section: string;
	/** Relative to the conference's dashboard, e.g. `team/payments`. */
	path: string;
	/** Whether the caller may open it; undefined when no conference was named. */
	mayOpen: boolean | undefined;
	/** The manual page and section its help button opens, e.g. `user-manual/team/formalities#payments`. */
	manual: string | undefined;
	/** The words it is found by: title, description, the palette's keywords. */
	words: { title: string[]; keywords: string[]; description: string[] };
}

/** A team member's view of the paper hub: reviewers and the roles that review open it. */
function mayOpenFor({ route, access }: { route: TeamRoute; access: TeamAccess }) {
	return mayOpenTeamRoute({
		route,
		access: { ...access, canSeePaperHub: hasAnyRole({ access, roles: PAPER_ROLES }) }
	});
}

/**
 * Where the manual explains a page for the team, where that is not what its help button opens:
 * the paper hub's button serves participants too and opens their page.
 */
const TEAM_MANUAL: Partial<Record<string, string>> = { paperHub: 'user-manual/team/paper-hub' };

/** The manual section that explains a route to the team: its help button's, as a rule. */
function manualOf(route: TeamRoute) {
	const help: Partial<Record<string, { docs: string }>> = routeHelp;
	return (
		TEAM_MANUAL[route.id] ?? help[`/(authenticated)/dashboard/[conferenceId]/${route.path}`]?.docs
	);
}

/** Every team page as an assistant reads it; `access` decides `mayOpen` when given. */
export function teamPageEntries({
	routes,
	access
}: {
	routes: readonly TeamRoute[];
	access: TeamAccess | undefined;
}): TeamPageEntry[] {
	return routes.map((route) => {
		const title = route.title();
		const description = route.description?.();
		return {
			page: route.id,
			title,
			description,
			section: teamRouteGroupTitle[route.group](),
			path: route.path,
			mayOpen: access ? mayOpenFor({ route, access }) : undefined,
			manual: manualOf(route),
			words: {
				title: searchTerms(title),
				keywords: route.keywords.flatMap(searchTerms),
				description: searchTerms(description ?? '')
			}
		};
	});
}

const FIELD_WEIGHTS = { title: 3, keywords: 2, description: 1 } as const;

/** How well a page's words match the query: per query word the best of its fields' matches. */
function pageScore({ entry, query }: { entry: TeamPageEntry; query: string[] }) {
	let score = 0;
	let matched = 0;
	for (const term of query) {
		let best = 0;
		for (const field of ['title', 'keywords', 'description'] as const) {
			for (const word of entry.words[field]) {
				best = Math.max(best, FIELD_WEIGHTS[field] * matchWeight({ query: term, word }));
			}
		}
		if (best > 0) matched += 1;
		score += best;
	}
	return score * (matched / Math.max(query.length, 1)) ** 2;
}

/**
 * The team pages matching `query`, best first; every page in navigation order without one.
 * Pages the caller may open rank before those they may not at the same score.
 */
export function findTeamPages({
	entries,
	query,
	limit
}: {
	entries: TeamPageEntry[];
	query: string | undefined;
	limit: number;
}) {
	const terms = [...new Set(searchTerms(query ?? ''))];
	if (terms.length === 0) return entries;
	return entries
		.map((entry) => ({ entry, score: pageScore({ entry, query: terms }) }))
		.filter(({ score }) => score > 0)
		.sort((a, b) => b.score - a.score || Number(b.entry.mayOpen) - Number(a.entry.mayOpen))
		.slice(0, limit)
		.map(({ entry }) => entry);
}

/** Where a page and its manual section are, in the reader's locale. */
export interface TeamPageLocation {
	origin: string;
	/** A path made local to the reader's locale (`localizeHref`). */
	localize: (path: string) => string;
}

/** A page as `find_page` answers it: its URL in the conference (when named) and its manual section. */
export function teamPageAnswer({
	entry,
	conferenceId,
	location
}: {
	entry: TeamPageEntry;
	conferenceId: string | undefined;
	location: TeamPageLocation;
}) {
	const manualPage = entry.manual?.split('#')[0];
	return {
		page: entry.page,
		title: entry.title,
		description: entry.description,
		section: entry.section,
		/** Relative to `/dashboard/<conferenceId>/`. */
		path: entry.path,
		url: conferenceId
			? new URL(
					location.localize(`/dashboard/${conferenceId}/${entry.path}`),
					location.origin
				).toString()
			: undefined,
		mayOpen: entry.mayOpen,
		manual: entry.manual
			? {
					page: manualPage,
					section: entry.manual.split('#')[1],
					url: new URL(location.localize(`/docs/${entry.manual}`), location.origin).toString()
				}
			: undefined
	};
}
