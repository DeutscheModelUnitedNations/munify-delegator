/**
 * Where Logto's Account Center is: `PUBLIC_OIDC_ACCOUNT_URL` when set, otherwise next to the OIDC
 * endpoints. `PUBLIC_OIDC_AUTHORITY` may be the issuer (`https://logto.example/oidc`) or its
 * discovery document (`…/oidc/.well-known/openid-configuration`, see `discoveryUrl`); both lead to
 * `https://logto.example/account`. Never ends in a slash.
 */
export function accountCenterUrl({
	accountUrl,
	authority
}: {
	accountUrl: string | undefined;
	authority: string;
}) {
	if (accountUrl) return accountUrl.replace(/\/+$/, '');
	const url = new URL(authority);
	const issuerPath = url.pathname.replace(/\/\.well-known\/.*$/, '').replace(/\/+$/, '');
	url.pathname = `${issuerPath.replace(/\/oidc$/, '')}/account`;
	url.search = '';
	url.hash = '';
	return url.href;
}
