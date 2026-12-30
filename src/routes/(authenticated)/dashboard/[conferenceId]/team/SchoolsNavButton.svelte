<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { liveCount } from '#lib/api/liveCount';
	import NavMenuButton from '#lib/components/navMenu/NavMenuButton.svelte';
	import { m } from '#lib/paraglide/messages';

	/**
	 * The schools entry of the menu, pinging while suggested school merges wait for a decision
	 * (merged or dismissed). Live: an analysis, a merge or a dismissal updates it. Readers
	 * who may not see the suggestions (everyone but the care team) count none, so for them
	 * it is a plain entry.
	 */
	interface Props {
		conferenceId: string;
		active?: boolean;
	}

	let { conferenceId, active }: Props = $props();

	const open = $derived(
		await liveCount(
			client.liveQuery.schoolSuggestionsCount({
				__args: { where: { conferenceId: { eq: conferenceId }, dismissed: { eq: false } } }
			})
		)
	);
	const count = $derived(open.current);
</script>

<NavMenuButton
	href="/dashboard/{conferenceId}/team/schools"
	icon="ph-graduation-cap"
	{active}
	title={m.schools()}
	attention={count > 0}
	attentionLabel={m.schoolSuggestionsOpen({ count })}
/>
