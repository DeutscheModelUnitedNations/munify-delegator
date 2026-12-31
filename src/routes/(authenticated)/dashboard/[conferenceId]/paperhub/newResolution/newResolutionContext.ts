import { LIST_LIMITS } from '#lib/api/listLimits';
import { defaults } from 'sveltekit-superforms';
import { zod4 } from 'sveltekit-superforms/adapters';
import { error } from '@sveltejs/kit';
import { client } from '#lib/api/rumbleClient/client';
import { paperEntityName } from '../paperDisplay';
import { conferenceHeaderInfo } from '../conferenceHeaderInfo';
import { newResolutionSchema } from './form-schema';
import { fetchWritablePaperTypes } from '../writablePaperTypes';

/**
 * The delegation writing the resolution, the conference's agenda items, the conference its header
 * names, the form seeded with the delegation's name and committee, and whether the conference lets
 * the delegation start working papers at all (`offered`).
 * `defaults` rather than `superValidate`: the resolution is created by a GraphQL mutation in SPA
 * mode, so there is no action to validate against.
 */
export async function fetchNewResolutionContext({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}) {
	const [delegationMembers, conferenceAgendaItems, conference] = await Promise.all([
		client.subscribe.delegationMembers({
			__args: {
				where: { conference: { id: { eq: conferenceId } }, user: { id: { eq: userId } } },
				limit: LIST_LIMITS.own
			},
			id: true,
			assignedCommittee: {
				id: true,
				name: true,
				abbreviation: true,
				resolutionHeadline: true,
				agendaItems: { __args: { limit: LIST_LIMITS.agendaItems }, id: true, title: true }
			},
			delegation: {
				id: true,
				assignedRole: { kind: true, name: true, nation: { alpha3Code: true } }
			}
		}),
		// Non-state actors sit in no committee and write on any agenda item of the conference
		client.subscribe.committeeAgendaItems({
			__args: { where: { committee: { conferenceId: { eq: conferenceId } } } },
			id: true,
			title: true,
			committee: { name: true, abbreviation: true, resolutionHeadline: true }
		}),
		// What the resolution header prints about the conference
		client.subscribe.conference({
			__args: { id: conferenceId },
			id: true,
			title: true,
			longTitle: true,
			emblemFile: { url: true }
		})
	]);

	const delegationMember = delegationMembers.at(0);
	if (!delegationMember) {
		error(400, 'Delegation member does not exist');
	}

	const form = defaults(
		{
			delegation: paperEntityName(delegationMember.delegation) ?? '',
			committee: delegationMember.assignedCommittee?.name
		},
		zod4(newResolutionSchema)
	);

	const writable = await fetchWritablePaperTypes({
		conferenceId,
		isNSA: delegationMember.delegation.assignedRole?.kind === 'NON_STATE_ACTOR'
	});

	return {
		form,
		offered: writable.includes('WORKING_PAPER'),
		delegationMember,
		conferenceAgendaItems,
		conference: await conferenceHeaderInfo(conference)
	};
}
