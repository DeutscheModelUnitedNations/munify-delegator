import { queryField, enumType, objectType } from '#api/rumble';
import { OIDC } from '#api/services/oidc/OIDC';
import { oidcRoles } from '#api/services/oidc/oidcRoles';
import { offlineUserOf } from './authService';
import { oidcIdentityFields } from './oidcIdentityFields';

const OIDCRolesEnum = enumType('OIDCRolesEnum', { values: oidcRoles });

const OfflineUserSsoIdentity = objectType('OfflineUserSsoIdentity', {
	fields: { issuer: 'String', identityId: 'String' }
});

const OfflineUser = objectType('OfflineUser', {
	fields: {
		...oidcIdentityFields,
		locale: { type: 'String', nullable: true },
		phone: { type: 'String', nullable: true },
		hasPassword: { type: 'Boolean', nullable: true },
		mfaVerificationFactors: { type: ['String'], nullable: true },
		ssoIdentities: { type: [OfflineUserSsoIdentity], nullable: true },
		socialIdentities: { type: ['String'], nullable: true }
	}
});

const OfflineUserRefresh = objectType('OfflineUserRefresh', {
	fields: {
		user: {
			type: OfflineUser,
			nullable: true,
			description: 'The signed-in person; null when signed out.'
		}
	}
});

queryField('myOIDCRoles', {
	description: 'The system roles the identity provider grants the caller; empty when signed out.',
	type: [OIDCRolesEnum],
	resolve: ({ context: ctx }) => ctx.oidc.user?.OIDCRoleNames ?? []
});

queryField('logoutUrl', {
	type: 'String',
	description: 'Where to send the browser to end the session at the identity provider.',
	resolve: async ({ context: ctx }) => (await OIDC.getLogoutUrl(ctx.event)).toString()
});

queryField('offlineUserRefresh', {
	description:
		'The session as the client should see it, without a round trip to the identity provider; while impersonating, the impersonated person. Claims that vary by provider are narrowed rather than trusted, so a provider that omits or reshapes one yields null instead of a type error at the boundary.',
	type: OfflineUserRefresh,
	resolve: ({ context: ctx }) => {
		const user = ctx.oidc.user;
		return { user: user ? offlineUserOf({ user, claims: ctx.oidc.claims }) : null };
	}
});
