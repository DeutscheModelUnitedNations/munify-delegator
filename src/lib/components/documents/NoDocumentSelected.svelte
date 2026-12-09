<!--
	@component
	Beside the document list while nothing is picked: where the picked document will show.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
</script>

<div
	class="border-base-300 rounded-box text-base-content/70 flex min-h-96 min-w-0 flex-1 flex-col items-center justify-center gap-3 self-stretch border-2 border-dashed p-8 text-center"
	data-testid="document-none-selected"
>
	<i aria-hidden="true" class="ph-duotone ph-file-text text-5xl opacity-60"></i>
	<p class="font-semibold">{m.documentNoneSelectedTitle()}</p>
	<p class="max-w-sm text-sm">{m.documentNoneSelectedHint()}</p>
</div>
