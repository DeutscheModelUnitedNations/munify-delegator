<script lang="ts">
	import Modal from '#lib/components/Modal.svelte';
	import TableSizeControl from './SizeControl.svelte';
	import ZebraControl from './ZebraControl.svelte';
	import { m } from '#lib/paraglide/messages';

	let open = $state(false);
</script>

<button
	class="btn btn-square btn-ghost max-sm:btn-sm"
	onclick={() => (open = true)}
	aria-label={m.settings()}
>
	<i aria-hidden="true" class="ph-duotone ph-gear-six text-xl"></i>
</button>

<Modal bind:open title={m.settings()} closeButton>
	<div class="flex flex-col gap-6">
		<TableSizeControl />
		<ZebraControl />
	</div>
</Modal>
