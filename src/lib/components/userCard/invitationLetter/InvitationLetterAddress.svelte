<script lang="ts">
	import type { InvitationLetterAddressSource } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';

	type Address = { lines: string[]; missing: boolean };

	/** Which address an invitation letter goes to, the school's (if any) or the person's own. */
	interface Props {
		source: InvitationLetterAddressSource;
		schoolAddress?: Address | null;
		personalAddress: Address;
	}

	let { source = $bindable(), schoolAddress, personalAddress }: Props = $props();

	const address = $derived(source === 'SCHOOL' ? schoolAddress : personalAddress);
	const sources = $derived([
		...(schoolAddress ? [{ value: 'SCHOOL', label: m.invitationLetterAddressSchool() }] : []),
		{ value: 'PERSONAL', label: m.invitationLetterAddressPersonal() }
	]);
</script>

<fieldset class="fieldset">
	<legend class="fieldset-legend">{m.address()}</legend>
	<div class="flex flex-wrap gap-4">
		{#each sources as option (option.value)}
			<label class="flex cursor-pointer items-center gap-2">
				<input
					type="radio"
					class="radio radio-sm"
					name="invitationLetterAddress"
					value={option.value}
					bind:group={source}
				/>
				{option.label}
			</label>
		{/each}
	</div>
	{#if address}
		<address class="bg-base-200 rounded-box mt-2 p-3 text-sm not-italic">
			{#each address.lines as line, index (index)}
				<div>{line}</div>
			{/each}
		</address>
		{#if address.missing}
			<p class="bg-warning/20 rounded-box p-2 text-sm">
				{address.lines.length > 1
					? m.invitationLetterAddressIncomplete()
					: m.invitationLetterNoAddress()}
			</p>
		{/if}
	{/if}
</fieldset>
