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

	const RULE_KINDS: { kind: ConditionRule['kind']; label: () => string; icon: string }[] = [
		{ kind: 'minor', label: () => m.documentConditionKindMinor(), icon: 'cake' },
		{
			kind: 'participation',
			label: () => m.documentConditionKindParticipation(),
			icon: 'users-three'
		},
		{ kind: 'filled', label: () => m.documentConditionKindFilled(), icon: 'check-square' },
		{ kind: 'includes', label: () => m.documentConditionKindIncludes(), icon: 'list-checks' }
	];
	const kindIcon = $derived(RULE_KINDS.find((kind) => kind.kind === rule.kind)?.icon ?? 'funnel');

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

<!-- a rule as a short sentence: its kind with an icon, then what it asks for below -->
<li class="flex flex-col gap-1.5">
	<div class="flex items-center gap-1">
		<i aria-hidden="true" class="ph-duotone ph-{kindIcon} text-primary shrink-0 text-lg"></i>
		<select
			class="select select-sm select-ghost min-w-0 flex-1 font-medium"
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
			class="btn btn-ghost btn-xs btn-square opacity-60 hover:opacity-100"
			aria-label={m.documentConditionRemoveRule()}
			title={m.documentConditionRemoveRule()}
			onclick={onRemove}
		>
			<i aria-hidden="true" class="ph-duotone ph-x"></i>
		</button>
	</div>
	<div class="flex flex-col gap-1.5">
		{#if rule.kind === 'minor'}
			<YesNoSelect
				label={m.documentConditionKindMinor()}
				value={rule.minor}
				yes={m.documentConditionMinorYesShort()}
				no={m.documentConditionMinorNoShort()}
				onChange={(minor) => change({ ...rule, minor })}
			/>
		{:else if rule.kind === 'participation'}
			<div
				class="flex flex-wrap gap-1.5"
				role="group"
				aria-label={m.documentConditionKindParticipation()}
			>
				{#each PARTICIPATION_KINDS as kind (kind)}
					{@const on = rule.participation.includes(kind)}
					<button
						type="button"
						class={[
							'btn btn-sm rounded-full font-normal',
							on ? 'btn-primary btn-soft' : 'btn-ghost opacity-70'
						]}
						aria-pressed={on}
						onclick={() => change(toggledParticipation({ rule, kind }))}
					>
						<i aria-hidden="true" class={on ? 'ph-fill ph-check-circle' : 'ph-duotone ph-circle'}
						></i>
						{participationLabel[kind]()}
					</button>
				{/each}
			</div>
		{:else if rule.kind === 'filled'}
			<FieldSelect {fields} value={rule.field} onChange={(field) => change({ ...rule, field })} />
			<YesNoSelect
				label={m.documentConditionKindFilled()}
				value={rule.filled}
				yes={m.documentConditionFilledYesShort()}
				no={m.documentConditionFilledNoShort()}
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
	</div>
</li>
