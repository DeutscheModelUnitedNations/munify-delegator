<!--
	@component
	All answers of a document at a glance before signing, per section, each section editable.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { Answers } from '#lib/documents/conditions';
	import type { ParsedSection } from '#lib/documents/schema';
	import { answerLabel } from '#lib/components/documents/labels';

	interface Props {
		sections: readonly ParsedSection[];
		/** The document's title, for sections without one. */
		title: string;
		answers: Answers;
		onEdit: (sectionIndex: number) => void;
	}

	let { sections, title, answers, onEdit }: Props = $props();
</script>

<p class="text-base-content/70">{m.documentReviewHint()}</p>
<div class="flex flex-col gap-3">
	{#each sections as section, index (section.sectionId)}
		{#if section.fields.length > 0}
			<section class="border-base-300 rounded-box border p-3">
				<div class="flex items-center justify-between gap-2">
					<h4 class="font-semibold">{section.title || title}</h4>
					<button type="button" class="btn btn-ghost btn-xs" onclick={() => onEdit(index)}>
						<i aria-hidden="true" class="ph-duotone ph-pencil-simple"></i>
						{m.documentReviewEdit()}
					</button>
				</div>
				<dl class="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-3">
					{#each section.fields as field (field.fieldId)}
						<dt class="text-base-content/70 text-sm sm:col-span-2">{field.label}</dt>
						<dd class="font-medium">
							{answerLabel({ field, value: answers[field.fieldId], locale: getLocale() })}
						</dd>
					{/each}
				</dl>
			</section>
		{/if}
	{/each}
</div>
