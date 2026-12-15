<script lang="ts">
	import AccentStripe from '#lib/components/AccentStripe.svelte';

	let { id, title }: { id: string; title: string } = $props();
</script>

<div class="flex flex-col gap-3">
	<AccentStripe />
	<h2 {id} class="text-primary scroll-mt-20 text-2xl font-bold">{title}</h2>
</div>
