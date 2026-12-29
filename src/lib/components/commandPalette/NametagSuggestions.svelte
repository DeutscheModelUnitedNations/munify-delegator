<script lang="ts">
	import { onMount } from 'svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { NAMETAG_SUGGESTIONS_SHOWN, openedAgo, validOpenings } from '#lib/helpers/nametagOpening';
	import { participationTypeLabel, userParticipationType } from './commandPaletteItems';
	import { participation } from './commandPaletteSearch';
	import CommandPaletteItem from './CommandPaletteItem.svelte';
	import CommandPaletteResultGroup from './CommandPaletteResultGroup.svelte';

	interface Props {
		conferenceId: string;
		onselect: (person: { userId: string; name: string }) => void;
	}

	let { conferenceId, onselect }: Props = $props();

	/** Who just scanned the QR code at participant care's counter, the latest first, live. */
	const live = $derived(
		await client.liveQuery.nametagOpenings({
			__args: {
				where: { conferenceParticipant: { conferenceId: { eq: conferenceId } } },
				orderBy: { openedAt: 'desc' },
				limit: NAMETAG_SUGGESTIONS_SHOWN
			},
			openedAt: true,
			conferenceParticipant: {
				user: {
					id: true,
					givenName: true,
					familyName: true,
					...participation(conferenceId)
				}
			}
		})
	);

	// Plain copies, so the clock below does not read the live result again
	const openings = $derived(
		live.map(({ id, openedAt, conferenceParticipant: { user } }) => ({
			id,
			openedAt: new Date(openedAt),
			userId: user.id,
			name: `${user.givenName} ${user.familyName}`,
			type: participationTypeLabel(userParticipationType(user))
		}))
	);

	// They run out with nobody scanning, so the clock is part of the state
	let now = $state(Date.now());
	onMount(() => {
		const timer = setInterval(() => (now = Date.now()), 10_000);
		return () => clearInterval(timer);
	});

	const suggestions = $derived(validOpenings({ openings, now }));

	const ago = (openedAt: Date) =>
		openedAgo({ openedAt, now, locale: getLocale(), justNow: m.nametagOpenedJustNow() });
</script>

{#if suggestions.length > 0}
	<CommandPaletteResultGroup title={m.nametagSuggestions()} icon="ph-qr-code">
		{#each suggestions as { id, openedAt, userId, name, type } (id)}
			<CommandPaletteItem
				icon="ph-identification-badge"
				primary={name}
				secondary={`${ago(openedAt)} · ${type}`}
				active={false}
				onclick={() => onselect({ userId, name })}
			/>
		{/each}
	</CommandPaletteResultGroup>
{/if}
