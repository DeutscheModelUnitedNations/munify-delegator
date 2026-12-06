<!--
	@component
	Signing a document: the full name as on the documents and a drawn signature (or none, for who
	cannot draw), sent with the answers.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';
	import type { Answers } from '#lib/documents/conditions';
	import type { SignatureStrokes } from '#lib/documents/signature';
	import SignaturePad from '#lib/components/documents/SignaturePad.svelte';

	interface Props {
		documentId: string;
		versionId: string;
		title: string;
		answers: Answers;
		/** The name the documents print: the one signed with, from the profile. */
		printedName: string;
		/** False while impersonating: nothing is signed. */
		recorded: boolean;
		/** The button back to the text. */
		back: Snippet;
	}

	let { documentId, versionId, title, answers, printedName, recorded, back }: Props = $props();

	let strokes = $state<SignatureStrokes | undefined>();
	let cannotDraw = $state(false);
	let signing = $state(false);

	/** The day it is signed, as on paper next to the signature. */
	const today = new Date().toLocaleDateString(getLocale(), { dateStyle: 'long' });

	const hintId = $props.id();

	const drawn = $derived(cannotDraw ? null : (strokes ?? null));
	const canSubmit = $derived(
		recorded && printedName.trim().length > 0 && (cannotDraw || !!strokes) && !signing
	);

	async function sign() {
		signing = true;
		try {
			await client.mutate.signDocument({
				__args: { documentId, versionId, answers, signerName: printedName, strokes: drawn },
				signedAt: true
			});
			toast.success(m.documentSigned({ title }));
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		} finally {
			signing = false;
		}
	}
</script>

<form
	class="flex flex-col gap-4"
	onsubmit={(event) => {
		event.preventDefault();
		if (canSubmit) void sign();
	}}
>
	<p>{m.documentSignIntro({ title })}</p>
	<label class="floating-label">
		<span>{m.documentSignerName()}</span>
		<input class="input w-full" value={printedName} readonly aria-describedby={hintId} />
	</label>
	<p id={hintId} class="text-base-content/70 -mt-2 text-sm">{m.documentSignerNameHint()}</p>
	{#if !cannotDraw}
		<SignaturePad bind:strokes label={m.signaturePadLabel()} disabled={!recorded} />
	{/if}
	<p
		class="text-base-content/70 -mt-2 flex items-center gap-2 text-sm"
		data-testid="signature-date"
	>
		<i aria-hidden="true" class="ph-duotone ph-calendar-blank"></i>
		{m.documentSignDate({ date: today })}
	</p>
	<label class="label text-sm">
		<input type="checkbox" class="checkbox checkbox-sm" bind:checked={cannotDraw} />
		{m.documentCannotDraw()}
	</label>
	{#if !recorded}
		<p role="status" class="alert alert-info alert-soft">{m.documentImpersonatingNoSign()}</p>
	{/if}
	<div class="flex justify-between gap-2">
		{@render back()}
		<button type="submit" class="btn btn-primary" disabled={!canSubmit}>
			<i
				aria-hidden="true"
				class={signing ? 'loading loading-spinner loading-sm' : 'ph-duotone ph-signature'}
			></i>
			{m.documentSignBinding()}
		</button>
	</div>
</form>
