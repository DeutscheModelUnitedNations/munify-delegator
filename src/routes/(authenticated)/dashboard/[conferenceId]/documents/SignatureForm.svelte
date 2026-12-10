<!--
	@component
	Signing a document: a drawn signature under the name from the profile (or none, for who
	cannot draw), sent with the answers. The button, labelled as the conference says, stays off while
	answers are open.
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
		/** Fields that show but are not answered as they must be: nothing is signed while any are. */
		openAnswers: number;
		/** False while impersonating: nothing is signed. */
		recorded: boolean;
		/** The sign button's label: the conference's own or the default (`signButtonLabelOf`). */
		signLabel: string;
		/** The button back to the text. */
		back: Snippet;
	}

	let {
		documentId,
		versionId,
		title,
		answers,
		printedName,
		openAnswers,
		recorded,
		signLabel,
		back
	}: Props = $props();

	const openId = $props.id();

	let strokes = $state<SignatureStrokes | undefined>();
	let cannotDraw = $state(false);
	let signing = $state(false);

	/** The day it is signed, as on paper next to the signature. */
	const today = new Date().toLocaleDateString(getLocale(), { dateStyle: 'long' });

	const drawn = $derived(cannotDraw ? null : (strokes ?? null));
	const canSubmit = $derived(
		recorded &&
			openAnswers === 0 &&
			printedName.trim().length > 0 &&
			(cannotDraw || !!strokes) &&
			!signing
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
	{#if !cannotDraw}
		<SignaturePad
			bind:strokes
			label={m.signaturePadLabel()}
			name={printedName}
			date={today}
			disabled={!recorded}
		/>
	{:else}
		<p class="text-base-content/70 flex items-center gap-2 text-sm" data-testid="signature-date">
			<i aria-hidden="true" class="ph-duotone ph-calendar-blank"></i>
			{m.documentSignDate({ date: today })}
		</p>
	{/if}
	<label class="label text-sm">
		<input type="checkbox" class="checkbox checkbox-sm" bind:checked={cannotDraw} />
		{m.documentCannotDraw()}
	</label>
	{#if !recorded}
		<p role="status" class="alert alert-info alert-soft">{m.documentImpersonatingNoSign()}</p>
	{/if}
	<div class="flex flex-wrap items-center justify-between gap-2">
		{@render back()}
		<div class="flex flex-wrap items-center justify-end gap-3">
			{#if openAnswers > 0}
				<p id={openId} role="status" class="text-base-content/70 text-sm">
					{m.documentPreviewIssues({ count: openAnswers })}
				</p>
			{/if}
			<button
				type="submit"
				class="btn btn-primary"
				disabled={!canSubmit}
				aria-describedby={openAnswers > 0 ? openId : undefined}
			>
				<i
					aria-hidden="true"
					class={signing ? 'loading loading-spinner loading-sm' : 'ph-duotone ph-signature'}
				></i>
				{signLabel}
			</button>
		</div>
	</div>
</form>
