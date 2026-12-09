<script
	lang="ts"
	generics="A extends Record<string, unknown>, B, N extends FormPathLeaves<A, File> & FormPath<A>"
>
	import { type FormPath, type FormPathLeaves, type SuperForm } from 'sveltekit-superforms';
	import { Control, Field, Label } from 'formsnap';
	import FormDescription from './FormDescription.svelte';
	import FormFieldErrors from './FormFieldErrors.svelte';
	import { m } from '#lib/paraglide/messages';
	import { createFileDrop } from './fileDrop.svelte.js';

	/**
	 * An image upload: a drop zone that takes a click or a dropped file and previews what was picked,
	 * falling back to the stored image. Fills a `File` field of the form. With `removable`, a
	 * stored image can be removed too, which sets the field to `null`.
	 */
	interface Props {
		name: N;
		label: string;
		description?: string;
		form: SuperForm<A, B>;
		accept?: string;
		/** The image as currently stored, shown until a new file is picked. */
		storedUrl?: string | null;
		/** Whether the stored image may be removed; the field's schema has to accept `null`. */
		removable?: boolean;
	}

	let {
		form,
		label,
		description,
		name,
		accept = 'image/*',
		storedUrl = null,
		removable = false
	}: Props = $props();

	const drop = createFileDrop({
		form: () => form,
		name: () => name,
		storedUrl: () => storedUrl,
		accepts: (picked) => picked.type.startsWith('image/')
	});
	const file = $derived(drop.file);
	const src = $derived(drop.source);
</script>

<Field {form} {name}>
	<div class="flex w-full flex-col gap-1">
		<Control>
			{#snippet children({ props })}
				<Label class="label mb-1 whitespace-break-spaces">{label}</Label>
				<FormDescription {description} />
				<div
					role="presentation"
					class="border-base-300 bg-base-200/50 hover:border-primary relative flex min-h-36 items-center justify-center overflow-hidden rounded-box border-2 border-dashed transition-colors {drop.dragging
						? 'border-primary bg-primary/10'
						: ''}"
					ondragover={drop.ondragover}
					ondragleave={drop.ondragleave}
					ondrop={drop.ondrop}
				>
					{#if src}
						<img {src} alt={label} class="max-h-48 w-full object-contain p-2" />
					{/if}
					<label
						class="flex cursor-pointer flex-col items-center gap-1 p-6 text-center text-sm {src
							? 'bg-base-100/80 absolute inset-0 justify-center opacity-0 transition-opacity hover:opacity-100 focus-within:opacity-100'
							: ''}"
					>
						<i aria-hidden="true" class="ph-duotone ph-cloud-arrow-up text-primary text-2xl"></i>
						<span class="font-medium">{src ? m.replaceImage() : m.chooseOrDropImage()}</span>
						<input
							{...props}
							{@attach drop.inputRef}
							type="file"
							class="sr-only"
							{accept}
							bind:files={$file}
						/>
					</label>
					{#if removable && storedUrl && !drop.picked && !drop.removed}
						<button
							type="button"
							class="btn btn-circle btn-xs btn-error absolute top-2 right-2"
							aria-label={m.removeImage()}
							title={m.removeImage()}
							onclick={drop.removeStored}
						>
							<i aria-hidden="true" class="ph-duotone ph-trash"></i>
						</button>
					{:else if drop.removed}
						<button
							type="button"
							class="btn btn-xs btn-neutral absolute top-2 right-2"
							onclick={drop.clearPicked}
						>
							<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
							{m.undoRemoval()}
						</button>
					{/if}
					{#if drop.picked}
						<button
							type="button"
							class="btn btn-circle btn-xs btn-neutral absolute top-2 right-2"
							aria-label={m.discardSelection()}
							title={m.discardSelection()}
							onclick={drop.clearPicked}
						>
							<i aria-hidden="true" class="ph-duotone ph-x"></i>
						</button>
					{/if}
				</div>
			{/snippet}
		</Control>
		<FormFieldErrors />
	</div>
</Field>
