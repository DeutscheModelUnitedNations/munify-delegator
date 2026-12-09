import { describe, expect, it } from 'vitest';
import { accountCenterUrl } from './accountCenterUrl';

const fromAuthority = (authority: string) => accountCenterUrl({ accountUrl: undefined, authority });

describe('accountCenterUrl', () => {
	it('finds the Account Center next to the issuer', () => {
		expect(fromAuthority('https://idp.example/oidc')).toBe('https://idp.example/account');
		expect(fromAuthority('https://idp.example/oidc/')).toBe('https://idp.example/account');
	});

	it('finds it from the discovery document too', () => {
		expect(fromAuthority('https://idp.example/oidc/.well-known/openid-configuration')).toBe(
			'https://idp.example/account'
		);
	});

	it('keeps a path the provider is served under', () => {
		expect(fromAuthority('https://example.org/logto/oidc/.well-known/openid-configuration')).toBe(
			'https://example.org/logto/account'
		);
	});

	it('appends to an issuer without /oidc', () => {
		expect(fromAuthority('https://idp.example')).toBe('https://idp.example/account');
	});

	it('prefers the configured Account Center URL', () => {
		expect(
			accountCenterUrl({
				accountUrl: 'https://account.example/center/',
				authority: 'https://idp.example/oidc'
			})
		).toBe('https://account.example/center');
	});
});
