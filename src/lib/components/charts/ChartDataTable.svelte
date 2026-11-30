<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';

	// The figures of a chart as a table, collapsed under "Als Tabelle anzeigen": for everyone the
	// canvas says nothing to (screen readers, browsers without WebGL). `children` is the table.
	let { children }: { children: Snippet } = $props();
</script>

<details class="collapse collapse-arrow border border-base-300">
	<summary class="collapse-title py-2 min-h-0 text-sm font-medium">
		{m.statsShowAsTable()}
	</summary>
	<div class="collapse-content overflow-x-auto">
		{@render children()}
	</div>
</details>
