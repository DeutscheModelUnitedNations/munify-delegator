import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';
import { createServerSource } from '#lib/components/dataGrid/serverSource';
import { toTeamMemberRow, type TeamMemberRow } from './teamMemberRows';

/**
 * The team members of the ids given, in that order: fetched live, built by the reader wherever it
 * is called (in a `$derived`, where that is tracked). Functions are asked for under each member: a
 * list answers at most 1000 rows, which a page's functions together could pass, one member's not.
 * Giving or taking a function announces its member, so the rows follow.
 */
async function rowsFor(ids: string[]): Promise<() => TeamMemberRow[]> {
	if (ids.length === 0) return () => [];
	const members = await client.subscribe.teamMembers({
		__args: { where: { id: { in: ids } } },
		role: true,
		createdAt: true,
		user: {
			id: true,
			givenName: true,
			familyName: true,
			email: true,
			birthday: true,
			phone: true,
			street: true,
			zip: true,
			city: true,
			country: true,
			gender: true,
			foodPreference: true
		},
		functions: {
			__args: { limit: LIST_LIMITS.details },
			kind: true,
			committeeId: true,
			roleId: true
		}
	});
	return () => {
		const byId = new Map(
			members.map((member) => [member.id, toTeamMemberRow({ member, functions: member.functions })])
		);
		return ids.flatMap((id) => {
			const row = byId.get(id);
			return row ? [row] : [];
		});
	};
}

/**
 * The conference's team members and their functions, as a text that changes when one joins or
 * leaves, or gets or loses a function (the function columns filter and sort by them). Functions
 * are asked for under each member, so no list cap cuts them off.
 */
async function memberChanges(conferenceId: string): Promise<() => string> {
	const members = await client.subscribe.teamMembers({
		// newest first: a list answers at most 1000 rows, and a new one has to be among them
		__args: {
			where: { conferenceId: { eq: conferenceId } },
			orderBy: { createdAt: 'desc', id: 'desc' }
		},
		functions: { __args: { limit: LIST_LIMITS.details }, kind: true }
	});
	// how many, and the newest: any row added or removed changes one of them; a function given or
	// taken away changes the list of function ids
	return () =>
		`${members.length}:${members[0]?.id ?? ''}:${members
			.flatMap((member) => member.functions.map((fn) => fn.id))
			.sort()
			.join(',')}`;
}

/** The team table's rows: the API's table engine picks and orders the members. */
export function teamMembersSource(conferenceId: string) {
	return createServerSource<TeamMemberRow>({
		table: 'teamMembers',
		conferenceId,
		rowsFor: ({ ids }) => rowsFor(ids),
		changes: () => memberChanges(conferenceId)
	});
}
