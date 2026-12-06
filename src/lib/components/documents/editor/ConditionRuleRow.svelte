<!--
	@component
	One rule of the condition builder: its kind, and what it asks for that kind.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { PARTICIPATION_KINDS } from '#lib/documents/conditions';
	import {
		includesOnField,
		ruleKindAvailable,
		ruleOfKind,
		toggledParticipation,
		type ConditionRule
	} from '#lib/documents/editing';
	import type { DocumentField } from '#lib/documents/schema';
	import { participationLabel } from '../labels';
	import YesNoSelect from './YesNoSelect.svelte';
	import FieldSelect from './FieldSelect.svelte';

	interface Props {
		rule: ConditionRule;
		/** The fields before the node, which the rule may read. */
		fields: readonly DocumentField[];
		onChange: (rule: ConditionRule) => void;
		onRemove: () => void;
	}

	let { rule, fields, onChange, onRemove }: Props = $props();

	const RULE_KINDS: { kind: ConditionRule['kind']; label: () => string }[] = [
		{ kind: 'minor', label: () => m.documentConditionKindMinor() },
		{ kind: 'participation', label: () => m.documentConditionKindParticipation() },
		{ kind: 'filled', label: () => m.documentConditionKindFilled() },
		{ kind: 'includes', label: () => m.documentConditionKindIncludes() }
	];

	const choiceFields = $derived(fields.filter((field) => field.fieldType === 'choice'));
	const fieldById = (fieldId: string) => fields.find((field) => field.fieldId === fieldId);
	const optionsOf = (fieldId: string) => {
		const field = fieldById(fieldId);
		return field?.fieldType === 'choice' ? field.options : [];
	};
	const change = (next: ConditionRule | undefined) => next && onChange(next);

	function changeKind(value: string) {
		const kind = RULE_KINDS.find((candidate) => candidate.kind === value)?.kind;
		if (kind) change(ruleOfKind({ kind, fields }));
	}
</script>

<li class="border-base-300 bg-base-100 rounded-box flex flex-col gap-2 border p-2.5">
	<div class="flex items-center gap-2">
		<select
			class="select select-sm min-w-0 flex-1"
			aria-label={m.documentConditionKind()}
			value={rule.kind}
			onchange={(event) => changeKind(event.currentTarget.value)}
		>
			{#each RULE_KINDS as kind (kind.kind)}
				<option value={kind.kind} disabled={!ruleKindAvailable({ kind: kind.kind, fields })}>
					{kind.label()}
				</option>
			{/each}
		</select>
		<button
			type="button"
			class="btn btn-ghost btn-sm btn-square"
			aria-label={m.documentConditionRemoveRule()}
			title={m.documentConditionRemoveRule()}
			onclick={onRemove}
		>
			<i aria-hidden="true" class="ph-duotone ph-trash"></i>
		</button>
	</div>
	{#if rule.kind === 'minor'}
		<YesNoSelect
			label={m.documentConditionKindMinor()}
			value={rule.minor}
			yes={m.documentConditionMinorYes()}
			no={m.documentConditionMinorNo()}
			onChange={(minor) => change({ ...rule, minor })}
		/>
	{:else if rule.kind === 'participation'}
		<div class="flex flex-wrap gap-x-4 gap-y-1">
			{#each PARTICIPATION_KINDS as kind (kind)}
				<label class="label text-sm">
					<input
						type="checkbox"
						class="checkbox checkbox-sm"
						checked={rule.participation.includes(kind)}
						onchange={() => change(toggledParticipation({ rule, kind }))}
					/>
					{participationLabel[kind]()}
				</label>
			{/each}
		</div>
	{:else if rule.kind === 'filled'}
		<FieldSelect {fields} value={rule.field} onChange={(field) => change({ ...rule, field })} />
		<YesNoSelect
			label={m.documentConditionKindFilled()}
			value={rule.filled}
			yes={m.documentConditionFilledYes()}
			no={m.documentConditionFilledNo()}
			onChange={(filled) => change({ ...rule, filled })}
		/>
	{:else}
		<FieldSelect
			fields={choiceFields}
			value={rule.field}
			onChange={(fieldId) => change(includesOnField({ rule, field: fieldById(fieldId) }))}
		/>
		<select
			class="select select-sm w-full"
			aria-label={m.documentConditionOption()}
			value={rule.optionId}
			onchange={(event) => change({ ...rule, optionId: event.currentTarget.value })}
		>
			{#each optionsOf(rule.field) as option (option.optionId)}
				<option value={option.optionId}>{option.label}</option>
			{/each}
		</select>
	{/if}
</li>
