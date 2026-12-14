<!--
	@component
	A scan opened large (`ScanPreview`), with a spinner while its file is drawn and a note where it cannot be.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import ScanPreview from './ScanPreview.svelte';

	let { url, name, readings }: { url: string; name: string; readings: unknown } = $props();
</script>

<svelte:boundary>
	<ScanPreview {url} {name} {readings} />
	{#snippet pending()}
		<div class="flex h-[50dvh] w-screen max-w-full items-center justify-center">
			<span class="loading loading-spinner loading-lg"></span>
		</div>
	{/snippet}
	{#snippet failed()}
		<p class="text-error">{m.postalScanLoadFailed()}</p>
	{/snippet}
</svelte:boundary>
