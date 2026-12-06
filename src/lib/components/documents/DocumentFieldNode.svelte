<!--
	@component
	A field of a document while its condition holds, answered through the view; a minor is told
	when their guardians approve the answer on their sheet (`guardianConsent`).
-->
<script lang="ts">
	import type { GuideNode } from '#lib/guide/document';
	import { m } from '#lib/paraglide/messages';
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
		{#if field.guardianConsent && state.facts.minor}
			<p
				class="text-base-content/70 mt-2 flex items-center gap-2 text-sm"
				data-testid="guardian-consent"
			>
				<i aria-hidden="true" class="ph-duotone ph-hand-heart text-secondary"></i>
				{m.documentGuardianConsentOnSheet()}
			</p>
		{/if}
	</div>
{/if}
