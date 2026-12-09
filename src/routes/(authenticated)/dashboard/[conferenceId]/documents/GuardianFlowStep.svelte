<!--
	@component
	One step of a minor's guardians' document in the documents flow: their names
	(`GuardianSheetStep`), where it goes (`GuardianAddressStep`), the postal guide (`SheetGuide`) or
	downloading and sending it (`GuardianPostStep`).
-->
<script lang="ts">
	import GuardianAddressStep from './GuardianAddressStep.svelte';
	import GuardianPostStep from './GuardianPostStep.svelte';
	import GuardianSheetStep from './GuardianSheetStep.svelte';
	import SheetGuide from './SheetGuide.svelte';
	import type { GuardianStep } from './documentSteps';

	interface Props {
		step: GuardianStep;
		conferenceId: string;
		/** The current guardians' document, if one was issued. */
		sheet:
			| {
					id: string;
					guardianNames: string[];
					received: boolean;
					/** When a supervisor of theirs printed it for them. */
					printedBySupervisorAt?: Date;
			  }
			| undefined;
		/** False while impersonating: nothing is kept. */
		recorded: boolean;
		/** The next download is the person's first, which fixes their answers. */
		freezes: boolean;
		/** The names were issued, or editing them was given up. */
		onNamesDone: () => void;
		onAddressSeen: () => void;
		onGuideSeen: () => void;
	}

	let {
		step,
		conferenceId,
		sheet,
		recorded,
		freezes,
		onNamesDone,
		onAddressSeen,
		onGuideSeen
	}: Props = $props();
</script>

{#if step === 'guardians'}
	<GuardianSheetStep {conferenceId} {sheet} {recorded} onDone={onNamesDone} />
{:else if step === 'address'}
	<GuardianAddressStep {conferenceId} onContinue={onAddressSeen} />
{:else if step === 'guide'}
	<SheetGuide onDone={onGuideSeen} />
{:else}
	<GuardianPostStep
		{conferenceId}
		sheetId={sheet?.id}
		printedBySupervisorAt={sheet?.printedBySupervisorAt}
		{recorded}
		{freezes}
	/>
{/if}
