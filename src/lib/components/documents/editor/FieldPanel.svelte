<!--
	@component
	The settings of the field selected in the documents editor: label, help, required, whether it
	sits inside a sentence, its type's settings and when it shows. It edits its own copy (`fieldDraft.ts`) and writes the field to the
	editor whenever it may be stored; until then the input stays marked and the editor keeps the last
	sound value.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentField } from '#lib/documents/schema';
	import { canBeInline } from '#lib/documents/editing';
	import ConditionBuilder from './ConditionBuilder.svelte';
	import { fieldTypeLabel } from '../labels';
	import ChoiceOptions from './ChoiceOptions.svelte';
	import FieldBounds from './FieldBounds.svelte';
	import PanelHeading from './PanelHeading.svelte';
	import { FIELD_TYPE_ICONS } from './documentExtensions';
	import {
		echoedDraft,
		editedField,
		shownField,
		unstorablePaths,
		type FieldDraft
	} from './fieldDraft';

	interface Props {
		field: DocumentField;
		/** The fields before it, which its condition may read. */
		fieldsBefore: readonly DocumentField[];
		onChange: (field: DocumentField) => void;
		/** Whether it sits inside a sentence. */
		inline?: boolean;
		/** Moves it into a sentence or onto a line of its own. */
		onInline?: (inline: boolean) => void;
		/** Leaves the field (the × in the heading). */
		onClose: () => void;
	}

	let { field, fieldsBefore, onChange, inline = false, onInline, onClose }: Props = $props();

	let draft = $state<FieldDraft>();
	const shown = $derived(shownField({ draft, stored: field }));
	const unstorable = $derived(unstorablePaths(shown));
	const noteId = $props.id();
	/** The attributes marking an input whose value the field cannot store yet. */
	const invalid = (path: string) =>
		unstorable.has(path) ? { 'aria-invalid': true, 'aria-describedby': noteId } : {};
	const invalidOptions = $derived(
		new Set(
			[...unstorable].flatMap((path) => {
				const match = /^options\.(\d+)\.label$/.exec(path);
				return match ? [Number(match[1])] : [];
			})
		)
	);

	// the editor reports a write a microtask later; from then on its field decides
	$effect(() => {
		const echoed = echoedDraft({ draft, stored: field });
		if (echoed !== draft) draft = echoed;
	});

	function change(next: DocumentField) {
		const edited = editedField({ next, stored: field, draft });
		draft = edited.draft;
		if (edited.commit) onChange(next);
	}

	/** A number input's value; NaN when empty, which the field cannot store. */
	const numberOf = (value: string) => (value.trim() === '' ? Number.NaN : Number(value));

	function setHelp(value: string) {
		const { help: _old, ...rest } = shown;
		change(value.trim() ? { ...rest, help: value } : rest);
	}

	function setCondition(condition: DocumentField['condition']) {
		const { condition: _old, ...rest } = shown;
		change(condition ? { ...rest, condition } : rest);
	}
</script>

<div class="flex flex-col gap-3" data-tour="team.documents.field">
	<PanelHeading
		what={`${m.documentPanelField()} · ${fieldTypeLabel[shown.fieldType]()}`}
		icon={FIELD_TYPE_ICONS[shown.fieldType]}
		name={shown.label || m.documentFieldNew()}
	>
		<div class="flex shrink-0 items-center">
			<button
				type="button"
				class="btn btn-ghost btn-sm btn-square"
				aria-label={m.documentFieldClose()}
				title={m.documentFieldClose()}
				onclick={onClose}
			>
				<i aria-hidden="true" class="ph-duotone ph-x"></i>
			</button>
		</div>
	</PanelHeading>

	<label class="floating-label">
		<span>{m.documentFieldLabel()}</span>
		<textarea
			class={['textarea textarea-sm w-full', unstorable.has('label') && 'textarea-error']}
			rows="2"
			{...invalid('label')}
			value={shown.label}
			oninput={(event) => change({ ...shown, label: event.currentTarget.value })}></textarea>
	</label>
	<label class="floating-label">
		<span>{m.documentFieldHelp()}</span>
		<textarea
			class={['textarea textarea-sm w-full', unstorable.has('help') && 'textarea-error']}
			rows="2"
			{...invalid('help')}
			placeholder={m.documentFieldHelp()}
			value={shown.help ?? ''}
			oninput={(event) => setHelp(event.currentTarget.value)}></textarea>
	</label>
	<label class="label text-sm">
		<input
			type="checkbox"
			class="toggle toggle-sm"
			checked={shown.required}
			onchange={(event) => change({ ...shown, required: event.currentTarget.checked })}
		/>
		{m.documentFieldRequired()}
	</label>

	{#if onInline && (inline || canBeInline(shown))}
		<label class="label text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm"
				checked={inline}
				onchange={(event) => onInline(event.currentTarget.checked)}
			/>
			{m.documentFieldInline()}
		</label>
	{/if}

	{#if shown.fieldType === 'choice'}
		<label class="label text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm"
				checked={shown.multiple}
				onchange={(event) => change({ ...shown, multiple: event.currentTarget.checked })}
			/>
			{m.documentFieldMultiple()}
		</label>
		<ChoiceOptions field={shown} onChange={change} invalid={invalidOptions} {noteId} />
	{:else if shown.fieldType === 'text'}
		{#if !inline}
			<label class="label text-sm">
				<input
					type="checkbox"
					class="toggle toggle-sm"
					checked={shown.multiline}
					onchange={(event) => change({ ...shown, multiline: event.currentTarget.checked })}
				/>
				{m.documentFieldMultiline()}
			</label>
		{/if}
		<label class="floating-label">
			<span>{m.documentFieldMaxLength()}</span>
			<input
				type="number"
				class={['input input-sm w-full', unstorable.has('maxLength') && 'input-error']}
				min="1"
				max="10000"
				step="1"
				{...invalid('maxLength')}
				value={Number.isNaN(shown.maxLength) ? '' : shown.maxLength}
				oninput={(event) => change({ ...shown, maxLength: numberOf(event.currentTarget.value) })}
			/>
		</label>
	{:else if shown.fieldType === 'number'}
		<label class="label text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm"
				checked={shown.integer}
				onchange={(event) => change({ ...shown, integer: event.currentTarget.checked })}
			/>
			{m.documentFieldInteger()}
		</label>
		<FieldBounds field={shown} onChange={change} />
	{:else if shown.fieldType === 'date'}
		<FieldBounds field={shown} onChange={change} />
	{/if}

	<ConditionBuilder condition={shown.condition} fields={fieldsBefore} onChange={setCondition} />

	<div
		class={[
			'rounded-box flex flex-col gap-1 border p-3',
			shown.guardianConsent ? 'border-secondary bg-secondary/5' : 'border-base-300'
		]}
	>
		<label class="label text-sm whitespace-normal">
			<input
				type="checkbox"
				class="toggle toggle-sm toggle-secondary"
				checked={shown.guardianConsent ?? false}
				onchange={(event) =>
					change({ ...shown, guardianConsent: event.currentTarget.checked || undefined })}
			/>
			<i aria-hidden="true" class="ph-duotone ph-hand-heart text-secondary"></i>
			{m.documentGuardianConsentField()}
		</label>
		<p class="text-base-content/70 text-xs">{m.documentGuardianConsentFieldHint()}</p>
	</div>

	{#if unstorable.size > 0}
		<p id={noteId} class="text-error flex items-center gap-2 text-sm" role="status">
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			{m.documentFieldNotStored()}
		</p>
	{/if}
</div>
