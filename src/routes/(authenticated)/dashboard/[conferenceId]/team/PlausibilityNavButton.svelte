<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { liveCount } from '#lib/api/liveCount';
	import NavMenuButton from '#lib/components/navMenu/NavMenuButton.svelte';
	import { m } from '#lib/paraglide/messages';
	import { duplicatesOfConference } from './plausibility/possibleDuplicatesWhere';

	/**
	 * The plausibility entry of the management menu, pinging while detected duplicate pairs wait
	 * for a decision. Live: a scan or a decision updates it. Readers who may not see the pairs
	 * (everyone but the care team) count none, so for them it is a plain entry.
	 */
	interface Props {
		conferenceId: string;
		active?: boolean;
	}

	let { conferenceId, active }: Props = $props();

	const open = $derived(
		await liveCount(
			client.subscribe.possibleDuplicatesCount({
				__args: { where: { ...duplicatesOfConference(conferenceId), status: { eq: 'OPEN' } } }
			})
		)
	);
	const count = $derived(open.current);
</script>

<NavMenuButton
	href="/dashboard/{conferenceId}/team/plausibility"
	icon="ph-shield-check"
	{active}
	title={m.adminPlausibility()}
	attention={count > 0}
	attentionLabel={m.possibleDuplicatesUnreviewed({ count })}
/>
