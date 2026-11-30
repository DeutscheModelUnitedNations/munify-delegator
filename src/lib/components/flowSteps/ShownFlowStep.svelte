<script lang="ts">
	import type { Snippet } from 'svelte';
	import FlowStep from './FlowStep.svelte';
	import type { StepLook } from './shownSteps';

	/** A step of a flow as `shownSteps` lists it; nothing while it does not show. */
	interface Props {
		entry: { number: number; done: boolean } | undefined;
		look: StepLook;
		children: Snippet;
	}

	let { entry, look, children }: Props = $props();
</script>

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
	>
		{@render children()}
	</FlowStep>
{/if}
