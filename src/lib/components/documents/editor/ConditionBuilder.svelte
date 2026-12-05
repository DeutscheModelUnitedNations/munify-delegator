<!--
	@component
	When a field or section shows: rules joined by "all" or "any" (age, participation, earlier
	answers). A condition it cannot show as rules (written elsewhere, nested) is shown read only,
	with a button to remove it.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { Condition } from '#lib/documents/conditions';
	import {
		fromRuleList,
		ruleOfKind,
		toRuleList,
		type ConditionRule,
		type RuleList
	} from '#lib/documents/editing';
	import type { DocumentField } from '#lib/documents/schema';
	import ConditionRuleRow from './ConditionRuleRow.svelte';

	interface Props {
		condition: Condition | undefined;
		/** The fields before the node, which the condition may read. */
		fields: readonly DocumentField[];
		onChange: (condition: Condition | undefined) => void;
	}

	let { condition, fields, onChange }: Props = $props();

	const list = $derived(toRuleList(condition));

	const write = (next: RuleList) => onChange(fromRuleList(next));

	function setRule({ index, rule }: { index: number; rule: ConditionRule }) {
		if (list) write({ ...list, rules: list.rules.map((old, i) => (i === index ? rule : old)) });
	}

	function removeRule(index: number) {
		if (list) write({ ...list, rules: list.rules.filter((_, i) => i !== index) });
	}

	function addRule() {
		const rule = ruleOfKind({ kind: 'minor', fields });
		if (list && rule) write({ ...list, rules: [...list.rules, rule] });
	}
</script>

<fieldset class="fieldset">
	<legend class="fieldset-legend">{m.documentConditionLabel()}</legend>
	{#if !list}
		<p class="text-sm opacity-70">{m.documentConditionComplex()}</p>
		<button type="button" class="btn btn-sm" onclick={() => onChange(undefined)}>
			<i aria-hidden="true" class="ph-duotone ph-x"></i>
			{m.documentConditionClear()}
		</button>
	{:else}
		{#if list.rules.length === 0}
			<p class="text-sm opacity-70">{m.documentConditionAlways()}</p>
		{/if}
		{#if list.rules.length > 1}
			<select
				class="select select-sm"
				aria-label={m.documentConditionLabel()}
				value={list.mode}
				onchange={(event) =>
					write({ ...list, mode: event.currentTarget.value === 'any' ? 'any' : 'all' })}
			>
				<option value="all">{m.documentConditionModeAll()}</option>
				<option value="any">{m.documentConditionModeAny()}</option>
			</select>
		{/if}
		<ul class="flex flex-col gap-2">
			{#each list.rules as rule, index (index)}
				<ConditionRuleRow
					{rule}
					{fields}
					onChange={(next) => setRule({ index, rule: next })}
					onRemove={() => removeRule(index)}
				/>
			{/each}
		</ul>
		<button type="button" class="btn btn-sm btn-ghost self-start" onclick={addRule}>
			<i aria-hidden="true" class="ph-duotone ph-plus"></i>
			{m.documentConditionAddRule()}
		</button>
	{/if}
</fieldset>
