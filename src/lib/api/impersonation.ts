import { resolve } from '$app/paths';
import { client } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import { genericPromiseToastMessages } from '#lib/utils/toast';
import { toast } from 'svelte-sonner';
import { logger } from '#lib/logger';
import { isCodedApiError } from '#lib/api/errorCodes';

type Navigation = Pick<Location, 'assign' | 'pathname' | 'search' | 'hash'>;

/**
 * A scalar mutation answer as the string it is. The generated client types scalar answers as
 * `Subscribeable`, while the awaited promise holds the bare value (rumble resolves scalars as they
 * come), so narrow rather than cast.
 */
function stringOrNull(value: unknown): string | null {
	return typeof value === 'string' && value !== '' ? value : null;
}

/**
 * Loads `path` as a new page, after the session switched to or from an impersonated user. Not a
 * client-side navigation: the page still open would query again as the new user, who may not read
 * what it shows (a conference only the impersonator's team sees answered NOT_FOUND).
 */
function loadAfresh({
	path,
	location = window.location
}: {
	path: string;
	location?: Pick<Location, 'assign'>;
}) {
	location.assign(path);
}

/**
 * Where to go once an impersonation started: the overview of the conference the API answered (the
 * one the impersonation was started in, if the target takes part in it), else the dashboard.
 */
export function impersonationLanding(conferenceId: string | null) {
	return conferenceId ? resolve(`dashboard/${conferenceId}`) : resolve('dashboard');
}

/**
 * Where to go once an impersonation stopped: the page it was started from, as the API remembered
 * it, else the dashboard.
 */
export function impersonationReturn(path: string | null) {
	return path ?? resolve('dashboard');
}

/**
 * Starts impersonating `targetUserId` and loads the page they land on (`impersonationLanding`).
 * The current page is sent along, so that stopping returns here. Failures are reported through a
 * toast rather than thrown, so callers only need to track their own loading state.
 */
export async function startImpersonation(
	targetUserId: string,
	location: Navigation = window.location
) {
	try {
		const returnTo = location.pathname + location.search + location.hash;
		const promise = Promise.resolve(
			client.mutate.startImpersonation({ __args: { targetUserId, returnTo } })
		);
		toast.promise(promise, genericPromiseToastMessages);
		const conferenceId = await promise;
		loadAfresh({ path: impersonationLanding(stringOrNull(conferenceId)), location });
	} catch (error) {
		// a refusal (the person may not be impersonated) is expected; anything else is a fault
		if (isCodedApiError(error)) logger.warn('Starting an impersonation was refused', error);
		else logger.error('Failed to start impersonation', error);
		toast.error(m.impersonationFailed());
	}
}

/**
 * Stops the impersonation and loads the page it was started from (`impersonationReturn`). Throws
 * when the API refuses, after a toast said so.
 */
export async function stopImpersonation(location: Pick<Location, 'assign'> = window.location) {
	const promise = Promise.resolve(client.mutate.stopImpersonation());
	toast.promise(promise, genericPromiseToastMessages);
	const path = await promise;
	loadAfresh({ path: impersonationReturn(stringOrNull(path)), location });
}
