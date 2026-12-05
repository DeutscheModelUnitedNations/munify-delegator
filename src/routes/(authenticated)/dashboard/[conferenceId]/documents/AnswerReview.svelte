<!--
	@component
	All answers of a document at a glance before signing, with a way back to the text.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { Answers } from '#lib/documents/conditions';
	import type { DocumentField } from '#lib/documents/schema';
	import { answerLabel } from '#lib/components/documents/labels';

	interface Props {
		/** The fields that show for the person. */
		fields: readonly DocumentField[];
		answers: Answers;
		onEdit: () => void;
	}

	let { fields, answers, onEdit }: Props = $props();
</script>

<p class="text-base-content/70">{m.documentReviewHint()}</p>
{#if fields.length > 0}
	<section class="border-base-300 rounded-box border p-3">
		<div class="flex justify-end">
			<button type="button" class="btn btn-ghost btn-xs" onclick={onEdit}>
				<i aria-hidden="true" class="ph-duotone ph-pencil-simple"></i>
				{m.documentReviewEdit()}
			</button>
		</div>
		<dl class="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-3">
			{#each fields as field (field.fieldId)}
				<dt class="text-base-content/70 text-sm sm:col-span-2">{field.label}</dt>
				<dd class="font-medium">
					{answerLabel({ field, value: answers[field.fieldId], locale: getLocale() })}
				</dd>
			{/each}
		</dl>
	</section>
{/if}
