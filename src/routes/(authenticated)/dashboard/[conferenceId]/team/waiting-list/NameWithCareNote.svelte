<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/** A name in the table, with a red warning carrying the care notes when there are any. */
	interface Props {
		name: string;
		careNotes: string | null;
	}

	let { name, careNotes }: Props = $props();
</script>

<span class="inline-flex items-center gap-1.5">
	{name}
	{#if careNotes}
		<span class="text-error inline-flex items-center" title={careNotes}>
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			<span class="sr-only">{m.globalNotes()}: {careNotes}</span>
		</span>
	{/if}
</span>
