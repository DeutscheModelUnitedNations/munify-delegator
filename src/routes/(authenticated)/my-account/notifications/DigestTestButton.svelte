<!--
	@component
	Sends the caller their summary right now, as it would come next (`sendDigestPreview`), whatever
	the schedule says; the next one still comes on time.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { markErrorShown } from '#lib/utils/toast';

	let sending = $state(false);

	async function send() {
		sending = true;
		let result: string | undefined;
		try {
			// a scalar answer comes wrapped: read it as the plain value it is
			result = String(await client.mutate.sendDigestPreview());
		} catch (error) {
			// the toast below says it failed
			markErrorShown(error);
			result = undefined;
		} finally {
			sending = false;
		}
		if (result === 'SENT') toast.success(m.notificationsDigestSent());
		else if (result === 'NOTHING') toast.info(m.notificationsDigestNothing());
		else toast.error(m.notificationsDigestFailed());
	}
</script>

<button
	type="button"
	class="btn btn-sm"
	disabled={sending}
	onclick={send}
	data-testid="notification-digest-test"
>
	{#if sending}
		<span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
	{:else}
		<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
	{/if}
	{m.notificationsDigestSendNow()}
</button>
