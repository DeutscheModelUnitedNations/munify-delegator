<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/** Leaves an edit form of the user card without saving. */
	let { onclick }: { onclick: () => void } = $props();
</script>

<div class="mt-2 flex justify-center">
	<button class="btn btn-sm btn-ghost" {onclick}>
		<i aria-hidden="true" class="ph-duotone ph-x"></i>
		{m.cancel()}
	</button>
</div>
