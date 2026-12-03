import type { ColumnMeta } from '../columnTypes';
import { TEAM_ROLES } from './participants';

/**
 * The team members table's columns as the API and the page share them (see `participants.ts`).
 *
 * Besides these, the table has a column per function a conference hands out (`teamFunctionColumns`):
 * whether someone is a trusted person, their function in each committee and whether they look after
 * each custom role. Those depend on the conference's committees and roles, so the API and the page
 * build them from the same lists.
 */
export const TEAM_MEMBERS_COLUMNS = [
	{ id: 'family_name', type: 'text', groupable: false },
	{ id: 'given_name', type: 'text', groupable: false },
	{ id: 'email', type: 'text', groupable: false },
	{ id: 'phone', type: 'text', groupable: false },
	{ id: 'role', type: 'enum', options: TEAM_ROLES },
	{ id: 'profileComplete', type: 'boolean' },
	{ id: 'joinedAt', type: 'date' },
	/** Every function the member holds (`functionKey`); the options are the conference's */
	{ id: 'functions', type: 'multiEnum', options: [], sortByCount: true },
	{ id: 'trustedPerson', type: 'boolean' }
] as const satisfies readonly ColumnMeta[];

/**
 * The key a saved view switches every function column on or off by at once (`StateColumn`'s
 * `visibilityGroup`): the columns differ between conferences, the key does not, so a view shared
 * across conferences can show them.
 */
export const TEAM_FUNCTION_COLUMNS = '@teamFunctions';

/** What someone does in one committee, in the order a committee column sorts by. */
export const COMMITTEE_FUNCTIONS = ['CHAIR', 'CHAIR_CONSULTANT', 'CONSULTANT'] as const;
export type CommitteeFunction = (typeof COMMITTEE_FUNCTIONS)[number];

/** A function as the `functions` column names it. */
export type FunctionKey = string;

export const TRUSTED_PERSON_KEY = 'TRUSTED_PERSON';

/** The key of a function: `TRUSTED_PERSON`, `CHAIR:<committee>`, `CONSULTANT:<committee>`, `ROLE_SUPPORT:<role>`. */
export function functionKey({
	kind,
	committeeId,
	roleId
}: {
	kind: string;
	committeeId?: string | null;
	roleId?: string | null;
}): FunctionKey {
	if (kind === 'ROLE_SUPPORT') return `ROLE_SUPPORT:${roleId ?? ''}`;
	if (kind === 'CHAIR' || kind === 'CONSULTANT') return `${kind}:${committeeId ?? ''}`;
	return kind;
}

/** The id of the column of a committee's functions. */
export const committeeColumnId = (committeeId: string) => `committee:${committeeId}`;

/** The id of the column of looking after a custom role. */
export const roleSupportColumnId = (roleId: string) => `roleSupport:${roleId}`;

/** What someone holding the functions `keys` does in the committee. */
export function committeeFunctionOf({
	keys,
	committeeId
}: {
	keys: readonly FunctionKey[];
	committeeId: string;
}): CommitteeFunction | null {
	const chair = keys.includes(functionKey({ kind: 'CHAIR', committeeId }));
	const consultant = keys.includes(functionKey({ kind: 'CONSULTANT', committeeId }));
	if (chair && consultant) return 'CHAIR_CONSULTANT';
	if (chair) return 'CHAIR';
	return consultant ? 'CONSULTANT' : null;
}

/** The committees and custom roles the function columns are built from, in their order. */
export interface FunctionTargets {
	committees: readonly { id: string }[];
	roles: readonly { id: string }[];
}

/** Every function the conference hands out, in the order the `functions` column lists them. */
export function functionKeysOf({ committees, roles }: FunctionTargets): FunctionKey[] {
	return [
		TRUSTED_PERSON_KEY,
		...committees.flatMap(({ id: committeeId }) => [
			functionKey({ kind: 'CHAIR', committeeId }),
			functionKey({ kind: 'CONSULTANT', committeeId })
		]),
		...roles.map(({ id: roleId }) => functionKey({ kind: 'ROLE_SUPPORT', roleId }))
	];
}

/**
 * The function columns of a conference: the `functions` column with the conference's options, the
 * trusted person, a column per committee and one per custom role.
 */
function teamFunctionColumns(targets: FunctionTargets): ColumnMeta[] {
	return [
		{ id: 'functions', type: 'multiEnum', options: functionKeysOf(targets), sortByCount: true },
		{ id: 'trustedPerson', type: 'boolean' },
		...targets.committees.map((committee): ColumnMeta => ({
			id: committeeColumnId(committee.id),
			type: 'enum',
			options: COMMITTEE_FUNCTIONS
		})),
		...targets.roles.map((role): ColumnMeta => ({
			id: roleSupportColumnId(role.id),
			type: 'boolean'
		}))
	];
}

/** The columns of a conference's team table: the shared ones, with the function columns in. */
export function teamMembersColumnsOf(targets: FunctionTargets): ColumnMeta[] {
	const functionColumns = teamFunctionColumns(targets);
	const replaced = new Map(functionColumns.map((column) => [column.id, column]));
	const shared = TEAM_MEMBERS_COLUMNS.map(
		(column): ColumnMeta => replaced.get(column.id) ?? column
	);
	const sharedIds = new Set(shared.map((column) => column.id));
	return [...shared, ...functionColumns.filter((column) => !sharedIds.has(column.id))];
}
