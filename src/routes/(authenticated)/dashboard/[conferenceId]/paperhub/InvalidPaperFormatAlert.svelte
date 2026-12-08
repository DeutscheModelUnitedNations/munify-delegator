<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { triggerDownload } from '#lib/utils/downloadHelpers';

	interface Props {
		paperId: string;
		/** The stored content that failed to parse, offered as a JSON download. */
		rawContent: unknown;
	}

	let { paperId, rawContent }: Props = $props();

	const downloadRawContent = () => {
		if (!rawContent) return;
		triggerDownload({
			blob: new Blob([JSON.stringify(rawContent, null, 2)], { type: 'application/json' }),
			filename: `paper-${paperId}-raw-data.json`
		});
	};
</script>

<div class="alert alert-error flex-col items-start gap-3">
	<div class="flex items-center gap-3">
		<i aria-hidden="true" class="ph-duotone ph-warning text-2xl"></i>
		<div>
			<p class="font-semibold">{m.paperInvalidFormat()}</p>
			<p class="text-sm opacity-80">{m.paperInvalidFormatDescription()}</p>
			{#if rawContent}
				<button class="btn btn-sm btn-outline mt-2" onclick={downloadRawContent}>
					<i aria-hidden="true" class="ph-duotone ph-download-simple"></i>
					{m.paperInvalidFormatDownload()}
				</button>
			{/if}
		</div>
	</div>
</div>
