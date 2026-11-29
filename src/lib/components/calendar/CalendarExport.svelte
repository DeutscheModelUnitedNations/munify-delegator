<script lang="ts">
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import Modal from '#lib/components/Modal.svelte';
	import ActionModal from '#lib/components/ActionModal.svelte';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import { googleCalendarSubscribeUrl, webcalUrl } from './calendarExport';

	/** The schedule's way into calendar apps: one button, a dialog with a subscription link and a one-time download as tabs. */
	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const linkId = $props.id();
	let open = $state(false);
	let confirmReset = $state(false);
	let resetting = $state(false);
	let feedUrl = $state<string>();
	let feedFailed = $state(false);
	let tab = $state<'subscribe' | 'download'>('subscribe');

	/** A scalar mutation answers its value, which the client types as subscribeable. */
	const asLink = (value: unknown) => (typeof value === 'string' ? value : undefined);

	/** Opens the dialog; the download works even when the link cannot be made. */
	async function openDialog() {
		open = true;
		tab = 'subscribe';
		feedFailed = false;
		try {
			feedUrl ??= await Promise.resolve(
				client.mutate.calendarFeedUrl({ __args: { conferenceId } })
			).then(asLink);
		} catch (error) {
			feedFailed = true;
			toast.error(error instanceof Error ? error.message : String(error));
		}
	}

	async function copy() {
		if (!feedUrl) return;
		await navigator.clipboard.writeText(feedUrl);
		toast.success(m.linkCopied());
	}

	async function reset() {
		resetting = true;
		try {
			feedUrl = await Promise.resolve(
				client.mutate.resetCalendarFeedUrl({ __args: { conferenceId } })
			).then(asLink);
			toast.success(m.calendarExportResetDone());
			confirmReset = false;
		} catch (error) {
			toast.error(error instanceof Error ? error.message : String(error));
		} finally {
			resetting = false;
		}
	}
</script>

<button type="button" class="btn btn-sm btn-primary" onclick={openDialog}>
	<i aria-hidden="true" class="ph-duotone ph-calendar-plus"></i>
	{m.calendarExportAdd()}
</button>

<Modal bind:open title={m.calendarExportAdd()}>
	<Tabs>
		<Tab
			title={m.calendarExportSubscribeTab()}
			icon="calendar-check"
			active={tab === 'subscribe'}
			onclick={() => (tab = 'subscribe')}
		/>
		<Tab
			title={m.calendarExportDownloadTab()}
			icon="download-simple"
			active={tab === 'download'}
			onclick={() => (tab = 'download')}
		/>
	</Tabs>
	<div role="tabpanel" class="flex flex-col gap-4">
		{#if tab === 'subscribe'}
			<p>{m.calendarExportExplanation()}</p>
			{#if feedUrl}
				<div class="flex flex-col gap-1">
					<label for={linkId} class="text-sm font-medium">{m.calendarExportLink()}</label>
					<div class="join w-full">
						<input
							id={linkId}
							type="text"
							class="input join-item flex-1 font-mono text-xs"
							value={feedUrl}
							readonly
							onfocus={(event) => event.currentTarget.select()}
						/>
						<button
							type="button"
							class="btn join-item"
							onclick={copy}
							aria-label={m.copy()}
							title={m.copy()}
						>
							<i aria-hidden="true" class="ph-duotone ph-copy"></i>
						</button>
					</div>
				</div>
				<div class="flex flex-wrap gap-2">
					<!-- eslint-disable svelte/no-navigation-without-resolve -- links into calendar apps -->
					<a class="btn btn-sm btn-primary" href={webcalUrl(feedUrl)}>
						<i aria-hidden="true" class="ph-duotone ph-calendar-check"></i>
						{m.calendarExportOpenApp()}
					</a>
					<a
						class="btn btn-sm"
						href={googleCalendarSubscribeUrl(feedUrl)}
						target="_blank"
						rel="noopener noreferrer"
					>
						<i aria-hidden="true" class="ph-duotone ph-google-logo"></i>
						{m.calendarExportGoogle()}
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</div>
				<p class="text-base-content/70 text-sm">{m.calendarExportSecret()}</p>
			{:else if feedFailed}
				<p class="text-error text-sm">{m.calendarExportFeedFailed()}</p>
			{:else}
				<span class="loading loading-dots" aria-label={m.genericToastLoading()}></span>
			{/if}
		{:else}
			<p>{m.calendarExportDownloadHint()}</p>
			<a
				class="btn btn-sm btn-primary self-start"
				href={resolve('/(authenticated)/dashboard/[conferenceId]/calendar/calendar.ics', {
					conferenceId
				})}
				download
			>
				<i aria-hidden="true" class="ph-duotone ph-download-simple"></i>
				{m.calendarExportDownload()}
			</a>
		{/if}
	</div>
	{#snippet action()}
		{#if tab === 'subscribe'}
			<button
				type="button"
				class="btn btn-ghost text-error"
				disabled={!feedUrl}
				onclick={() => (confirmReset = true)}
			>
				{m.calendarExportReset()}
			</button>
		{/if}
		<button type="button" class="btn" onclick={() => (open = false)}>{m.close()}</button>
	{/snippet}
</Modal>

{#if confirmReset}
	<ActionModal
		title={m.calendarExportReset()}
		confirmLabel={m.calendarExportReset()}
		confirmClass="btn-error"
		loading={resetting}
		onConfirm={reset}
		onClose={() => (confirmReset = false)}
	>
		<p class="py-4">{m.calendarExportResetConfirm()}</p>
	</ActionModal>
{/if}
