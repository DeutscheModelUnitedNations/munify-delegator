<script lang="ts">
	import type { SvelteSet } from 'svelte/reactivity';
	import { m } from '#lib/paraglide/messages';

	/** The people an invitation letter could name, ticked on and off in `selected`. */
	interface Props {
		people: { userId: string; name: string; hasBirthday: boolean; role?: string | null }[];
		recipientUserId: string;
		selected: SvelteSet<string>;
		assignmentReleased: boolean;
	}

	let { people, recipientUserId, selected, assignmentReleased }: Props = $props();

	const missingBirthdays = $derived(
		people.some((person) => selected.has(person.userId) && !person.hasBirthday)
	);

	const toggle = (id: string) => {
		if (selected.has(id)) selected.delete(id);
		else selected.add(id);
	};

	const detailsOf = (person: Props['people'][number]) =>
		[person.role, person.hasBirthday ? null : m.invitationLetterNoBirthday()]
			.filter(Boolean)
			.join(' · ');
</script>

<fieldset class="fieldset">
	<legend class="fieldset-legend">{m.invitationLetterPeople()}</legend>
	<ul class="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
		{#each people as person (person.userId)}
			<li>
				<label class="flex cursor-pointer items-start gap-3 py-1">
					<input
						type="checkbox"
						class="checkbox checkbox-sm mt-0.5"
						checked={selected.has(person.userId)}
						onchange={() => toggle(person.userId)}
					/>
					<span class="flex flex-col">
						<span class="font-medium">
							{person.name}
							{#if person.userId === recipientUserId}
								<span class="badge badge-sm badge-ghost ml-1">{m.invitationLetterRecipient()}</span>
							{/if}
						</span>
						<span class="text-base-content/70 text-xs">{detailsOf(person)}</span>
					</span>
				</label>
			</li>
		{/each}
	</ul>
	{#if selected.size === 0}
		<p class="text-error text-sm">{m.invitationLetterNobodySelected()}</p>
	{/if}
	{#if missingBirthdays}
		<p class="bg-warning/20 rounded-box p-2 text-sm">{m.invitationLetterMissingBirthdays()}</p>
	{/if}
	{#if !assignmentReleased}
		<p class="text-base-content/70 text-sm">{m.invitationLetterRolesHidden()}</p>
	{/if}
</fieldset>
