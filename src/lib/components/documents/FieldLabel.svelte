<!--
	@component
	A document field's label, with a star when an answer is required.
-->
<script lang="ts">
	let { label, required }: { label: string; required: boolean } = $props();
</script>

{label}{#if required}<span class="text-error" aria-hidden="true"> *</span>{/if}
