import { sql, type SQL } from 'drizzle-orm';
import { db } from '#api/db/db';
import type { ColumnMeta } from '#lib/dataGrid/columnTypes';
import {
	functionKey,
	TEAM_MEMBERS_COLUMNS,
	teamMembersColumnsOf,
	TRUSTED_PERSON_KEY
} from '#lib/dataGrid/tables/teamMembers';
import { col, wordsIn, type DataTableSource, type SourceArgs } from '../source';
import { selectColumns } from './selectColumns';

/**
 * The conference's team: one row per team member. A profile is complete with everything the
 * conference asks of its team on paper: birthday, phone, address, gender and food preference.
 * Only team admins open the table, who read all of it.
 *
 * The functions a member holds (`team_function`) are their keys (`functionKey`) in `fn.keys`; the
 * function columns - one per committee and custom role of the conference - read them from there.
 */
const filled = (expr: SQL) => sql`coalesce(btrim(${expr}), '') <> ''`;

const VALUES: Record<string, SQL> = {
	family_name: sql`u.family_name`,
	given_name: sql`u.given_name`,
	email: sql`u.email`,
	phone: sql`u.phone`,
	role: sql`tm.role::text`,
	profileComplete: sql`(u.birthday is not null and ${filled(sql`u.phone`)} and ${filled(sql`u.street`)}
		and ${filled(sql`u.zip`)} and ${filled(sql`u.city`)} and ${filled(sql`u.country`)}
		and u.gender is not null and u.food_preference is not null)`,
	joinedAt: sql`tm.created_at`,
	functions: sql`fn.keys`,
	trustedPerson: sql`(${TRUSTED_PERSON_KEY} = any(fn.keys))`
};

const COMMITTEE_COLUMN = /^committee:(.+)$/;
const ROLE_COLUMN = /^roleSupport:(.+)$/;

const holds = (key: string) => sql`(${key} = any(fn.keys))`;

/** The value of a column; the function columns are read from the member's function keys. */
function valueOf(id: string): SQL {
	if (Object.hasOwn(VALUES, id)) return VALUES[id];
	const committeeId = COMMITTEE_COLUMN.exec(id)?.[1];
	if (committeeId) {
		const chair = holds(functionKey({ kind: 'CHAIR', committeeId }));
		const consultant = holds(functionKey({ kind: 'CONSULTANT', committeeId }));
		return sql`(case when ${chair} and ${consultant} then 'CHAIR_CONSULTANT'
			when ${chair} then 'CHAIR' when ${consultant} then 'CONSULTANT' end)`;
	}
	const roleId = ROLE_COLUMN.exec(id)?.[1];
	if (roleId) return holds(functionKey({ kind: 'ROLE_SUPPORT', roleId }));
	return sql`null`;
}

function rows(args: SourceArgs) {
	return sql`
		select tm.id as id, ${selectColumns({ columns: args.columns, valueOf })}
		from team_member tm
		join "user" u on u.id = tm.user_id
		cross join lateral (
			select coalesce(array_agg(case
				when f.kind = 'ROLE_SUPPORT' then 'ROLE_SUPPORT:' || f.role_id
				when f.kind in ('CHAIR', 'CONSULTANT') then f.kind::text || ':' || f.committee_id
				else f.kind::text end order by f.created_at), '{}'::text[]) as keys
			from team_function f
			where f.team_member_id = tm.id
		) fn
		where tm.conference_id = ${args.conferenceId}
	`;
}

/** The conference's committees and custom roles, in the order their columns show. */
async function columnsIn(conferenceId: string): Promise<readonly ColumnMeta[]> {
	const [committees, roles] = await Promise.all([
		db.query.committee.findMany({
			where: { conferenceId },
			columns: { id: true },
			orderBy: { abbreviation: 'asc', id: 'asc' }
		}),
		db.query.conferenceRole.findMany({
			where: { conferenceId, kind: 'CUSTOM' },
			columns: { id: true },
			orderBy: { name: 'asc', id: 'asc' }
		})
	]);
	return teamMembersColumnsOf({ committees, roles });
}

export const teamMembersSource: DataTableSource = {
	key: 'teamMembers',
	columns: TEAM_MEMBERS_COLUMNS,
	columnsIn,
	rows,
	search: (term) => wordsIn({ term, exprs: [col('given_name'), col('family_name'), col('email')] }),
	tieBreak: [{ id: 'joinedAt', desc: false }]
};
