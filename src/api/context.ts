import type { RequestEvent } from '@sveltejs/kit';
import type { OIDCSession } from '@m1212e/sveltekit-oidc';
import { OIDC_ROLE_CLAIM, OIDC_ROLE_MAP } from '$app/env/private';
import { LINK_ROLE, type OidcRole } from './services/oidc/oidcRoles';
import { appRolesOf, roleNamesInClaims } from './services/oidc/roleClaims';
import { userInfoClaims } from './services/oidc/userInfoClaims';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';
import { createCallerFactsCache } from '#api/services/authHelper/callerFactsCache';

/**
 * The system roles a session grants: the role names in the claim `OIDC_ROLE_CLAIM` names, in the
 * access token, the ID token or the userinfo answer (`userInfoHandle` in `#api/services/oidc/OIDC`), mapped
 * through `OIDC_ROLE_MAP`.
 */
export function rolesOfSession(session: OIDCSession | undefined): OidcRole[] {
	if (!OIDC_ROLE_CLAIM || !session) return [];
	const sources = [session.accessTokenClaims, session.idTokenClaims, userInfoClaims.of(session)];
	return appRolesOf({
		names: roleNamesInClaims({ sources, path: OIDC_ROLE_CLAIM }),
		roleMap: OIDC_ROLE_MAP
	});
}

/**
 * The system roles of whoever the request acts as. While impersonating that is only the roles both
 * the impersonated user and the impersonator hold: impersonating someone must never grant a role
 * the impersonator does not have, and never keep one the impersonated user does not have.
 */
export function effectiveRoles(session: OIDCSession | undefined): OidcRole[] {
	const roles = rolesOfSession(session);
	if (!session?.impersonator) return roles;
	const impersonatorRoles = rolesOfSession(session.impersonator);
	return roles.filter((role) => impersonatorRoles.includes(role));
}

/**
 * Who the request acts as. While impersonating, the exchanged token may carry little more than
 * `sub`; the identity the app shows comes from the impersonated user's row, which the
 * impersonation handle loaded into `locals.impersonatedIdentity`.
 */
export function sessionUser({
	locals,
	OIDCRoleNames
}: {
	locals: RequestEvent['locals'];
	OIDCRoleNames: OidcRole[];
}) {
	const session = locals.oidc;
	if (!session) return undefined;
	const identity = session.impersonator ? locals.impersonatedIdentity : undefined;
	return {
		...session.user,
		...identity,
		sub: session.user.sub,
		email: identity?.email ?? session.user.email ?? undefined,
		OIDCRoleNames,
		hasRole: (role: OidcRole) => OIDCRoleNames.includes(role)
	};
}

/** The tokens' claims, which carry provider-specific ones the library's parsed user does not model. */
export function sessionClaims(session: OIDCSession | undefined): Record<string, unknown> {
	return {
		...session?.idTokenClaims,
		...session?.accessTokenClaims
	};
}

/**
 * A user known only by id, without any system role: the account an AI assistant acts with over
 * MCP (`locals.mcp`, an admin included: `isTeamMemberOf` gives an admin every team role in the
 * conference of the tool call, and nothing beyond it), or the owner of a calendar subscription
 * link (`locals.calendarFeedUserId`).
 */
function roleLessUser(userId: string): ReturnType<typeof sessionUser> {
	const OIDCRoleNames: OidcRole[] = [];
	return {
		sub: userId,
		email: undefined,
		OIDCRoleNames,
		hasRole: () => false
	};
}

/**
 * Who a request acts as: the signed-in session's user, or for an AI assistant's request over MCP
 * (`locals.mcp`) the account it acts with, without any system role and with the conference its
 * tool call is about (`mcp`), or for a calendar app fetching a subscription link the link's owner,
 * also without any system role.
 */
export function requestIdentity(locals: RequestEvent['locals']) {
	if (locals.calendarFeedUserId) {
		const OIDCRoleNames: OidcRole[] = [];
		return {
			session: undefined,
			OIDCRoleNames,
			user: roleLessUser(locals.calendarFeedUserId),
			mcp: undefined,
			kiosk: undefined
		};
	}
	const kiosk = locals.kiosk;
	if (kiosk) {
		// A device in kiosk mode acts as the person it was handed to, and only while the session
		// runs: never as the team member signed in on it, without any system role.
		const OIDCRoleNames: OidcRole[] = [];
		return {
			session: undefined,
			OIDCRoleNames,
			user: kiosk.state === 'OPEN' ? roleLessUser(kiosk.userId) : undefined,
			mcp: undefined,
			kiosk
		};
	}
	const mcp = locals.mcp;
	if (mcp) {
		const OIDCRoleNames: OidcRole[] = [];
		return {
			session: undefined,
			OIDCRoleNames,
			user: roleLessUser(mcp.userId),
			mcp: { isAdmin: mcp.isAdmin, conferenceId: mcp.conferenceId },
			kiosk: undefined
		};
	}
	// the link role comes from the linked CHASE's token (`linkHandle`), never from a session
	const OIDCRoleNames: OidcRole[] = [
		...effectiveRoles(locals.oidc).filter((role) => role !== LINK_ROLE),
		...(locals.linkCaller ? [LINK_ROLE] : [])
	];
	return {
		session: locals.oidc,
		OIDCRoleNames,
		user: sessionUser({ locals, OIDCRoleNames }),
		mcp: undefined,
		kiosk: undefined
	};
}

export function context(req: RequestEvent) {
	const { session, OIDCRoleNames, user, mcp, kiosk } = requestIdentity(req.locals);
	const claims = sessionClaims(session);

	return {
		oidc: {
			user,
			claims,
			/** The signed in user's own identity while they impersonate `user`, else undefined. */
			impersonator: session?.impersonator?.user
		},
		/**
		 * Set when an AI assistant asks through the MCP server: every team and participant rule then
		 * reaches only `conferenceId`, the conference the tool call is about, and only while it has
		 * switched MCP on (`isTeamMemberOf`). `isAdmin` stands for the system admin role, which
		 * grants nothing beyond that conference there.
		 */
		mcp,
		/**
		 * Set for a device in kiosk mode (`docs/architecture/documents.md`, "Kiosk mode"): the request
		 * acts as the person it was handed to (`oidc.user`, only while the session runs), limited to
		 * the fields their documents need (`kioskFieldGuard`).
		 */
		kiosk,
		/** What the rules know about the caller, loaded once per root field (`callerFacts`). */
		callerFactsCache: createCallerFactsCache(),
		/**
		 * A function, read only by the resolvers that need it: SvelteKit 3 throws on `event.url`
		 * inside a remote query, which is how SSR runs the schema (`graphql.remote.ts`), and rumble
		 * spreads this object, so a getter would be read anyway. The resolvers calling it are
		 * mutations and browser-only queries, which arrive over `/api/graphql`. Not named `url`:
		 * envelop assigns the context onto the request event, whose `url` is read-only.
		 */
		requestUrl: () => req.url,
		event: req,
		mustBeLoggedIn: () => {
			if (!user) {
				throw apiError({ code: 'UNAUTHENTICATED', message: m.mustBeLoggedIn() });
			}
			return user;
		},
		hasRole: (role: OidcRole) => OIDCRoleNames.includes(role)
	};
}

export type Context = ReturnType<typeof context>;
