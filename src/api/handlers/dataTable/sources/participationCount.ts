import { sql, type SQL } from 'drizzle-orm';

/**
 * In how many conferences a person held a seat - as a delegate of a seated delegation or as a
 * seated single participant - with the accounts confirmed to be the same person
 * (`possible_duplicate`, `CONFIRMED`; transitive, so one hop reaches them all), each conference
 * once. Joined as `pc` on `userId` (a column of the outer query), only for the queries that ask
 * for it.
 */
export function participationCountJoin(userId: SQL) {
	return sql`left join (
		with seats as (
			select p.user_id, p.conference_id from delegation_member dm
			join conference_participant p on p.id = dm.conference_participant_id
			join delegation d on d.id = dm.delegation_id
			where d.assigned_role_id is not null
			union
			select p.user_id, p.conference_id from single_participant sp
			join conference_participant p on p.id = sp.conference_participant_id
			where sp.assigned_role_id is not null
		)
		select person.user_id, count(distinct person.conference_id) as n from (
			select seats.user_id, seats.conference_id from seats
			union all
			select pd.user_id, seats.conference_id from possible_duplicate pd
			join seats on seats.user_id = pd.candidate_id
			where pd.status = 'CONFIRMED'
			union all
			select pd.candidate_id, seats.conference_id from possible_duplicate pd
			join seats on seats.user_id = pd.user_id
			where pd.status = 'CONFIRMED'
		) person group by person.user_id
	) pc on pc.user_id = ${userId}`;
}
