<script lang="ts">
	import { onMount } from 'svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import {
		NAMETAG_SUGGESTIONS_SHOWN,
		minutesSince,
		validOpenings
	} from '#lib/helpers/nametagOpening';

	interface Props {
		conferenceId: string;
		onselect: (person: { userId: string; name: string }) => void;
	}

	let { conferenceId, onselect }: Props = $props();

	/** Who just scanned the QR code at participant care's counter, the latest first, live. */
	const live = $derived(
		await client.subscribe.nametagOpenings({
			__args: {
				where: { conferenceParticipant: { conferenceId: { eq: conferenceId } } },
				orderBy: { openedAt: 'desc' },
				limit: NAMETAG_SUGGESTIONS_SHOWN
			},
			openedAt: true,
			conferenceParticipant: { user: { id: true, givenName: true, familyName: true } }
		})
	);

	// Plain copies, so the clock below does not read the live result again
	const openings = $derived(
		live.map(({ id, openedAt, conferenceParticipant: { user } }) => ({
			id,
			openedAt: new Date(openedAt),
			userId: user.id,
			name: `${user.givenName} ${user.familyName}`
		}))
	);

	// They run out with nobody scanning, so the clock is part of the state
	let now = $state(Date.now());
	onMount(() => {
		const timer = setInterval(() => (now = Date.now()), 10_000);
		return () => clearInterval(timer);
	});

	const suggestions = $derived(validOpenings({ openings, now }));
</script>

{#if suggestions.length > 0}
	<!-- Side by side and in a colour of their own, so they stay out of the way of the results below -->
	<div
		role="group"
		aria-label={m.nametagSuggestions()}
		title={m.nametagSuggestions()}
		class="bg-primary/15 rounded-box m-1 flex items-start gap-2 px-3 py-2"
	>
		<i aria-hidden="true" class="ph-duotone ph-timer text-primary mt-1 text-lg"></i>
		<div class="flex min-w-0 flex-1 flex-wrap gap-1.5">
			{#each suggestions as { id, openedAt, userId, name } (id)}
				<button
					class="border-primary/40 bg-base-100 hover:bg-primary/10 rounded-field flex cursor-pointer items-baseline gap-1 border px-2 py-0.5 text-left transition-colors"
					role="option"
					aria-selected="false"
					onclick={() => onselect({ userId, name })}
				>
					<span class="text-sm font-medium">{name}</span>
					<span class="text-base-content/70 text-xs whitespace-nowrap">
						{minutesSince({ openedAt, now, locale: getLocale() })}
					</span>
				</button>
			{/each}
		</div>
	</div>
{/if}
