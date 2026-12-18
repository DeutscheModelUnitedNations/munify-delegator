<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { asText } from '#lib/api/queryHelpers';
	import { m } from '#lib/paraglide/messages';
	import { locales, type Locale } from '#lib/paraglide/runtime';
	import { downloadPDF } from '#lib/utils/downloadHelpers';
	import { errorToastMessage } from '#lib/utils/toast';
	import Modal from '../../Modal.svelte';
	import LocaleSelect from '../../LocaleSelect.svelte';
	import InvitationLetterPeople from './InvitationLetterPeople.svelte';
	import InvitationLetterAddress from './InvitationLetterAddress.svelte';
	import { base64Bytes, letterFileName } from './letterDownload';

	/**
	 * Builds an invitation letter for a visa application to the person: who it names, which
	 * address it goes to and its language. The API signs it with the caller's name.
	 */
	interface Props {
		open: boolean;
		conferenceId: string;
		userId: string;
		/** The recipient's name, for the file */
		recipientName: string;
	}

	let { open = $bindable(), conferenceId, userId, recipientName }: Props = $props();

	// A seed: the modal is mounted per person and the team's picks must survive any refresh
	const options = await client.query.invitationLetterOptions({
		__args: untrack(() => ({ conferenceId, userId })),
		defaultLocale: true,
		assignmentReleased: true,
		defaultAddressSource: true,
		schoolAddress: { lines: true, missing: true },
		personalAddress: { lines: true, missing: true },
		people: { userId: true, name: true, hasBirthday: true, role: true, ticked: true }
	});

	const selected = new SvelteSet(
		options.people.filter((person) => person.ticked).map((person) => person.userId)
	);
	let locale = $state<Locale>(locales.find((option) => option === options.defaultLocale) ?? 'en');
	let addressSource = $state(options.defaultAddressSource);
	let downloading = $state(false);

	const download = async () => {
		if (selected.size === 0) return;
		downloading = true;
		try {
			const pdf = asText(
				await client.mutate.invitationLetterPdf({
					__args: {
						conferenceId,
						recipientUserId: userId,
						// in the order the dialog lists them
						userIds: options.people.map((person) => person.userId).filter((id) => selected.has(id)),
						locale,
						addressSource
					}
				})
			);
			downloadPDF({ bytes: base64Bytes(pdf), filename: letterFileName(recipientName) });
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			downloading = false;
		}
	};
</script>

<Modal bind:open title={m.invitationLetterTitle()} wide>
	<div class="flex flex-col gap-5">
		<p class="text-sm">{m.invitationLetterIntro()}</p>
		<InvitationLetterPeople
			people={options.people}
			recipientUserId={userId}
			{selected}
			assignmentReleased={options.assignmentReleased}
		/>
		<InvitationLetterAddress
			bind:source={addressSource}
			schoolAddress={options.schoolAddress}
			personalAddress={options.personalAddress}
		/>
		<LocaleSelect bind:value={locale} label={m.language()} />
	</div>

	{#snippet action()}
		<button class="btn btn-ghost" onclick={() => (open = false)}>{m.close()}</button>
		<button
			class="btn btn-primary"
			disabled={downloading || selected.size === 0}
			onclick={download}
		>
			<i
				aria-hidden="true"
				class="ph-duotone {downloading ? 'ph-spinner-gap animate-spin' : 'ph-file-pdf'}"
			></i>
			{m.invitationLetterDownload()}
		</button>
	{/snippet}
</Modal>
