<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import {
		addressProblem,
		effectiveAddressSource,
		type AddressSource
	} from '#lib/helpers/letterAddress';
	import type { LetterKind } from '#lib/helpers/letterKinds';

	type Address = { lines: string[]; missing: boolean };

	/**
	 * Which address a letter goes to: the school's (if any), the person's own, or for an exemption
	 * request the head of the person's school; or lines typed in, which start from the address
	 * shown before.
	 */
	interface Props {
		source: AddressSource;
		/** The typed address, one line each */
		customText: string;
		kind: LetterKind;
		schoolAddress?: Address | null;
		personalAddress: Address;
		schoolHeadAddress: Address;
	}

	let {
		source = $bindable(),
		customText = $bindable(),
		kind,
		schoolAddress,
		personalAddress,
		schoolHeadAddress
	}: Props = $props();

	const id = $props.id();

	const shown = $derived(effectiveAddressSource({ kind, source, fallback: 'PERSONAL' }));
	const addresses: Record<Exclude<AddressSource, 'CUSTOM'>, Address | null | undefined> = $derived({
		SCHOOL: schoolAddress,
		PERSONAL: personalAddress,
		SCHOOL_HEAD: schoolHeadAddress
	});
	const address = $derived(shown === 'CUSTOM' ? undefined : addresses[shown]);

	const problems = {
		incomplete: m.invitationLetterAddressIncomplete,
		noSchool: m.letterNoSchool,
		none: m.invitationLetterNoAddress
	};
	const problem = $derived(addressProblem({ address, source: shown }));

	const option = (value: AddressSource, label: string) => ({ value, label });
	const options = $derived([
		...(kind === 'EXEMPTION_REQUEST'
			? [option('SCHOOL_HEAD', m.letterAddressSchoolHead())]
			: [
					...(schoolAddress ? [option('SCHOOL', m.invitationLetterAddressSchool())] : []),
					option('PERSONAL', m.invitationLetterAddressPersonal())
				]),
		option('CUSTOM', m.letterAddressCustom())
	]);

	const choose = (value: AddressSource) => {
		// typing starts from what was shown, which is mostly right
		if (value === 'CUSTOM' && !customText.trim() && address) {
			customText = address.lines.join('\n');
		}
		source = value;
	};
</script>

<fieldset class="fieldset">
	<legend class="fieldset-legend">{m.address()}</legend>
	<div class="flex flex-wrap gap-4">
		{#each options as option (option.value)}
			<label class="flex cursor-pointer items-center gap-2">
				<input
					type="radio"
					class="radio radio-sm"
					name="{id}-address"
					value={option.value}
					checked={shown === option.value}
					onchange={() => choose(option.value)}
				/>
				{option.label}
			</label>
		{/each}
	</div>
	{#if shown === 'CUSTOM'}
		<textarea
			class="textarea mt-2 w-full max-w-md font-normal"
			rows="5"
			aria-label={m.letterAddressCustom()}
			aria-describedby="{id}-custom-hint"
			bind:value={customText}></textarea>
		<p id="{id}-custom-hint" class="text-base-content/70 text-xs">{m.letterAddressCustomHint()}</p>
	{:else if address}
		<address class="bg-base-200 rounded-box mt-2 p-3 text-sm not-italic">
			{#each address.lines as line, index (index)}
				<div>{line}</div>
			{/each}
		</address>
		{#if problem}
			<p class="bg-warning/20 rounded-box p-2 text-sm">{problems[problem]()}</p>
		{/if}
	{/if}
</fieldset>
