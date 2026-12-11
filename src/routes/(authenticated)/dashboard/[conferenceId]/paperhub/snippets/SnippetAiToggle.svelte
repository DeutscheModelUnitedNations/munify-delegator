<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/** Whether AI assistants may read a snippet, switched with one click from the list. */
	let { name, aiReadable, onToggle }: { name: string; aiReadable: boolean; onToggle: () => void } =
		$props();

	const label = $derived(
		aiReadable ? m.snippetAiReadableOn({ name }) : m.snippetAiReadableOff({ name })
	);
</script>

<button
	class="btn btn-ghost btn-sm {aiReadable ? 'text-primary' : 'text-base-content/40'}"
	aria-pressed={aiReadable}
	aria-label={label}
	title={label}
	onclick={onToggle}
>
	<i aria-hidden="true" class="{aiReadable ? 'ph-fill' : 'ph-duotone'} ph-robot"></i>
</button>
