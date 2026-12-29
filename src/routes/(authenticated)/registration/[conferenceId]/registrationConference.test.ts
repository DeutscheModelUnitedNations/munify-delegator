import { describe, expect, test, vi } from 'vitest';
import { CombinedError } from '@urql/core';
import { GraphQLError } from 'graphql';
import { isHttpError } from '@sveltejs/kit';
import { m } from '#lib/paraglide/messages';
import { registrationConference } from './registrationConference';

const mocks = vi.hoisted(() => ({ conference: vi.fn() }));
vi.mock('#lib/api/rumbleClient/client', () => ({ client: { query: mocks } }));

const failedWith = (code: string) =>
	new CombinedError({ graphQLErrors: [new GraphQLError('refused', { extensions: { code } })] });

describe('registrationConference', () => {
	test('answers the conference', async () => {
		const conference = { state: 'PARTICIPANT_REGISTRATION', applicationDeadline: new Date() };
		mocks.conference.mockResolvedValueOnce(conference);
		await expect(registrationConference('c1')).resolves.toBe(conference);
		expect(mocks.conference).toHaveBeenCalledWith({
			__args: { id: 'c1' },
			state: true,
			applicationDeadline: true,
			registrationDeadlineGracePeriodMinutes: true
		});
	});

	test('answers a conference that does not exist with a 404 (#779)', async () => {
		mocks.conference.mockRejectedValueOnce(failedWith('NOT_FOUND'));
		const thrown = await registrationConference(' c1').catch((error: unknown) => error);
		expect(isHttpError(thrown, 404)).toBe(true);
		expect(isHttpError(thrown) && thrown.body.message).toBe(m.conferenceNotFound());
	});

	test('leaves any other failure as it is', async () => {
		const failure = failedWith('FORBIDDEN');
		mocks.conference.mockRejectedValueOnce(failure);
		await expect(registrationConference('c1')).rejects.toBe(failure);
	});
});
