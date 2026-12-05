<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import type { ConferenceState } from '#lib/data/dashboardLinks';

	/**
	 * At the conference, participants show their digital nametag and check-in code on their phone.
	 * Before it, this asks them to get the phone ready - signed in, on the home screen; during it,
	 * a one-line reminder. Each is dismissed on its own, per conference, in this browser, so putting
	 * away the preparation hint does not also hide the reminder at the conference.
	 */
	interface Props {
		conferenceId: string;
		conferenceState: ConferenceState;
	}

	let { conferenceId, conferenceState }: Props = $props();

	// The preparation hint keeps its original key, so earlier dismissals still count.
	const storageKey = $derived(
		conferenceState === 'ACTIVE'
			? `phone-ready-reminder-dismissed-${conferenceId}`
			: `phone-ready-hint-dismissed-${conferenceId}`
	);

	function readDismissed(key: string) {
		try {
			return localStorage.getItem(key) === '1';
		} catch {
			return false;
		}
	}

	// The server cannot read this browser's storage, so it renders the hint as not dismissed. Read
	// while hydrating, a dismissal made the first render differ from the server's markup (#576):
	// the hint shows only once mounted, so a dismissed one never flashes up either.
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});

	let dismissedKeys = $state<string[]>([]);
	const hidden = $derived(
		!mounted || dismissedKeys.includes(storageKey) || readDismissed(storageKey)
	);

	function dismiss() {
		dismissedKeys.push(storageKey);
		try {
			localStorage.setItem(storageKey, '1');
		} catch {
			// private mode: dismissed until the page is left
		}
	}

	const nametagHref = $derived(
		resolve('/(authenticated)/dashboard/[conferenceId]/registration-mode', { conferenceId })
	);
</script>

{#if conferenceState === 'PREPARATION' && !hidden}
	<DashboardSection
		icon="device-mobile"
		title={m.phoneReadyTitle()}
		description={m.phoneReadyDescription()}
		variant="info"
	>
		<ul class="flex flex-col gap-2">
			<li class="flex gap-3">
				<i aria-hidden="true" class="ph-duotone ph-sign-in text-info mt-1 w-5 shrink-0"></i>
				<span>{m.phoneReadyLogin()}</span>
			</li>
			<li class="flex gap-3">
				<i aria-hidden="true" class="ph-duotone ph-house-line text-info mt-1 w-5 shrink-0"></i>
				<span>{m.phoneReadyHomeScreen()}</span>
			</li>
			<li class="flex gap-3">
				<i aria-hidden="true" class="ph-duotone ph-identification-badge text-info mt-1 w-5 shrink-0"
				></i>
				<span>{m.phoneReadyNametag()}</span>
			</li>
			<li class="flex gap-3">
				<i aria-hidden="true" class="ph-duotone ph-battery-full text-info mt-1 w-5 shrink-0"></i>
				<span>{m.phoneReadyBattery()}</span>
			</li>
		</ul>
		<div class="mt-4 flex flex-wrap gap-2">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
			<a class="btn btn-info btn-sm" href={nametagHref}>
				<i aria-hidden="true" class="ph-duotone ph-identification-badge"></i>
				{m.phoneReadyOpenNametag()}
			</a>
			<button class="btn btn-ghost btn-sm" onclick={dismiss}>{m.phoneReadyDismiss()}</button>
		</div>
	</DashboardSection>
{:else if conferenceState === 'ACTIVE' && !hidden}
	<div class="alert alert-info alert-vertical sm:alert-horizontal">
		<i aria-hidden="true" class="ph-duotone ph-device-mobile text-xl"></i>
		<span>{m.phoneReadyActiveReminder()}</span>
		<div class="flex flex-wrap items-center justify-center gap-1">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
			<a class="btn btn-sm" href={nametagHref}>{m.phoneReadyOpenNametag()}</a>
			<button
				class="btn btn-ghost btn-sm btn-square"
				onclick={dismiss}
				aria-label={m.phoneReadyDismiss()}
				title={m.phoneReadyDismiss()}
			>
				<i aria-hidden="true" class="ph-duotone ph-x"></i>
			</button>
		</div>
	</div>
{/if}
