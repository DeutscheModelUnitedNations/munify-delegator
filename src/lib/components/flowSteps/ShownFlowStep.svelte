<script lang="ts" generics="S extends string">
	import type { Snippet } from 'svelte';
	import FlowStep from './FlowStep.svelte';
	import type { StepLook } from './shownSteps';

	/** A step of a flow as `shownSteps` lists it; nothing while it does not show. */
	interface Props {
		/** The steps that show (`shownSteps(...).shown`). */
		shown: readonly { step: S; number: number; done: boolean }[];
		step: S;
		look: StepLook;
		/**
		 * Stays under the heading once the step is done, such as an address later steps need; given
		 * the step, so one snippet serves every step of a flow.
		 */
		doneNote?: Snippet<[S]>;
		children: Snippet;
	}

	let { shown, step, look, doneNote, children }: Props = $props();

	const entry = $derived(shown.find((candidate) => candidate.step === step));
</script>

{#snippet note()}
	{@render doneNote?.(step)}
{/snippet}

{#if entry}
	<FlowStep
		number={entry.number}
		title={look.title}
		summary={entry.done ? look.summary : undefined}
		onEdit={look.reopen}
		editLabel={look.editLabel}
		editIcon={look.editIcon}
		last={!entry.done}
		scrollIntoView
		note={entry.done && doneNote ? note : undefined}
	>
		{@render children()}
	</FlowStep>
{/if}
