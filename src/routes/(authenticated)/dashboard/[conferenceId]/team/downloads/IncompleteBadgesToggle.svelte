<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/** Takes people whose registration still lacks something out of a section's nametag files. */
	let { checked = $bindable() }: { checked: boolean } = $props();
</script>

<label class="label cursor-pointer gap-3 text-sm whitespace-normal">
	<span>{m.badgeIncompleteToggle()}</span>
	<input type="checkbox" class="toggle toggle-primary shrink-0" bind:checked />
</label>
