<!--
	@component
	A titled part of the panel beside the documents editor (text, answer, visibility), set apart
	by space alone.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="flex flex-col gap-2">
	<h4 class="text-base-content/60 text-xs font-semibold tracking-wide uppercase">{title}</h4>
	{@render children()}
</section>
