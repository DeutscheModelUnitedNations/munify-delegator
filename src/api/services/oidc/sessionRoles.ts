import type { OIDCSession } from '@m1212e/sveltekit-oidc';
import { OIDC_ROLE_CLAIM, OIDC_ROLE_MAP } from '$app/env/private';
import { LINK_ROLE, type OidcRole } from './oidcRoles';
import { appRolesOf, roleNamesInClaims } from './roleClaims';
import { userInfoClaims } from './userInfoClaims';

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
 * The system roles a person holds, as their sign-in shows them: every role but the linked CHASE's,
 * which only a machine's link token grants (`requestIdentity`). Stored on their row at each sign-in
 * (`user.systemRoles`).
 */
export function personalRolesOf(session: OIDCSession): OidcRole[] {
	return rolesOfSession(session).filter((role) => role !== LINK_ROLE);
}
