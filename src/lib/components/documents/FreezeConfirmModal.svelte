<!--
	@component
	Asks before a download that fixes somebody's answers in their documents (the first download of a
	guardian sheet by the person or a supervisor of theirs).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import Modal from '#lib/components/Modal.svelte';

	interface Props {
		open: boolean;
		title?: string;
		text?: string;
		onConfirm: () => void;
	}

	let {
		open = $bindable(),
		title = m.guardianSheetFreezeTitle(),
		text = m.guardianSheetFreezeText(),
		onConfirm
	}: Props = $props();
</script>

<Modal bind:open {title}>
	<p>{text}</p>
	{#snippet action()}
		<button type="button" class="btn" onclick={() => (open = false)}>{m.cancel()}</button>
		<button type="button" class="btn btn-primary" onclick={onConfirm}>
			<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
			{m.guardianSheetFreezeConfirm()}
		</button>
	{/snippet}
</Modal>
