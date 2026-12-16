<script lang="ts">
	import { careNotesOfPeople, type WithLinkedAccounts } from '#lib/helpers/linkedNotes';
	import { m } from '#lib/paraglide/messages';

	/**
	 * A red warning beside one or more people (a delegation on the board) when the care team noted
	 * something about any of them, on this account or one confirmed to be the same person; the notes
	 * are its tooltip. Select the people with `globalNotes` and `confirmedLinkedAccounts`; for
	 * readers outside the care team the notes come back empty, and nothing shows.
	 */
	interface Props {
		people: readonly (WithLinkedAccounts & { givenName: string; familyName: string })[];
		class?: string;
	}

	let { people, class: className = '' }: Props = $props();

	const notes = $derived(careNotesOfPeople(people));
</script>

{#if notes}
	<span class="text-error inline-flex items-center {className}" title={notes}>
		<i aria-hidden="true" class="ph-duotone ph-warning"></i>
		<span class="sr-only">{m.globalNotes()}: {notes}</span>
	</span>
{/if}
