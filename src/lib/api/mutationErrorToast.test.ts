import { Client, CombinedError, type Exchange, gql } from '@urql/core';
import { GraphQLError } from 'graphql';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { filter, fromValue, mergeMap, pipe } from 'wonka';

const toastError = vi.hoisted(() => vi.fn());
vi.mock('svelte-sonner', () => ({ toast: { error: toastError } }));
vi.mock('$app/env', () => ({ browser: true }));

const { isSurfacedRefusal, mutationErrorToastExchange } = await import('./mutationErrorToast');
const { errorToastMessage, markErrorShown } = await import('#lib/utils/toast');

const refusal = (code: string) =>
	new CombinedError({
		graphQLErrors: [
			new GraphQLError('Die Person hat bereits eine Rolle.', { extensions: { code } })
		]
	});

/** Answers every operation with `error`, as the API would. */
const answering =
	(error: CombinedError): Exchange =>
	() =>
	(operations) =>
		pipe(
			operations,
			filter((operation) => operation.kind !== 'teardown'),
			mergeMap((operation) =>
				fromValue({ operation, error, data: undefined, stale: false, hasNext: false })
			)
		);

const clientAnswering = (error: CombinedError) =>
	new Client({ url: '/api/graphql', exchanges: [mutationErrorToastExchange, answering(error)] });

const mutate = (client: Client) =>
	client
		.mutation(
			gql`
				mutation {
					doIt
				}
			`,
			{}
		)
		.toPromise()
		.then((r) => {
			if (r.error) throw r.error;
			return r.data;
		});

const query = (client: Client) =>
	client
		.query(
			gql`
				{
					thing
				}
			`,
			{}
		)
		.toPromise();

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
	vi.useRealTimers();
	toastError.mockReset();
});

describe('mutationErrorToastExchange', () => {
	it('toasts a refused mutation nobody handles, with the message the API worded', async () => {
		await mutate(clientAnswering(refusal('CONFLICT'))).catch(() => undefined);
		vi.runAllTimers();
		expect(toastError).toHaveBeenCalledExactlyOnceWith('Die Person hat bereits eine Rolle.');
	});

	it('leaves a failure its caller already toasted alone', async () => {
		await mutate(clientAnswering(refusal('CONFLICT'))).catch((error) =>
			toastError(errorToastMessage(error))
		);
		vi.runAllTimers();
		expect(toastError).toHaveBeenCalledOnce();
	});

	it('leaves a failure its caller marked as shown alone', async () => {
		await mutate(clientAnswering(refusal('CONFLICT'))).catch(markErrorShown);
		vi.runAllTimers();
		expect(toastError).not.toHaveBeenCalled();
	});

	it('leaves a missing sign-in to the login redirect, and queries to their pages', async () => {
		await mutate(clientAnswering(refusal('UNAUTHENTICATED'))).catch(() => undefined);
		await query(clientAnswering(refusal('CONFLICT')));
		vi.runAllTimers();
		expect(toastError).not.toHaveBeenCalled();
	});
});

describe('isSurfacedRefusal', () => {
	const caught = (client: Client) => mutate(client).catch((error: unknown) => error);

	it('takes a coded refusal of a mutation, which the person was shown', async () => {
		expect(isSurfacedRefusal(await caught(clientAnswering(refusal('CONFLICT'))))).toBe(true);
	});

	it('keeps failures without a code, and errors that never went through a mutation', async () => {
		const broken = new CombinedError({ graphQLErrors: [new GraphQLError('relation "x"')] });
		expect(isSurfacedRefusal(await caught(clientAnswering(broken)))).toBe(false);
		expect(isSurfacedRefusal(refusal('CONFLICT'))).toBe(false);
		expect(isSurfacedRefusal(new Error('boom'))).toBe(false);
	});
});
