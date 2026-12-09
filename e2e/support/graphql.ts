import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** One error of a GraphQL answer; coded errors carry `extensions.code`. */
type GraphQLError = {
	message: string;
	path?: (string | number)[];
	extensions?: { code?: string; [key: string]: unknown };
};

/** What `/api/graphql` answers. */
export type GraphQLResult<T = Record<string, unknown>> = {
	data?: T | null;
	errors?: GraphQLError[];
};

type GraphQLRequest = {
	query: string;
	variables?: Record<string, unknown>;
	/** Sent as `x-locale`, the language API messages are in; left out, the API's default. */
	locale?: 'de' | 'en';
	headers?: Record<string, string>;
} & ({ page: Page; request?: never } | { request: APIRequestContext; page?: never });

/** Runs a query or mutation against `/api/graphql` as whoever the page (or request context) is signed in as. */
export async function graphql<T = Record<string, unknown>>({
	query,
	variables,
	locale,
	headers,
	...caller
}: GraphQLRequest): Promise<GraphQLResult<T>> {
	const request = caller.page ? caller.page.request : caller.request;
	const res = await request.post('/api/graphql', {
		headers: { ...(locale ? { 'x-locale': locale } : {}), ...headers },
		data: { query, variables }
	});
	return res.json();
}

/** Like `graphql`, but fails the test on any error and answers the data. */
export async function graphqlData<T = Record<string, unknown>>(request: GraphQLRequest) {
	const result = await graphql<T>(request);
	expect(result.errors, JSON.stringify({ query: request.query, result })).toBeUndefined();
	if (!result.data) throw new Error(`no data for ${request.query}`);
	return result.data;
}
