<!--
	@component
	A device whose kiosk session ended (done, ended by the team, idle): the person hands it back, a
	team member takes it out of kiosk mode.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import KioskExit from './KioskExit.svelte';

	interface Props {
		hasPin: boolean;
		/** The person finished everything, rather than the session ending under them. */
		finished?: boolean;
	}

	let { hasPin, finished = false }: Props = $props();
</script>

<div class="flex flex-col items-center gap-6 text-center" data-testid="kiosk-lock">
	<i
		aria-hidden="true"
		class="ph-duotone {finished
			? 'ph-check-circle text-success'
			: 'ph-hand-arrow-up text-primary'} text-7xl"
	></i>
	<h1 class="text-3xl font-bold">{finished ? m.kioskThanks() : m.kioskHandBack()}</h1>
	<p class="max-w-prose text-lg">{m.kioskHandBackBody()}</p>
	<details class="w-full max-w-sm text-left">
		<summary class="cursor-pointer text-sm opacity-70">{m.kioskForTeam()}</summary>
		<div class="mt-3"><KioskExit {hasPin} /></div>
	</details>
</div>
