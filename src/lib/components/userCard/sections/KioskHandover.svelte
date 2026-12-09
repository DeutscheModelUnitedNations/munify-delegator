<!--
	@component
	Hands a device to the person to finish their documents on it (kiosk mode,
	`docs/architecture/documents.md`): on this device, with a PIN that leaves kiosk mode again, or on
	another tablet through a QR code. Shows whether a session runs and ends it. For participant care.
-->
<script lang="ts">
	import KioskPinInput from '#lib/components/kiosk/KioskPinInput.svelte';
	import { onDestroy } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';
	import { isKioskPin, kioskStateOf } from '#lib/kiosk/kiosk';
	import Modal from '#lib/components/Modal.svelte';
	import QrCode from '#lib/components/QrCode.svelte';
	import Row from '../ui/Row.svelte';

	interface Props {
		userId: string;
		conferenceId: string;
		participantId: string;
	}

	let { userId, conferenceId, participantId }: Props = $props();

	const [participant] = $derived(
		await client.liveQuery.conferenceParticipants({
			__args: { where: { id: { eq: participantId } } },
			kioskSessions: {
				__args: { where: { endedAt: { isNull: true } } },
				claimExpiresAt: true,
				claimedAt: true,
				lastSeenAt: true,
				endedAt: true
			}
		})
	);

	/** Re-reads the clock now and then: a link expires, a device goes quiet, without any write. */
	let now = $state(new Date());
	const clock = setInterval(() => (now = new Date()), 15_000);
	onDestroy(() => clearInterval(clock));

	const running = $derived(
		participant?.kioskSessions
			.map((session) => ({ id: session.id, state: kioskStateOf({ session, now }) }))
			.find(({ state }) => state === 'WAITING' || state === 'OPEN')
	);

	type Mode = 'choose' | 'here' | 'other';
	let open = $state(false);
	let mode = $state<Mode>('choose');
	let pin = $state('');
	let busy = $state(false);
	/** The QR code's link and until when it works, for another tablet. */
	let started = $state<{ claimUrl: string; expiresAt: Date }>();

	const pinOk = $derived(isKioskPin(pin));

	function openDialog() {
		mode = 'choose';
		pin = '';
		started = undefined;
		open = true;
	}

	async function start(withPin: string | undefined) {
		busy = true;
		try {
			const result = await client.mutate.startKioskSession({
				__args: { conferenceId, userId, pin: withPin },
				claimUrl: true,
				claimExpiresAt: true
			});
			return result;
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
			return undefined;
		} finally {
			busy = false;
		}
	}

	async function startHere(event: SubmitEvent) {
		event.preventDefault();
		if (!pinOk || busy) return;
		const result = await start(pin);
		// a full page load: the device takes the session's cookie and leaves the app for kiosk mode
		if (result) window.location.assign(result.claimUrl);
	}

	async function startOther() {
		mode = 'other';
		const result = await start(undefined);
		if (result) started = { claimUrl: result.claimUrl, expiresAt: new Date(result.claimExpiresAt) };
	}

	async function end() {
		if (!running) return;
		busy = true;
		try {
			await client.mutate.endKioskSession({ __args: { id: running.id } });
			open = false;
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		} finally {
			busy = false;
		}
	}

	const time = (date: Date) =>
		date.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' });
	/** The QR code's session was opened on the tablet: nothing more to show. */
	const claimedElsewhere = $derived(!!started && running?.state === 'OPEN');
</script>

<div class="border-base-content/10 border-t" data-testid="kiosk-handover">
	<Row icon="device-tablet" title={m.kioskHandoverTitle()}>
		{#if running?.state === 'OPEN'}
			<span class="badge badge-info badge-soft">{m.kioskRunning()}</span>
		{:else if running?.state === 'WAITING'}
			<span class="badge badge-ghost">{m.kioskWaitingForDevice()}</span>
		{:else}
			<span class="text-base-content/70 text-sm">{m.kioskHandoverHint()}</span>
		{/if}
		{#snippet actions()}
			{#if running}
				<button type="button" class="btn btn-sm btn-ghost" disabled={busy} onclick={end}>
					<i aria-hidden="true" class="ph-duotone ph-stop-circle"></i>
					{m.kioskEnd()}
				</button>
			{:else}
				<button type="button" class="btn btn-sm" onclick={openDialog}>
					<i aria-hidden="true" class="ph-duotone ph-device-tablet"></i>
					{m.kioskHandover()}
				</button>
			{/if}
		{/snippet}
	</Row>
</div>

<Modal bind:open title={m.kioskHandoverTitle()} closeButton={mode !== 'here'}>
	{#if mode === 'choose'}
		<p class="mb-4">{m.kioskHandoverIntro()}</p>
		<div class="grid gap-3 sm:grid-cols-2">
			<button
				type="button"
				class="btn h-auto flex-col items-start gap-1 py-3 text-left"
				onclick={() => (mode = 'here')}
			>
				<span class="flex items-center gap-2 font-semibold">
					<i aria-hidden="true" class="ph-duotone ph-hand-arrow-down"></i>
					{m.kioskOnThisDevice()}
				</span>
				<span class="text-sm font-normal">{m.kioskOnThisDeviceHint()}</span>
			</button>
			<button
				type="button"
				class="btn h-auto flex-col items-start gap-1 py-3 text-left"
				disabled={busy}
				onclick={startOther}
			>
				<span class="flex items-center gap-2 font-semibold">
					<i aria-hidden="true" class="ph-duotone ph-qr-code"></i>
					{m.kioskOnOtherDevice()}
				</span>
				<span class="text-sm font-normal">{m.kioskOnOtherDeviceHint()}</span>
			</button>
		</div>
		<p class="text-base-content/70 mt-4 text-sm">{m.kioskLockdownHint()}</p>
	{:else if mode === 'here'}
		<form id="kiosk-here" class="flex flex-col gap-3" onsubmit={startHere}>
			<p>{m.kioskPinIntro()}</p>
			<KioskPinInput bind:value={pin} testId="kiosk-pin" />
			<p class="text-base-content/70 text-sm">{m.kioskPinInvalid()}</p>
		</form>
	{:else if claimedElsewhere}
		<div role="status" class="alert alert-success alert-soft">
			<i aria-hidden="true" class="ph-duotone ph-check-circle text-xl"></i>
			<span>{m.kioskOpenedOnDevice()}</span>
		</div>
	{:else}
		<div class="flex flex-col items-center gap-3">
			<p>{m.kioskScanIntro()}</p>
			<div class="w-64 max-w-full" data-testid="kiosk-qr" data-claim-url={started?.claimUrl}>
				<QrCode data={started?.claimUrl ?? null} {conferenceId} label={m.kioskScanLabel()} />
			</div>
			{#if started}
				<p class="text-base-content/70 text-sm">
					{m.kioskLinkValidUntil({ time: time(started.expiresAt) })}
				</p>
			{/if}
		</div>
	{/if}

	{#snippet action()}
		{#if mode === 'here'}
			<button type="button" class="btn btn-ghost" onclick={() => (mode = 'choose')}>
				{m.back()}
			</button>
			<button
				type="submit"
				form="kiosk-here"
				class="btn btn-primary"
				disabled={!pinOk || busy}
				data-testid="kiosk-start-here"
			>
				<i aria-hidden="true" class="ph-duotone ph-lock-key"></i>
				{m.kioskStartHere()}
			</button>
		{/if}
	{/snippet}
</Modal>
