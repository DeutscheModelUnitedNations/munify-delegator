import { client } from '#lib/api/rumbleClient/client';
import { createServerSource } from '#lib/components/dataGrid/serverSource';
import { functionsByMember, toTeamMemberRow, type TeamMemberRow } from './teamMemberRows';

/**
 * The team members of the ids given, in that order: fetched live, built by the reader wherever it
 * is called (in a `$derived`, where that is tracked).
 */
async function rowsFor(ids: string[]): Promise<() => TeamMemberRow[]> {
	if (ids.length === 0) return () => [];
	const [members, functions] = await Promise.all([
		client.liveQuery.teamMembers({
			__args: { where: { id: { in: ids } } },
			id: true,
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
			}
		}),
		client.liveQuery.teamFunctions({
			__args: { where: { teamMemberId: { in: ids } } },
			teamMemberId: true,
			kind: true,
			committeeId: true,
			roleId: true
		})
	]);
	return () => {
		const held = functionsByMember(functions);
		const byId = new Map(
			members.map((member) => [
				member.id,
				toTeamMemberRow({ member, functions: held.get(member.id) ?? [] })
			])
		);
		return ids.flatMap((id) => {
			const row = byId.get(id);
			return row ? [row] : [];
		});
	};
}

/**
 * The conference's team members and their functions, as a text that changes when one joins or
 * leaves, or gets or loses a function (the function columns filter and sort by them).
 */
async function memberChanges(conferenceId: string): Promise<() => string> {
	const [members, functions] = await Promise.all([
		client.liveQuery.teamMembers({
			// newest first: a list answers at most 1000 rows, and a new one has to be among them
			__args: {
				where: { conferenceId: { eq: conferenceId } },
				orderBy: { createdAt: 'desc', id: 'desc' }
			},
			id: true
		}),
		client.liveQuery.teamFunctions({
			__args: { where: { teamMember: { conferenceId: { eq: conferenceId } } } },
			teamMemberId: true
		})
	]);
	// how many, and the newest: any row added or removed changes one of them; a function given or
	// taken away changes the list of function ids
	return () =>
		`${members.length}:${members[0]?.id ?? ''}:${functions
			.map((fn) => fn.id)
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
