<script lang="ts">
	import BackToDashboard from '#lib/components/BackToDashboard.svelte';
	import { getLocale } from '#lib/paraglide/runtime';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { fetchMyConferenceParticipation } from '#lib/api/myConferenceParticipation';
	import IdentityCode from '#lib/components/IdentityCode.svelte';
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import { onMount, onDestroy } from 'svelte';
	import { describeParticipant } from './participantInfo';
	import { recordNametagOpening } from './recordNametagOpening';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	// A string, not `params.conferenceId` in the queries: every navigation, one that only changes the
	// query included, brings a fresh `params`, and live queries created anew then can loop Svelte
	// forever (sveltejs/svelte#19265), which froze the tab.
	const conferenceId = $derived(params.conferenceId);

	const currentUser = $derived(await getCurrentUser());

	const participation = $derived(
		await fetchMyConferenceParticipation({
			userId: currentUser.sub,
			conferenceId
		})
	);
	let conference = $derived(participation?.conference);

	// User identity from OIDC
	let fullName = $derived(`${currentUser.given_name} ${currentUser.family_name}`);
	let userId = $derived(currentUser.sub);

	// Live timestamp
	let currentTime = $state(new Date());
	let timeInterval: ReturnType<typeof setInterval>;

	onMount(() => {
		// Scroll down to hide the navbar
		window.scrollTo({ top: 120, behavior: 'instant' });

		void recordNametagOpening(params.conferenceId);

		timeInterval = setInterval(() => {
			currentTime = new Date();
		}, 1000);
	});

	onDestroy(() => {
		if (timeInterval) {
			clearInterval(timeInterval);
		}
	});

	let participantInfo = $derived(describeParticipant(participation));

	let isValidParticipant = $derived(
		participantInfo.type !== 'unassigned' && participantInfo.type !== 'none'
	);

	// A tip for getting the most out of the page on a phone, until it is put away.
	const TIP_KEY = 'registration-mode-tip-dismissed';
	let tipDismissed = $state(false);
	onMount(() => {
		try {
			tipDismissed = localStorage.getItem(TIP_KEY) === '1';
		} catch {
			// storage unavailable: the tip stays
		}
	});
	function dismissTip() {
		tipDismissed = true;
		try {
			localStorage.setItem(TIP_KEY, '1');
		} catch {
			// private mode: dismissed until the page is left
		}
	}

	function formatTime(date: Date): string {
		return date.toLocaleTimeString(getLocale(), {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		});
	}
</script>

<svelte:head>
	<title>{m.registrationMode()} - {conference?.title ?? ''}</title>
</svelte:head>

<div class="bg-base-100 flex min-h-screen w-full flex-col items-center p-4 sm:p-6">
	<!-- Header: Back button + Conference + Timestamp -->
	<div class="flex w-full items-start justify-between">
		<div class="flex flex-col items-start gap-1">
			<BackToDashboard {conferenceId} />
			<div class="text-base-content/60 px-3 text-sm">
				{conference?.title ?? ''}
			</div>
		</div>
		<div class="bg-base-200 rounded-box px-3 py-1 font-mono text-lg tabular-nums">
			{formatTime(currentTime)}
		</div>
	</div>

	{#if isValidParticipant && !tipDismissed}
		<div role="note" class="alert alert-info alert-soft mt-4 w-full max-w-xl text-sm">
			<i aria-hidden="true" class="ph-duotone ph-lightbulb"></i>
			<span>{m.registrationModeTip()}</span>
			<button class="btn btn-ghost btn-xs btn-square" aria-label={m.close()} onclick={dismissTip}>
				<i aria-hidden="true" class="ph-duotone ph-x"></i>
			</button>
		</div>
	{/if}

	{#if isValidParticipant}
		<!-- Main content area -->
		<div class="flex flex-1 flex-col items-center justify-start gap-4 pt-6 sm:gap-6 sm:pt-8">
			<!-- Flag - Most Prominent -->
			<div class="flex flex-col items-center gap-2">
				<div class="flag-glow rounded-box">
					{#if participantInfo.alpha2Code}
						<Flag size="lg" alpha2Code={participantInfo.alpha2Code} />
					{:else if participantInfo.isNSA}
						<Flag size="lg" nsa icon={participantInfo.nsaIcon} />
					{/if}
				</div>
			</div>

			<!-- Role Name -->
			<span style="font-size: clamp(1.5rem, 6vw, 3rem);" class="text-center font-semibold">
				{participantInfo.roleDisplay}{#if participantInfo.committeeAbbreviation}
					<span class="text-base-content/70 ml-2">({participantInfo.committeeAbbreviation})</span>
				{/if}
			</span>

			<!-- Full Name -->

			<h1 class="mt-2 text-center font-bold" style="font-size: clamp(1.75rem, 8vw, 4rem);">
				{fullName}
			</h1>

			<!-- Signed identity code, renewed while the page is open -->
			<div class="mt-2 w-full max-w-64"><IdentityCode {conferenceId} /></div>
			<!-- User ID -->
			<div class="text-base-content/40 font-mono" style="font-size: clamp(0.7rem, 2.5vw, 0.9rem);">
				{userId}
			</div>
		</div>
	{:else}
		<!-- Error state for unassigned/no participant -->
		<div class="flex flex-1 flex-col items-center justify-center gap-6">
			<div class="text-error text-6xl">
				<i aria-hidden="true" class="ph-duotone ph-warning-circle"></i>
			</div>
			<h1 class="text-center text-2xl font-bold">
				{m.registrationModeNotRegistered()}
			</h1>
			<p class="text-base-content/70 max-w-md text-center">
				{m.registrationModeNotRegisteredDescription()}
			</p>
		</div>
	{/if}
</div>

<style>
	.flag-glow {
		box-shadow:
			0 0 30px rgba(var(--color-primary-rgb, 59, 130, 246), 0.5),
			0 0 60px rgba(var(--color-primary-rgb, 59, 130, 246), 0.3),
			0 10px 40px rgba(0, 0, 0, 0.2);
	}
</style>
