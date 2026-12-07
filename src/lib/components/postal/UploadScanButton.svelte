<!--
	@component
	Uploads scanned pages of one person's application documents by hand, several files at once: a
	button, or with `zone` a dashed area that takes a click or files dropped on it.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { genericPromiseToastMessages, errorToastMessage } from '#lib/utils/toast';
	import { uploadScanFor } from './uploadScan';

	interface Props {
		conferenceId: string;
		userId: string;
		/** A drop zone in place of the button, where nothing is uploaded yet */
		zone?: boolean;
		/** First line of the zone */
		zoneTitle?: string;
	}

	let { conferenceId, userId, zone = false, zoneTitle }: Props = $props();

	const ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';
	let dragging = $state(false);

	let uploading = $state(false);

	const uploadError = (error: unknown) => errorToastMessage(error);

	/** Uploads one file; what fails is toasted, and the next is uploaded all the same. */
	async function uploadOne(file: File) {
		const promise = uploadScanFor({ file, conferenceId, userId });
		toast.promise(promise, { ...genericPromiseToastMessages, error: uploadError });
		await promise.catch(() => undefined);
	}

	async function upload(files: FileList | null | undefined) {
		if (uploading) return;
		uploading = true;
		try {
			for (const file of files ?? []) await uploadOne(file);
		} finally {
			uploading = false;
		}
	}
</script>

{#snippet fileInput()}
	<input
		type="file"
		class="sr-only"
		multiple
		accept={ACCEPT}
		disabled={uploading}
		onchange={async (event) => {
			const input = event.currentTarget;
			await upload(input.files);
			input.value = '';
		}}
	/>
{/snippet}

{#if zone}
	<label
		class={[
			'rounded-box flex cursor-pointer flex-col items-center gap-1 border-2 border-dashed *:pointer-events-none px-4 py-5 text-center transition-colors',
			'focus-within:outline-primary focus-within:outline-2',
			dragging
				? 'border-primary bg-primary/10'
				: 'border-base-content/20 bg-base-200/40 hover:border-primary/60 hover:bg-base-200/70',
			uploading && 'pointer-events-none opacity-60'
		]}
		ondragover={(event) => {
			event.preventDefault();
			dragging = true;
		}}
		ondragleave={() => (dragging = false)}
		ondrop={async (event) => {
			event.preventDefault();
			dragging = false;
			await upload(event.dataTransfer?.files);
		}}
	>
		<i
			aria-hidden="true"
			class={[
				'text-2xl',
				uploading
					? 'ph-fill ph-spinner-gap text-base-content/60 animate-spin'
					: 'ph-duotone ph-upload-simple text-primary'
			]}
		></i>
		{#if zoneTitle}<span class="text-sm font-medium">{zoneTitle}</span>{/if}
		<span class="text-base-content/70 text-sm">{m.postalScanDrop()}</span>
		<span class="text-base-content/50 text-xs">{m.postalScanDropFormats()}</span>
		{@render fileInput()}
	</label>
{:else}
	<label class="btn btn-sm btn-ghost text-primary {uploading ? 'btn-disabled' : ''}">
		<i aria-hidden="true" class="ph-duotone ph-upload-simple"></i>
		{m.postalScanUpload()}
		{@render fileInput()}
	</label>
{/if}
