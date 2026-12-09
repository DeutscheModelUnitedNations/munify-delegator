<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import ProfileLink from '#lib/components/ProfileLink.svelte';
	import PersonalDetails from './PersonalDetails.svelte';
	import { detailsFingerprint, type PostalDetails } from './postalDetails';

	/** The person checks what the documents print about them. */
	interface Props {
		details: PostalDetails;
		onConfirm: () => void;
		/** On a device in kiosk mode the profile is out of reach: the team corrects it. */
		kiosk?: boolean;
	}

	let { details, onConfirm, kiosk = false }: Props = $props();

	/** Whether nothing the documents need is missing. */
	const complete = $derived(detailsFingerprint(details) !== undefined);
</script>

{#if complete}
	<p class="mb-4">{m.checkYourAddressAndBirthday()}</p>
	<PersonalDetails {details} />
{:else}
	<div role="alert" class="alert alert-warning">
		<i aria-hidden="true" class="ph-fill ph-warning text-2xl"></i>
		<span>{m.completeAddressAndBirthdayForPostalRegistration()}</span>
	</div>
{/if}

<div class="mt-4 flex flex-wrap justify-end gap-2">
	{#if kiosk}
		<p class="text-base-content/70 mr-auto self-center text-sm">{m.kioskDetailsWrong()}</p>
	{:else}
		<ProfileLink class="btn {complete ? 'btn-ghost' : 'btn-primary'}" label={m.updateProfile()} />
	{/if}
	{#if complete}
		<button type="button" class="btn btn-primary" onclick={onConfirm}>
			{m.postalRegistrationDetailsCorrect()}
			<i aria-hidden="true" class="ph-duotone ph-arrow-down"></i>
		</button>
	{/if}
</div>
