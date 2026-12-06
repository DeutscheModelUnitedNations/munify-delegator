<!--
	@component
	The first step of sending the guardian sheet: what to send and where to. Once the person goes
	on, the address stays under the step's heading (`AddressBox` as its note) for the steps after it.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import AddressBox from './AddressBox.svelte';

	let { conferenceId, onContinue }: { conferenceId: string; onContinue: () => void } = $props();
</script>

<div class="flex flex-col gap-4" data-testid="guardian-address">
	<p>{m.guardianSheetPost()}</p>
	<AddressBox {conferenceId} />
	<div class="flex justify-end">
		<button type="button" class="btn btn-primary" onclick={onContinue}>
			{m.next()}
			<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
		</button>
	</div>
</div>
