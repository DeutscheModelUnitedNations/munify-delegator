<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import BadgeGeneratorLinks from '#lib/components/BadgeGeneratorLinks.svelte';
	import {
		committeeBadges,
		incompleteBadges,
		nonStateActorBadges,
		placardData,
		singleParticipantBadges,
		supervisorBadges,
		teamMemberBadges
	} from './badgeData';
	import IncompleteBadges from './IncompleteBadges.svelte';

	interface Props {
		conferenceId: string;
		/** Leaves people whose registration still lacks something to a file of their own */
		separateIncomplete: boolean;
	}

	let { conferenceId, separateIncomplete }: Props = $props();

	const committees = $derived(
		await client.subscribe.committees({
			__args: { where: { conferenceId: { eq: conferenceId } } },
			name: true
		})
	);

	// the day of the export, in every file name
	const stamp = new Date().toISOString().slice(0, 10);

	const selection = $derived(separateIncomplete ? 'complete' : 'all');
	// told apart on disk: a file without the incomplete ones is another file
	const suffix = $derived(separateIncomplete ? `_complete_${stamp}` : `_${stamp}`);
</script>

<p class="text-base-content/60 col-span-full text-sm">
	<i aria-hidden="true" class="ph-duotone ph-info"></i>
	{m.badgeGeneratorHint()}
</p>
{#if separateIncomplete}
	<IncompleteBadges
		badges={() => incompleteBadges({ conferenceId, section: 'committees' })}
		filename="incomplete_badges_{stamp}"
	/>
{/if}
{#each committees as committee (committee.id)}
	<BadgeGeneratorLinks
		variant="tile"
		badges={() => committeeBadges({ conferenceId, committeeId: committee.id, selection })}
		filename="{committee.name}_badges{suffix}"
		label={committee.name}
	/>
{/each}
<BadgeGeneratorLinks
	variant="tile"
	badges={() => nonStateActorBadges({ conferenceId, selection })}
	filename="NSA_badges{suffix}"
	label={m.nonStateActors()}
/>
<BadgeGeneratorLinks
	variant="tile"
	badges={() => singleParticipantBadges({ conferenceId, selection })}
	filename="single_participants_badges{suffix}"
	label={m.singleParticipants()}
/>
<BadgeGeneratorLinks
	variant="tile"
	badges={() => supervisorBadges({ conferenceId, selection })}
	filename="supervisors_badges{suffix}"
	label={m.supervisors()}
/>
<BadgeGeneratorLinks
	variant="tile"
	badges={() => teamMemberBadges(conferenceId)}
	filename="team_members_badges_{stamp}"
	label={m.teamMembers()}
/>
<BadgeGeneratorLinks
	variant="tile"
	badges={() => placardData(conferenceId)}
	filename="placards_{stamp}"
	label={m.badgePlacards()}
/>
