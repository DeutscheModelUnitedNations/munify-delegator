<!--
	@component
	A field of a document while its condition holds, answered through the view.
-->
<script lang="ts">
	import type { GuideNode } from '#lib/guide/document';
	import { fieldAttrsSchema } from '#lib/documents/schema';
	import DocumentFieldInput from './DocumentFieldInput.svelte';
	import { documentViewOf, showsIn } from './documentView';

	let { node }: { node: GuideNode } = $props();

	const view = documentViewOf();
	const state = $derived(view());
	const parsed = $derived(fieldAttrsSchema.safeParse(node.attrs));
	const field = $derived(
		parsed.success && showsIn({ state, condition: parsed.data.condition }) ? parsed.data : undefined
	);
</script>

{#if field}
	<div class="not-prose my-4">
		<DocumentFieldInput
			{field}
			value={state.answers[field.fieldId]}
			issue={state.issues.find((issue) => issue.fieldId === field.fieldId)?.code}
			disabled={state.disabled}
			onChange={(value) => state.onAnswer({ fieldId: field.fieldId, value })}
		/>
	</div>
{/if}
