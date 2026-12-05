<!--
	@component
	The global templates (system admins): a list and the picked template in the documents editor.
	Templates have no versions; a change reaches conferences created afterwards, and existing ones
	through "reset to template" or "add from template".
-->
<script lang="ts">
	import { queryParameters } from 'sveltekit-search-params';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import Modal from '#lib/components/Modal.svelte';
	import { documentKindLabel } from '#lib/components/documents/labels';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import {
		DOCUMENT_KINDS,
		draftContentSchema,
		EMPTY_DOCUMENT_CONTENT,
		type DocumentContent,
		type DocumentKind
	} from '#lib/documents/schema';
	import DocumentList from '#lib/components/documents/DocumentList.svelte';
	import DocumentWorkspace from '#lib/components/documents/DocumentWorkspace.svelte';
	import { settingsOf, type DocumentSettings } from '#lib/components/documents/documentSettings';

	const params = queryParameters({ template: true });

	const templates = $derived(
		await client.liveQuery.documentTemplates({
			title: true,
			kind: true,
			audience: true,
			needsGuardianSignature: true,
			sortOrder: true
		})
	);
	const selectedId = $derived(
		templates.find((template) => template.id === params.template)?.id ?? templates[0]?.id
	);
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
			audience: true,
			needsGuardianSignature: true,
			guardianCount: true,
			guardianText: true,
			sortOrder: true,
			content: true
		});
		return all.find((template) => template.id === id);
	}

	const parseContent = (value: unknown) =>
		draftContentSchema.safeParse(value).data ?? EMPTY_DOCUMENT_CONTENT;

	let createOpen = $state(false);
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
		toast.promise(promise, genericPromiseToastMessages);
		try {
			await promise;
			return true;
		} catch {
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
</script>

<div class="flex flex-wrap items-start gap-8">
	<div class="max-w-sm min-w-0 grow basis-76">
		<DocumentList
			documents={templates}
			{selectedId}
			versioned={false}
			onSelect={(id) => (params.template = id)}
			onAdd={() => (createOpen = true)}
		/>
	</div>
	<div class="min-w-0 grow-999 basis-160">
		{#if selectedId}
			{#key selectedId}
				{@const id = selectedId}
				{#await loadSeed(id) then seed}
					{#if seed}
						<DocumentWorkspace
							kind={seed.kind}
							initial={{ content: parseContent(seed.content), settings: settingsOf(seed) }}
							{referenceDocuments}
							save={(change) => save({ id, ...change })}
						>
							{#snippet actions()}
								<button
									type="button"
									class="btn btn-ghost btn-sm text-error"
									onclick={() => remove(id)}
								>
									<i aria-hidden="true" class="ph-duotone ph-trash"></i>
									{m.delete()}
								</button>
							{/snippet}
						</DocumentWorkspace>
					{/if}
				{/await}
			{/key}
		{:else}
			<p class="bg-base-200 rounded-box p-6 text-center opacity-70">{m.documentsEmpty()}</p>
		{/if}
	</div>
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
