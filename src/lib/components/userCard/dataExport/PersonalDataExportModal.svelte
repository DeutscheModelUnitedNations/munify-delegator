<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { asText } from '#lib/api/queryHelpers';
	import { m } from '#lib/paraglide/messages';
	import { getLocale, locales, type Locale } from '#lib/paraglide/runtime';
	import { PERSONAL_DATA_EXPORT_DAYS } from '#lib/helpers/personalDataExport';
	import { errorToastMessage } from '#lib/utils/toast';
	import Modal from '../../Modal.svelte';
	import PersonalDataExportList from './PersonalDataExportList.svelte';

	/**
	 * Starts a data export of the person under GDPR Art. 15 (system admins only) and lists theirs.
	 * The export is built in the background; `onRequested` lets the caller watch it after the
	 * modal is closed.
	 */
	interface Props {
		open: boolean;
		userId: string;
		onRequested: (exportId: string) => void;
	}

	let { open = $bindable(), userId, onRequested }: Props = $props();

	/** Each language in its own name. */
	const LANGUAGE_NAMES: Record<Locale, string> = { de: 'Deutsch', en: 'English' };

	let locale = $state<Locale>(getLocale());
	let requesting = $state(false);

	const request = async () => {
		requesting = true;
		try {
			const id = asText(
				await client.mutate.requestPersonalDataExport({ __args: { userId, locale } })
			);
			toast.info(m.dataExportStarted());
			onRequested(id);
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			requesting = false;
		}
	};
</script>

<Modal bind:open title={m.dataExportModalTitle()} wide>
	<div class="flex flex-col gap-4">
		<p class="text-sm">{m.dataExportModalIntro({ days: PERSONAL_DATA_EXPORT_DAYS })}</p>
		<label class="flex flex-col gap-1">
			<span class="text-sm font-medium">{m.dataExportLanguage()}</span>
			<select class="select select-bordered w-full max-w-xs" bind:value={locale}>
				{#each locales as option (option)}
					<option value={option}>{LANGUAGE_NAMES[option]}</option>
				{/each}
			</select>
		</label>
		{#if open}
			<svelte:boundary>
				<PersonalDataExportList {userId} />
				{#snippet pending()}
					<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
				{/snippet}
			</svelte:boundary>
		{/if}
	</div>

	{#snippet action()}
		<button class="btn btn-ghost" onclick={() => (open = false)}>{m.close()}</button>
		<button class="btn btn-primary" disabled={requesting} onclick={request}>
			<i
				aria-hidden="true"
				class="ph-duotone {requesting ? 'ph-spinner-gap animate-spin' : 'ph-file-zip'}"
			></i>
			{m.dataExportStart()}
		</button>
	{/snippet}
</Modal>
