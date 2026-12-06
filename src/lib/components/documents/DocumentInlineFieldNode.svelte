<!--
	@component
	A text, number or date field inside a sentence, as the person filling it in sees it: a compact
	input in the line, its label as placeholder and accessible name, help as its title. Shown while
	its condition holds. A hand marks an answer a minor's guardians approve on their sheet.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { GuideNode } from '#lib/guide/document';
	import { fieldAttrsSchema } from '#lib/documents/schema';
	import { answerFromInput, inputAttrsOf, inputValueOf } from './fieldInput';
	import { documentViewOf, showsIn } from './documentView';

	let { node }: { node: GuideNode } = $props();

	const view = documentViewOf();
	const state = $derived(view());
	const parsed = $derived(fieldAttrsSchema.safeParse(node.attrs));
	const field = $derived(
		parsed.success && showsIn({ state, condition: parsed.data.condition }) ? parsed.data : undefined
	);
	const issue = $derived(
		field && state.issues.find((candidate) => candidate.fieldId === field.fieldId)?.code
	);
	const WIDTH = { text: 'w-56', number: 'w-24', date: 'w-40' } as const;
</script>

{#if field && field.fieldType !== 'checkbox' && field.fieldType !== 'choice'}
	{@const id = `document-field-${field.fieldId}`}
	{@const describedBy = [field.help ? `${id}-help` : '', issue ? `${id}-issue` : '']
		.filter(Boolean)
		.join(' ')}
	<span
		class="not-prose inline-flex items-baseline gap-0.5 align-baseline"
		data-testid="document-field"
	>
		<input
			{id}
			{...inputAttrsOf(field)}
			class={['input input-sm inline-flex', WIDTH[field.fieldType], issue && 'input-error']}
			aria-label={field.label}
			placeholder={field.label}
			title={field.help}
			aria-describedby={describedBy || undefined}
			aria-invalid={issue ? 'true' : undefined}
			disabled={state.disabled}
			value={inputValueOf({ field, value: state.answers[field.fieldId] })}
			oninput={(event) =>
				state.onAnswer({
					fieldId: field.fieldId,
					value: answerFromInput({ field, raw: event.currentTarget.value })
				})}
		/>
		{#if field.required}<span class="text-error" aria-hidden="true">*</span>{/if}
		{#if field.guardianConsent && state.facts.minor}
			<i
				aria-hidden="true"
				class="ph-duotone ph-hand-heart text-secondary"
				title={m.documentGuardianConsentOnSheet()}
				data-testid="guardian-consent"
			></i>
			<span class="sr-only">{m.documentGuardianConsentOnSheet()}</span>
		{/if}
		{#if field.help}<span id="{id}-help" class="sr-only">{field.help}</span>{/if}
		{#if issue}
			<span id="{id}-issue" class="text-error sr-only">
				{issue === 'required' ? m.documentAnswerRequired() : m.documentAnswerInvalid()}
			</span>
		{/if}
	</span>
{/if}
