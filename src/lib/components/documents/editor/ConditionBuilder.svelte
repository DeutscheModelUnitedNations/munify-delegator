<!--
	@component
	When a field shows, or a document is asked at all: rules joined by "all" or "any" (age, participation, earlier
	answers). A condition it cannot show as rules (written elsewhere, nested) is shown read only,
	with a button to remove it.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { Condition } from '#lib/documents/conditions';
	import {
		fromRuleList,
		ruleOfKind,
		type ConditionRule,
		type RuleList
	} from '#lib/documents/editing';
	import { shownRuleList } from './fieldDraft';
	import type { DocumentField } from '#lib/documents/schema';
	import ConditionRuleRow from './ConditionRuleRow.svelte';

	interface Props {
		condition: Condition | undefined;
		/** The fields before the node, which the condition may read. */
		fields: readonly DocumentField[];
		onChange: (condition: Condition | undefined) => void;
		/** The legend and the text without rules, when not a field's. */
		label?: string;
		alwaysText?: string;
	}

	let {
		condition,
		fields,
		onChange,
		label = m.documentConditionLabel(),
		alwaysText = m.documentConditionAlways()
	}: Props = $props();

	/** Its own list: keeps "any" with one rule and a participation rule with nothing ticked yet. */
	let local = $state<RuleList>();
	const list = $derived(shownRuleList({ local, condition }));

	function write(next: RuleList) {
		local = next;
		onChange(fromRuleList(next));
	}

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

<!-- the panel's last section: a title like the others, the rules as cards -->
<fieldset class="border-base-300 flex flex-col gap-2.5 border-t pt-3">
	<legend
		class="text-base-content/60 float-left mb-2.5 w-full text-xs font-semibold tracking-wide uppercase"
	>
		{label}
	</legend>
	{#if !list}
		<p class="text-sm opacity-70">{m.documentConditionComplex()}</p>
		<button type="button" class="btn btn-sm self-start" onclick={() => onChange(undefined)}>
			<i aria-hidden="true" class="ph-duotone ph-x"></i>
			{m.documentConditionClear()}
		</button>
	{:else}
		{#if list.rules.length === 0}
			<p class="flex items-center gap-2 text-sm opacity-70">
				<i aria-hidden="true" class="ph-duotone ph-eye"></i>
				{alwaysText}
			</p>
		{/if}
		{#if list.rules.length > 1}
			<select
				class="select select-sm w-full"
				aria-label={label}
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
		<button
			type="button"
			class="btn btn-sm btn-ghost border-base-300 w-full border-dashed font-normal"
			onclick={addRule}
		>
			<i aria-hidden="true" class="ph-duotone ph-plus"></i>
			{m.documentConditionAddRule()}
		</button>
	{/if}
</fieldset>
