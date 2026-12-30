<script lang="ts">
	import { fetchAllRows, type PageArgs } from '#lib/api/allRows';
	import { liveCount } from '#lib/api/liveCount';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import { genericPromiseToastMessages, errorToastMessage } from '#lib/utils/toast';
	import { toast } from 'svelte-sonner';
	import { onDestroy } from 'svelte';
	import PagedList from '#lib/components/table/PagedList.svelte';
	import { fullName } from './attendanceSession';
	import { downloadCSV } from '#lib/utils/downloadHelpers';
	import {
		sessionPeopleCsvHeader,
		sessionPeopleCsvRow,
		sessionPeopleWhere,
		type ExportedScan
	} from './sessionPeople';

	/**
	 * Everyone scanned in a session, newest first, searchable across the whole session rather than
	 * just this device's scans. Reading whose scan it is is participant care's, as is taking one back,
	 * and so is exporting the list.
	 */
	interface Props {
		sessionId: string;
		/** Names the exported file. */
		sessionName: string;
		/** Brings the person up: in the result beside the camera, or on their user card. */
		onSelect: (userId: string) => void;
		/** After a scan was taken back, so this device lets the person be scanned again. */
		onRemoved?: (userId: string) => void;
	}

	let { sessionId, sessionName, onSelect, onRemoved }: Props = $props();

	const id = $derived(sessionId);

	let typed = $state('');
	/** The search as asked for, a moment after the last keystroke. */
	let search = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	function onInput(value: string) {
		typed = value;
		clearTimeout(timer);
		timer = setTimeout(() => (search = value), 250);
	}

	onDestroy(() => clearTimeout(timer));

	const where = $derived(sessionPeopleWhere({ sessionId: id, search }));

	const fetchPage = (page: PageArgs) =>
		client.liveQuery.attendanceEntries({
			__args: { where, orderBy: { timestamp: 'desc', id: 'desc' }, ...page },
			timestamp: true,
			checkPassed: true,
			conferenceParticipant: {
				accessCardId: true,
				user: { id: true, givenName: true, familyName: true }
			},
			recordedBy: { givenName: true, familyName: true }
		});
	type Entry = Awaited<ReturnType<typeof fetchPage>>[number];

	/** All scans of the session, whatever is searched for: what the export would hold */
	const scanned = $derived(
		await liveCount(
			client.liveQuery.attendanceEntriesCount({ __args: { where: { sessionId: { eq: id } } } })
		)
	);

	let removing = $state<string>();

	async function remove({
		entryId,
		userId,
		name
	}: {
		entryId: string;
		userId: string;
		name: string;
	}) {
		if (!(await confirmDialog({ text: m.sessionPeopleRemoveConfirm({ name }), danger: true })))
			return;
		removing = entryId;
		try {
			const promise = Promise.resolve(
				client.mutate.deleteAttendanceEntry({ __args: { id: entryId } })
			);
			toast.promise(promise, genericPromiseToastMessages);
			await promise;
			onRemoved?.(userId);
		} catch {
			// The toast reports it
		} finally {
			removing = undefined;
		}
	}

	let exporting = $state(false);

	/** Every scan of the session, oldest first, a page at a time; the search does not narrow it. */
	async function exportScans() {
		exporting = true;
		try {
			const scans: ExportedScan[] = await fetchAllRows((page) =>
				client.query.attendanceEntries({
					__args: {
						where: { sessionId: { eq: id } },
						orderBy: { timestamp: 'asc', id: 'asc' },
						...page
					},
					timestamp: true,
					checkPassed: true,
					conferenceParticipant: {
						accessCardId: true,
						user: { id: true, givenName: true, familyName: true, email: true }
					},
					recordedBy: { givenName: true, familyName: true }
				})
			);
			downloadCSV({
				header: sessionPeopleCsvHeader(),
				data: scans.map((scan) => sessionPeopleCsvRow({ scan, formatTime })),
				filename: `${sessionName}_scans.csv`
			});
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			exporting = false;
		}
	}

	const formatTime = (date: Date) =>
		date.toLocaleString(getLocale(), { dateStyle: 'short', timeStyle: 'short' });
</script>

{#snippet personRow(entry: Entry)}
	{@const user = entry.conferenceParticipant.user}
	{@const name = fullName(user) || user.id}
	<li class="bg-base-100 rounded-field flex items-center gap-3 px-3 py-2">
		{#if entry.checkPassed === false}
			<i
				aria-hidden="true"
				class="ph-duotone ph-warning text-warning"
				title={m.scanCheckFailedLogged()}
			></i>
		{:else}
			<i aria-hidden="true" class="ph-duotone ph-check-circle text-success"></i>
		{/if}
		<button
			type="button"
			class="flex min-w-0 grow cursor-pointer flex-col text-left"
			onclick={() => onSelect(user.id)}
		>
			<span class="truncate hover:underline">{name}</span>
			<span class="truncate text-xs text-base-content/60">
				{formatTime(entry.timestamp)} · {m.sessionPeopleRecordedBy({
					name: fullName(entry.recordedBy)
				})}
				{#if entry.conferenceParticipant.accessCardId}
					· <span class="font-mono">{entry.conferenceParticipant.accessCardId}</span>
				{/if}
			</span>
		</button>
		<button
			class="btn btn-ghost btn-xs btn-square text-error shrink-0"
			disabled={removing === entry.id}
			onclick={() => remove({ entryId: entry.id, userId: user.id, name })}
			aria-label={m.sessionPeopleRemove({ name })}
			title={m.sessionPeopleRemove({ name })}
		>
			<i aria-hidden="true" class="ph-duotone ph-trash"></i>
		</button>
	</li>
{/snippet}

<div class="flex flex-col gap-2">
	<div class="flex items-center gap-2">
		<label class="input input-sm grow">
			<i aria-hidden="true" class="ph-duotone ph-magnifying-glass text-base-content/60"></i>
			<input
				type="search"
				class="grow"
				value={typed}
				oninput={(event) => onInput(event.currentTarget.value)}
				placeholder={m.sessionPeopleSearch()}
				aria-label={m.search()}
			/>
		</label>
		<button
			class="btn btn-soft btn-sm shrink-0"
			disabled={exporting || scanned.current === 0}
			onclick={exportScans}
			aria-label={m.exportCsv()}
			title={m.exportCsv()}
		>
			{#if exporting}
				<span class="loading loading-spinner loading-xs"></span>
			{:else}
				<i aria-hidden="true" class="ph-duotone ph-download-simple"></i>
			{/if}
			<span class="hidden sm:inline">{m.exportCsv()}</span>
		</button>
	</div>

	<PagedList
		count={() => client.liveQuery.attendanceEntriesCount({ __args: { where } })}
		page={fetchPage}
		filter={search}
	>
		{#snippet children(entries)}
			<ul class="flex max-h-96 flex-col gap-1 overflow-y-auto">
				{#each entries as entry (entry.id)}
					{@render personRow(entry)}
				{/each}
			</ul>
		{/snippet}
		{#snippet empty()}
			<p class="px-1 text-sm text-base-content/60">
				{search.trim() ? m.sessionPeopleNoMatch() : m.sessionPeopleEmpty()}
			</p>
		{/snippet}
	</PagedList>
</div>
