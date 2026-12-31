/** The identity an OIDC session carries, as every object describing a signed-in person has it. */
export const oidcIdentityFields = {
	sub: 'String',
	email: 'String',
	preferred_username: { type: 'String', nullable: true },
	family_name: { type: 'String', nullable: true },
	given_name: { type: 'String', nullable: true }
} as const;
