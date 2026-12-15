<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { takeTour } from '#lib/docs/help';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';

	/**
	 * Greets the team view of the paper hub: points to its tour and to the notification settings,
	 * where reviewers follow agenda items. Once closed it stays closed in this browser, in every
	 * conference.
	 */
	const dismissed = createPersistedState({ key: 'paperHubTeamHintDismissed', initial: false });
	// The server cannot read the browser's choice: drawn after mounting, the hint neither flashes
	// for those who closed it nor upsets hydration (as `PhoneReadyHint`)
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});

	function startTour() {
		void takeTour(
			async () => (await import('#lib/docs/tours/paperhub/paperhubTeam.tour')).paperhubTeamTour
		);
	}
</script>

{#if mounted && !dismissed.current}
	<div
		class="alert alert-info alert-vertical sm:alert-horizontal relative pr-12"
		data-testid="paperhub-team-hint"
		data-tour="paperhub.team.hint"
	>
		<i aria-hidden="true" class="ph-duotone ph-lightbulb text-2xl"></i>
		<div class="flex flex-col gap-1 text-center sm:text-left">
			<h2 class="font-semibold">{m.paperHubTeamHintTitle()}</h2>
			<p class="text-sm">{m.paperHubTeamHintBody()}</p>
		</div>
		<div class="flex flex-wrap items-center justify-center gap-2">
			<button type="button" class="btn btn-sm" onclick={startTour}>
				<i aria-hidden="true" class="ph-duotone ph-signpost"></i>
				{m.paperHubTeamHintTour()}
			</button>
			<a class="btn btn-sm" href={resolve('my-account/notifications')}>
				<i aria-hidden="true" class="ph-duotone ph-bell-ringing"></i>
				{m.paperHubTeamHintNotifications()}
			</a>
		</div>
		<button
			type="button"
			class="btn btn-ghost btn-sm btn-square absolute top-2 right-2"
			aria-label={m.paperHubTeamHintDismiss()}
			title={m.paperHubTeamHintDismiss()}
			onclick={() => (dismissed.current = true)}
		>
			<i aria-hidden="true" class="ph-duotone ph-x"></i>
		</button>
	</div>
{/if}
