import { LIST_LIMITS } from '#lib/api/listLimits';
import { defaults } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';
import { error } from '@sveltejs/kit';
import { client } from '#lib/api/rumbleClient/client';
import { paperEntityName } from '../paperDisplay';
import { newPaperSchema } from './form-schema';
import { pickPaperType } from '#lib/helpers/paperTypes';
import { fetchWritablePaperTypes } from '../writablePaperTypes';
import { editorPaperTypes } from './newPaperOptions';

/**
 * The delegation writing the paper, the agenda items it can be filed against, and the form seeded
 * with both, and the types the conference lets the delegation start here (`types`, empty for none;
 * the type asked for when it is one of them, else the first). `defaults` rather than `superValidate`: the paper is created by a GraphQL mutation in
 * SPA mode, so there is no action to validate against.
 */
export async function fetchNewPaperContext({
	conferenceId,
	userId,
	typeParam
}: {
	conferenceId: string;
	userId: string;
	typeParam: string | null;
}) {
	const [delegationMembers, conferenceAgendaItems] = await Promise.all([
		client.subscribe.delegationMembers({
			__args: {
				where: { conference: { id: { eq: conferenceId } }, user: { id: { eq: userId } } },
				limit: LIST_LIMITS.own
			},
			id: true,
			assignedCommittee: {
				id: true,
				name: true,
				agendaItems: { __args: { limit: LIST_LIMITS.agendaItems }, id: true, title: true }
			},
			delegation: {
				id: true,
				assignedRole: { kind: true, name: true, nation: { alpha3Code: true } }
			}
		}),
		client.subscribe.committeeAgendaItems({
			__args: { where: { committee: { conferenceId: { eq: conferenceId } } } },
			id: true,
			title: true,
			committee: { abbreviation: true }
		})
	]);

	const delegationMember = delegationMembers.at(0) ?? null;
	const committee = delegationMember?.assignedCommittee;
	const delegation = delegationMember?.delegation;

	if (!delegation) {
		error(400, 'Delegation member does not exist');
	}

	const types = editorPaperTypes(
		await fetchWritablePaperTypes({
			conferenceId,
			isNSA: delegation.assignedRole?.kind === 'NON_STATE_ACTOR'
		})
	);
	// With nothing to offer the form is not shown; the seeded type then does not matter.
	const type = pickPaperType({ requested: typeParam, writable: types }) ?? 'POSITION_PAPER';

	const form = defaults(
		{
			delegation: paperEntityName(delegation) ?? '',
			committee: committee?.name,
			type
		},
		zod4(newPaperSchema)
	);

	return { form, delegationMember, conferenceAgendaItems, types };
}
