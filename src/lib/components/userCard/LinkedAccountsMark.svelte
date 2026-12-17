<script lang="ts">
	import { linkedAccountNames, type WithLinkedAccounts } from '#lib/helpers/linkedNotes';
	import { m } from '#lib/paraglide/messages';

	/**
	 * A small mark beside a person's name when other accounts are confirmed to be them
	 * (`possibleDuplicate`), naming those accounts. What is shown next to the name (earlier
	 * conferences, care notes) already counts them in. Select the person with
	 * `confirmedLinkedAccounts`; for readers who may not see the pairs nothing shows.
	 */
	let { person }: { person: WithLinkedAccounts } = $props();

	const names = $derived(linkedAccountNames(person));
	const label = $derived(m.userConfirmedDuplicateOf({ names: names.join(', ') }));
</script>

{#if names.length > 0}
	<span class="text-error inline-flex items-center" title={label}>
		<i aria-hidden="true" class="ph-duotone ph-link"></i>
		<span class="sr-only">{label}</span>
	</span>
{/if}
