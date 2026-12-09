<!--
	@component
	The one page of a device in kiosk mode (`docs/architecture/documents.md`, "Kiosk mode"): the
	person's documents while the session runs, the lock screen once it ended, and for a device not
	in kiosk mode why its link did not open one.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { hasErrorCode } from '#lib/api/errorCodes';
	import KioskFlow from './KioskFlow.svelte';
	import KioskLock from './KioskLock.svelte';

	/** The device's kiosk session; undefined for a device not in kiosk mode. */
	async function fetchKioskDevice() {
		try {
			return await client.query.kioskDevice({
				sessionId: true,
				state: true,
				conferenceId: true,
				userId: true,
				hasPin: true
			});
		} catch (error) {
			if (hasErrorCode({ err: error, code: 'FORBIDDEN' })) return undefined;
			throw error;
		}
	}

	const device = await fetchKioskDevice();
	/** Why the link did not open a session (`/kiosk/claim`). */
	const refused = page.url.searchParams.get('claim');
</script>

<svelte:head>
	<title>{m.kioskTitle()}</title>
</svelte:head>

{#if device?.state === 'OPEN'}
	<KioskFlow
		sessionId={device.sessionId}
		userId={device.userId}
		conferenceId={device.conferenceId}
		hasPin={device.hasPin}
	/>
{:else if device}
	<main id="main-content" class="mx-auto flex w-full max-w-3xl flex-col justify-center p-6">
		<KioskLock hasPin={device.hasPin} />
	</main>
{:else}
	<main id="main-content" class="mx-auto flex w-full max-w-xl flex-col justify-center gap-4 p-6">
		<h1 class="text-2xl font-bold">{m.kioskTitle()}</h1>
		<div role="alert" class="alert alert-warning alert-soft" data-testid="kiosk-refused">
			<i aria-hidden="true" class="ph-duotone ph-warning text-xl"></i>
			<span>
				{refused === 'NEEDS_PIN' ? m.kioskClaimNeedsPin() : m.kioskClaimInvalid()}
			</span>
		</div>
		<a class="btn self-start" href={resolve('/')}>{m.kioskToStart()}</a>
	</main>
{/if}
