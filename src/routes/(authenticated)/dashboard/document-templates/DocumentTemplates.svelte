<!--
	@component
	The global templates (system admins): a list and the picked template in the documents editor.
	Templates have no versions; a change reaches conferences created afterwards, and existing ones
	through "reset to template" or "add from template".
-->
<script lang="ts">
	import NoDocumentSelected from '#lib/components/documents/NoDocumentSelected.svelte';
	import { queryParameters } from 'sveltekit-search-params';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import Modal from '#lib/components/Modal.svelte';
	import { documentKindLabel } from '#lib/components/documents/labels';
	import { errorToastMessage, genericPromiseToastMessages } from '#lib/utils/toast';
	import {
		DOCUMENT_KINDS,
		draftContentSchema,
		EMPTY_DOCUMENT_CONTENT,
		type DocumentContent,
		type DocumentKind
	} from '#lib/documents/schema';
	import DocumentList from '#lib/components/documents/DocumentList.svelte';
	import DocumentWorkspace from '#lib/components/documents/DocumentWorkspace.svelte';
	import HoverRail from '#lib/components/documents/HoverRail.svelte';
	import LoadError from '#lib/components/LoadError.svelte';
	import { settingsOf, type DocumentSettings } from '#lib/components/documents/documentSettings';

	const params = queryParameters({ template: true });

	const templates = $derived(
		await client.liveQuery.documentTemplates({
			title: true,
			kind: true
		})
	);
	/** Nothing until one is picked from the list. */
	const selectedId = $derived(templates.find((template) => template.id === params.template)?.id);
	const referenceDocuments = $derived(
		templates
			.filter((template) => template.kind === 'REFERENCE' && template.id !== selectedId)
			.map((template) => ({ id: template.id, title: template.title }))
	);

	/** The picked template, seeded once per pick: re-reading while typing would discard edits. */
	async function loadSeed(id: string) {
		const all = await client.query.documentTemplates({
			title: true,
			kind: true,
			guardiansSign: true,
			content: true
		});
		return all.find((template) => template.id === id);
	}

	const parseContent = (value: unknown) =>
		draftContentSchema.safeParse(value).data ?? EMPTY_DOCUMENT_CONTENT;

	let createOpen = $state(false);
	/** Raised by "try again" when a template failed to load, which loads it afresh. */
	let retry = $state(0);
	let newTitle = $state('');
	let newKind = $state<DocumentKind>('SIGNED');

	async function create() {
		const promise = client.mutate.createDocumentTemplate({
			__args: { title: newTitle.trim(), kind: newKind },
			id: true
		});
		toast.promise(promise, genericPromiseToastMessages);
		const created = await promise;
		createOpen = false;
		newTitle = '';
		params.template = created.id;
	}

	async function save({
		id,
		content,
		settings
	}: {
		id: string;
		content?: DocumentContent;
		settings: Partial<DocumentSettings>;
	}) {
		const promise = client.mutate.updateDocumentTemplate({
			__args: { id, content, ...settings },
			updatedAt: true
		});
		try {
			await promise;
			return true;
		} catch (error) {
			// saved automatically: only a failure is worth a toast
			toast.error(errorToastMessage(error));
			return false;
		}
	}

	async function remove(id: string) {
		if (!(await confirmDialog({ text: m.documentTemplateDeleteConfirm(), danger: true }))) return;
		const promise = Promise.resolve(client.mutate.deleteDocumentTemplate({ __args: { id } }));
		toast.promise(promise, genericPromiseToastMessages);
		await promise;
		params.template = null;
	}

	/** Saves the list's new order; only a failure is worth a toast. */
	async function reorder(ids: string[]) {
		try {
			await client.mutate.reorderDocumentTemplates({ __args: { ids } });
		} catch (error) {
			toast.error(errorToastMessage(error));
			throw error;
		}
	}
</script>

<div class="flex items-start gap-6">
	<HoverRail pinned={!selectedId}>
		{#snippet children(collapsed)}
			<DocumentList
				documents={templates}
				{selectedId}
				{collapsed}
				versioned={false}
				onSelect={(id) => (params.template = id)}
				onAdd={() => (createOpen = true)}
				onReorder={reorder}
			/>
		{/snippet}
	</HoverRail>
	{#if selectedId}
		<div class="min-w-0 flex-1">
			{#key `${selectedId}:${retry}`}
				{@const id = selectedId}
				{#await loadSeed(id)}
					<div class="flex items-center justify-center py-24">
						<span class="loading loading-spinner" aria-label={m.genericToastLoading()}></span>
					</div>
				{:then seed}
					{#if seed}
						<DocumentWorkspace
							kind={seed.kind}
							initial={{ content: parseContent(seed.content), settings: settingsOf(seed) }}
							{referenceDocuments}
							save={(change) => save({ id, ...change })}
							guardiansSetting={seed.kind === 'SIGNED'}
						>
							{#snippet menuActions()}
								<li>
									<button type="button" class="text-error" onclick={() => remove(id)}>
										<i aria-hidden="true" class="ph-duotone ph-trash"></i>
										{m.delete()}
									</button>
								</li>
							{/snippet}
						</DocumentWorkspace>
					{/if}
				{:catch}
					<LoadError onretry={() => (retry += 1)} />
				{/await}
			{/key}
		</div>
	{:else}
		<NoDocumentSelected />
	{/if}
</div>

<Modal bind:open={createOpen} title={m.documentAdd()}>
	<div class="flex flex-col gap-4">
		<label class="floating-label">
			<span>{m.documentTitle()}</span>
			<input class="input w-full" placeholder={m.documentTitle()} bind:value={newTitle} />
		</label>
		<label class="label">
			{m.documentKind()}
			<select class="select select-sm w-auto" bind:value={newKind}>
				{#each DOCUMENT_KINDS as option (option)}
					<option value={option}>{documentKindLabel[option]()}</option>
				{/each}
			</select>
		</label>
	</div>
	{#snippet action()}
		<button class="btn" onclick={() => (createOpen = false)}>{m.cancel()}</button>
		<button class="btn btn-primary" disabled={!newTitle.trim()} onclick={create}>
			<i aria-hidden="true" class="ph-duotone ph-plus"></i>
			{m.create()}
		</button>
	{/snippet}
</Modal>
