<!--
	@component
	How a team member takes the device back out of kiosk mode: the PIN it was started with (none on
	a tablet started from the QR code), or, PIN forgotten, signing the device's account out too.
-->
<script lang="ts">
	import KioskPinInput from '#lib/components/kiosk/KioskPinInput.svelte';
	import { m } from '#lib/paraglide/messages';
	import { logger } from '#lib/logger';
	import { leaveKioskMode } from './kioskExit';

	interface Props {
		/** Leaving takes the PIN. */
		hasPin: boolean;
	}

	let { hasPin }: Props = $props();

	let pin = $state('');
	let busy = $state(false);
	let attemptsLeft = $state<number>();
	let failed = $state(false);

	async function leave(signOut: boolean) {
		busy = true;
		failed = false;
		try {
			const outcome = await leaveKioskMode({ pin: hasPin ? pin : undefined, signOut });
			if ('next' in outcome) {
				// a full page load: the device is no longer in kiosk mode
				window.location.assign(outcome.next);
				return;
			}
			attemptsLeft = outcome.attemptsLeft;
			pin = '';
		} catch (error) {
			logger.warn('Leaving kiosk mode failed', error);
			failed = true;
		} finally {
			busy = false;
		}
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		void leave(false);
	}
</script>

<form class="flex flex-col gap-3" onsubmit={submit} data-testid="kiosk-exit">
	{#if hasPin && attemptsLeft !== 0}
		<KioskPinInput bind:value={pin} testId="kiosk-exit-pin" />
	{/if}
	{#if attemptsLeft !== undefined}
		<p role="alert" class="text-error text-sm">
			{attemptsLeft > 0 ? m.kioskPinWrong({ count: attemptsLeft }) : m.kioskPinLocked()}
		</p>
	{/if}
	{#if failed}
		<p role="alert" class="text-error text-sm">{m.genericError()}</p>
	{/if}
	<div class="flex flex-wrap justify-end gap-2">
		{#if hasPin}
			<button type="button" class="btn btn-ghost" disabled={busy} onclick={() => leave(true)}>
				{m.kioskForgotPin()}
			</button>
		{/if}
		{#if !hasPin || attemptsLeft !== 0}
			<button
				type="submit"
				class="btn btn-primary"
				disabled={busy || (hasPin && pin.length < 4)}
				data-testid="kiosk-exit-submit"
			>
				<i aria-hidden="true" class="ph-duotone ph-sign-out"></i>
				{m.kioskLeave()}
			</button>
		{/if}
	</div>
</form>
