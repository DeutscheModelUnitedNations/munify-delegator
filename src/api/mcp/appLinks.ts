import { resolve } from '$app/paths';
import { sightingHref } from '#lib/helpers/sightingLink';

/**
 * Links into the app for what the MCP answers name by id. An assistant knows people only as ids;
 * a link lets the user open the person (or the application, the paper) in one click instead of
 * looking the id up. The links carry nothing the id does not: what they show is the app's to
 * decide, with the user's own rights.
 */
export function createAppLinks({ origin, conferenceId }: { origin: string; conferenceId: string }) {
	const absolute = (path: string) => new URL(path, origin).toString();
	return {
		/** A person's card (`team/user/<userId>`), the page the team looks people up on. */
		person: (userId: string) =>
			absolute(
				resolve('/(authenticated)/dashboard/[conferenceId]/team/user/[userId]', {
					conferenceId,
					userId
				})
			),
		/** An application (a delegation or a single participant) in the sighting. */
		application: (applicationId: string) => absolute(sightingHref({ conferenceId, applicationId })),
		/** A paper in the paper hub. */
		paper: (paperId: string) =>
			absolute(
				resolve('/(authenticated)/dashboard/[conferenceId]/paperhub/[paperId]', {
					conferenceId,
					paperId
				})
			),
		/**
		 * A paper's read-only view (`paperhub/view/<paperId>`): the page participants open other
		 * delegations' papers on, so the link to put into feedback that points delegates at a paper.
		 */
		paperView: (paperId: string) =>
			absolute(
				resolve('/(authenticated)/dashboard/[conferenceId]/paperhub/view/[paperId]', {
					conferenceId,
					paperId
				})
			),
		/** The caller's review snippets, where they decide which AI assistants may read. */
		snippets: () =>
			absolute(
				resolve('/(authenticated)/dashboard/[conferenceId]/paperhub/snippets', { conferenceId })
			),
		/** A school's page with its people. */
		school: (schoolId: string) =>
			absolute(
				resolve('/(authenticated)/dashboard/[conferenceId]/team/schools/[schoolId]', {
					conferenceId,
					schoolId
				})
			)
	};
}

export type AppLinks = ReturnType<typeof createAppLinks>;

/** How the server's instructions tell an assistant to link what `graphql_query` answers. */
export const LINK_PATTERNS = [
	'a person: /dashboard/<conferenceId>/team/user/<userId>',
	'a delegation or single participant in the sighting: /dashboard/<conferenceId>/team/assignment/sighting?application=<delegationId or singleParticipantId>',
	'a paper: /dashboard/<conferenceId>/paperhub/<paperId>',
	'a school: /dashboard/<conferenceId>/team/schools/<schoolId>'
];
