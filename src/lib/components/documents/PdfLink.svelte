<!--
	@component
	A link downloading a stored PDF (presigned, so it leaves the app's routing). Icon only when
	`iconOnly`, named by its label then.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	interface Props {
		file: { url: string; fileName?: string | null };
		class?: string;
		iconOnly?: boolean;
	}

	let { file, class: className = 'btn btn-ghost btn-xs', iconOnly = false }: Props = $props();
</script>

<a
	class={className}
	href={file.url}
	rel="external"
	download={file.fileName ?? undefined}
	aria-label={iconOnly ? m.documentDownloadPdf() : undefined}
	title={iconOnly ? m.documentDownloadPdf() : undefined}
>
	<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
	{#if !iconOnly}{m.documentDownloadPdf()}{/if}
</a>
