<!--
	@component
	The pages the person's scanners sent that came to nobody, the latest first: a small picture of each,
	why it went wrong, opened large, in a new tab, or dismissed. Each goes by itself after
	`UNASSIGNED_SCAN_DAYS`.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import type { UnassignedscanreasonEnum } from '#lib/api/rumbleClient/client';
	import ConfirmDeleteModal from '#lib/components/ConfirmDeleteModal.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import OpenedScan from '#lib/components/postal/OpenedScan.svelte';
	import ScanThumbnail from '#lib/components/postal/ScanThumbnail.svelte';
	import { UNASSIGNED_SCAN_DAYS } from '#lib/paperScan/limits';
	import { getLocale } from '#lib/paraglide/runtime';
	import { m } from '#lib/paraglide/messages';
	import { genericPromiseToastMessages } from '#lib/utils/toast';

	const queue = $derived(
		await client.liveQuery.myUnassignedScans({
			total: true,
			scans: {
				createdAt: true,
				expiresAt: true,
				scanner: true,
				fileName: true,
				page: true,
				reason: true,
				conferenceTitle: true,
				mimeType: true,
				url: true
			}
		})
	);
	const { total, scans } = $derived(queue);

	const reasonText: Record<UnassignedscanreasonEnum, () => string> = {
		noCode: () => m.unassignedScanReasonNoCode(),
		otherCode: () => m.unassignedScanReasonOtherCode(),
		notRegistered: () => m.unassignedScanReasonNotRegistered(),
		pageUnreadable: () => m.unassignedScanReasonPageUnreadable(),
		failed: () => m.unassignedScanReasonFailed()
	};

	let openId = $state<string>();
	let dismissingAll = $state(false);
	const opened = $derived(scans.find((scan) => scan.id === openId));

	const nameOf = (scan: { fileName: string; page: number }) =>
		m.unassignedScanName({ file: scan.fileName, page: scan.page });
	const dateOf = (date: Date) =>
		date.toLocaleString(getLocale(), { dateStyle: 'medium', timeStyle: 'short' });

	async function dismiss(id: string) {
		if (openId === id) openId = undefined;
		const promise = Promise.resolve(client.mutate.dismissUnassignedScan({ __args: { id } }));
		toast.promise(promise, genericPromiseToastMessages);
		await promise.catch(() => undefined);
	}

	async function dismissAll() {
		const promise = Promise.resolve(client.mutate.dismissAllUnassignedScans());
		toast.promise(promise, genericPromiseToastMessages);
		await promise.catch(() => undefined);
		dismissingAll = false;
	}
</script>

<section class="flex flex-col gap-3" aria-labelledby="unassigned-scans-title">
	<div class="flex flex-wrap items-end justify-between gap-2">
		<div class="flex flex-col gap-1">
			<h2 id="unassigned-scans-title" class="text-xl font-semibold">
				{m.unassignedScansTitle()}
				{#if total > 0}<span class="badge badge-warning ml-1 align-middle">{total}</span>{/if}
			</h2>
			<p class="text-base-content/70 text-sm">
				{m.unassignedScansIntro({ days: UNASSIGNED_SCAN_DAYS })}
			</p>
		</div>
		{#if total > 0}
			<button type="button" class="btn btn-ghost btn-sm" onclick={() => (dismissingAll = true)}>
				<i aria-hidden="true" class="ph-duotone ph-broom"></i>
				{m.unassignedScansDismissAll()}
			</button>
		{/if}
	</div>

	<ul class="flex flex-col gap-2" data-testid="unassigned-scans">
		{#each scans as scan (scan.id)}
			<li class="bg-base-200 rounded-box flex flex-wrap items-start gap-3 p-3">
				<button
					type="button"
					class="bg-base-300 rounded-field flex aspect-[210/297] w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden"
					onclick={() => (openId = scan.id)}
					aria-label={m.unassignedScanOpen({ name: nameOf(scan) })}
				>
					<svelte:boundary>
						<ScanThumbnail url={scan.url} />
						{#snippet pending()}
							<span class="loading loading-spinner loading-sm text-base-content/40"></span>
						{/snippet}
						{#snippet failed()}
							<i
								aria-hidden="true"
								class="ph-duotone {scan.mimeType === 'application/pdf'
									? 'ph-file-pdf'
									: 'ph-file-image'} text-base-content/40 text-2xl"
							></i>
						{/snippet}
					</svelte:boundary>
				</button>
				<div class="flex min-w-48 grow basis-0 flex-col gap-1">
					<span class="font-semibold break-all">{nameOf(scan)}</span>
					<span class="text-sm">{reasonText[scan.reason]()}</span>
					<span class="text-base-content/60 text-xs">
						{m.unassignedScanDelivered({ scanner: scan.scanner, date: dateOf(scan.createdAt) })}
						{#if scan.conferenceTitle}
							· {m.unassignedScanConference({ conference: scan.conferenceTitle })}
						{/if}
						· {m.unassignedScanExpires({
							date: scan.expiresAt.toLocaleDateString(getLocale(), { dateStyle: 'medium' })
						})}
					</span>
				</div>
				<div class="join">
					<a
						class="btn btn-sm btn-square join-item"
						href={scan.url}
						target="_blank"
						rel="noreferrer external"
						aria-label="{nameOf(scan)}: {m.postalScanOpenNewTab()}"
						title={m.postalScanOpenNewTab()}
					>
						<i aria-hidden="true" class="ph-duotone ph-arrow-square-out"></i>
					</a>
					<button
						type="button"
						class="btn btn-sm join-item"
						onclick={() => dismiss(scan.id)}
						aria-label={m.unassignedScanDismissLabel({ name: nameOf(scan) })}
					>
						<i aria-hidden="true" class="ph-duotone ph-check"></i>
						{m.unassignedScanDismiss()}
					</button>
				</div>
			</li>
		{:else}
			<li class="bg-base-200 rounded-box text-base-content/60 px-4 py-3 text-sm">
				{m.unassignedScansNone()}
			</li>
		{/each}
	</ul>
	{#if total > scans.length}
		<p class="text-base-content/60 text-sm">
			{m.unassignedScansMore({ shown: scans.length, total })}
		</p>
	{/if}
</section>

{#if opened}
	<Modal open title={nameOf(opened)} fullWidth onclose={() => (openId = undefined)}>
		<p class="mb-3 text-sm">{reasonText[opened.reason]()}</p>
		<OpenedScan url={opened.url} name={nameOf(opened)} readings={null} />
		{#snippet action()}
			<a class="btn" href={opened.url} target="_blank" rel="noreferrer external">
				<i aria-hidden="true" class="ph-duotone ph-arrow-square-out"></i>
				{m.postalScanOpenNewTab()}
			</a>
			<button type="button" class="btn btn-primary" onclick={() => dismiss(opened.id)}>
				<i aria-hidden="true" class="ph-duotone ph-check"></i>
				{m.unassignedScanDismiss()}
			</button>
		{/snippet}
	</Modal>
{/if}

{#if dismissingAll}
	<ConfirmDeleteModal
		title={m.unassignedScansDismissAllTitle({ count: total })}
		text={m.unassignedScansDismissAllConfirm()}
		onConfirm={dismissAll}
		onClose={() => (dismissingAll = false)}
	/>
{/if}
