import type { TeamroleEnum } from '#lib/api/rumbleClient/client';
import { functionKey, type FunctionKey } from '#lib/dataGrid/tables/teamMembers';

/** A function a member holds, as the table toggles it. */
export interface HeldFunction {
	id: string;
	kind: string;
	committeeId: string | null;
	roleId: string | null;
}

/** A team member as the table shows them. */
export interface TeamMemberRow {
	id: string;
	userId: string;
	role: TeamroleEnum;
	family_name: string;
	given_name: string;
	email: string;
	phone: string | null;
	/** Everything the conference asks of its team on paper is filled in */
	profileComplete: boolean;
	joinedAt: Date;
	/** The functions the member holds, for the switches */
	heldFunctions: HeldFunction[];
	/** The same as keys (`functionKey`), for the function columns' values */
	functions: FunctionKey[];
}

type Maybe<T> = T | null | undefined;

/** A team member as the page fetches them. */
export interface TeamMemberEntry {
	id: string;
	role: TeamroleEnum;
	createdAt: Date | string;
	user: {
		id: string;
		givenName: string;
		familyName: string;
		email: string;
		birthday?: Maybe<Date | string>;
		phone?: Maybe<string>;
		street?: Maybe<string>;
		zip?: Maybe<string>;
		city?: Maybe<string>;
		country?: Maybe<string>;
		gender?: Maybe<string>;
		foodPreference?: Maybe<string>;
	};
}

const filled = (value: Maybe<string | Date>) =>
	value instanceof Date || (typeof value === 'string' && value.trim() !== '');

/**
 * Whether a profile holds everything the conference asks of its team on paper: birthday, phone,
 * address, gender and food preference.
 */
export function isProfileComplete(user: TeamMemberEntry['user']) {
	const { birthday, phone, street, zip, city, country, gender, foodPreference } = user;
	return [birthday, phone, street, zip, city, country, gender, foodPreference].every(filled);
}

/** One table row, with the functions the member holds. */
export function toTeamMemberRow({
	member,
	functions = []
}: {
	member: TeamMemberEntry;
	functions?: readonly HeldFunction[];
}): TeamMemberRow {
	return {
		id: member.id,
		userId: member.user.id,
		role: member.role,
		family_name: member.user.familyName,
		given_name: member.user.givenName,
		email: member.user.email,
		phone: member.user.phone ?? null,
		profileComplete: isProfileComplete(member.user),
		joinedAt: new Date(member.createdAt),
		heldFunctions: [...functions],
		functions: functions.map(functionKey)
	};
}

/** The functions as the API answers them, by the team member holding them. */
export function functionsByMember(
	functions: readonly {
		id: string;
		teamMemberId: string;
		kind: string;
		committeeId?: string | null;
		roleId?: string | null;
	}[]
) {
	const held = new Map<string, HeldFunction[]>();
	for (const { teamMemberId, id, kind, committeeId, roleId } of functions) {
		const entry = { id, kind, committeeId: committeeId ?? null, roleId: roleId ?? null };
		held.set(teamMemberId, [...(held.get(teamMemberId) ?? []), entry]);
	}
	return held;
}
