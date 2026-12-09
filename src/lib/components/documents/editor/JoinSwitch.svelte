<!--
	@component
	How a condition's rules join, switched between two of them where it is read: "and" (all hold) or
	"or" (one does). One choice for the whole list.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { RuleList } from '#lib/documents/editing';

	interface Props {
		mode: RuleList['mode'];
		onChange: (mode: RuleList['mode']) => void;
	}

	let { mode, onChange }: Props = $props();

	const OPTIONS = [
		{ mode: 'all', text: m.documentConditionAnd },
		{ mode: 'any', text: m.documentConditionOr }
	] as const;
</script>

<div class="join" role="radiogroup" aria-label={m.documentConditionJoin()}>
	{#each OPTIONS as option (option.mode)}
		<button
			type="button"
			role="radio"
			aria-checked={mode === option.mode}
			class={[
				'join-item btn btn-xs px-3 uppercase',
				mode === option.mode ? 'btn-primary btn-soft' : 'btn-ghost opacity-60'
			]}
			onclick={() => onChange(option.mode)}
		>
			{option.text()}
		</button>
	{/each}
</div>
