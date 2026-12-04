<!--
	@component
	What is owed of a mail right now, with the buttons to skip or send it by hand.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	interface Props {
		/** Mails of it the conference owes right now and has not sent. */
		open: number;
		sending: boolean;
		onsend: () => void;
		onskip: () => void;
	}

	let { open, sending, onsend, onskip }: Props = $props();
</script>

<span class="badge badge-warning badge-soft badge-sm mr-1">
	{m.emailOpenCount({ count: open })}
</span>
<button class="btn btn-ghost btn-sm" disabled={sending} onclick={onskip}>
	<i aria-hidden="true" class="ph-duotone ph-fast-forward"></i>
	{m.emailSkipOpen()}
</button>
<button class="btn btn-primary btn-sm" disabled={sending} onclick={onsend}>
	{#if sending}
		<span class="loading loading-spinner loading-xs"></span>
	{:else}
		<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
	{/if}
	{m.emailSendOpenNow()}
</button>
