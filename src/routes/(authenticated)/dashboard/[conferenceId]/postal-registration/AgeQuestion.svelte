<script lang="ts">
	import { slide } from 'svelte/transition';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import ProfileLink from '#lib/components/ProfileLink.svelte';

	/** Whether the person is of age at the conference, as their birthday says, and if that is right. */
	interface Props {
		/** Nothing to ask without a birthday. */
		age: { ofAge: boolean; text: string; meaning: string } | undefined;
		birthday: Date | null | undefined;
		onConfirm: () => void;
	}

	let { age, birthday, onConfirm }: Props = $props();

	let wrong = $state(false);
	/** The birthday as it is written. */
	const written = $derived(birthday ? new Date(birthday).toLocaleDateString(getLocale()) : '');
</script>

{#if age}
	<div class="alert items-start {age.ofAge ? 'alert-info' : 'alert-warning'}">
		<i aria-hidden="true" class="text-2xl {age.ofAge ? 'ph-fill ph-cake' : 'ph-fill ph-warning'}"
		></i>
		<div class="flex flex-col gap-1">
			<p class="font-semibold">{age.text}</p>
			<p>{age.meaning}</p>
		</div>
	</div>

	<div class="mt-4 flex flex-wrap items-center justify-end gap-2">
		<p class="mr-auto font-semibold">{m.postalRegistrationAgeQuestion()}</p>
		<button type="button" class="btn" aria-pressed={wrong} onclick={() => (wrong = !wrong)}>
			{m.postalRegistrationAgeWrong()}
		</button>
		<button type="button" class="btn btn-primary" onclick={onConfirm}>
			{m.postalRegistrationAgeCorrect()}
			<i aria-hidden="true" class="ph-duotone ph-arrow-down"></i>
		</button>
	</div>

	{#if wrong}
		<div class="mt-4 flex flex-col items-start gap-3" transition:slide={{ duration: 200 }}>
			<p role="status">{m.postalRegistrationAgeWrongHint({ birthday: written })}</p>
			<ProfileLink class="btn" label={m.updateProfile()} />
		</div>
	{/if}
{/if}
