<!--
	@component
	"How to find this yourself": where on their dashboard the participant gets to what the card
	shows, so next time they need nobody to send it.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	let { path }: { path: string } = $props();
</script>

<p class="text-base-content/70 flex items-start gap-1.5 text-xs">
	<i aria-hidden="true" class="ph-duotone ph-signpost mt-0.5"></i>
	<span>{m.chatWidgetFindIt({ path })}</span>
</p>
