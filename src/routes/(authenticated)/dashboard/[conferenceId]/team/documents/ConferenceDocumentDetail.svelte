<!--
	@component
	One conference document on the team's documents page: its state (published version, signatures),
	the workspace to edit draft and settings, and publish, reset to template and delete.
-->
<script lang="ts">
	import DocumentStatusHeader from './DocumentStatusHeader.svelte';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import { errorToastMessage, genericPromiseToastMessages } from '#lib/utils/toast';
	import { draftContentSchema, EMPTY_DOCUMENT_CONTENT } from '#lib/documents/schema';
	import DocumentWorkspace from '#lib/components/documents/DocumentWorkspace.svelte';
	import { settingsOf } from '#lib/components/documents/documentSettings';
	import PublishDocumentModal from './PublishDocumentModal.svelte';

	interface Props {
		id: string;
		conferenceId: string;
		canEdit: boolean;
		onDeleted: () => void;
	}

	let { id, conferenceId, canEdit, onDeleted }: Props = $props();

	const parseContent = (value: unknown) =>
		draftContentSchema.safeParse(value).data ?? EMPTY_DOCUMENT_CONTENT;

	/** The draft, seeded once: re-reading it while typing would discard the edits. */
	async function loadSeed() {
		const all = await client.query.conferenceDocuments({
			__args: { conferenceId },
			title: true,
			kind: true,
			audience: true,
			needsGuardianSignature: true,
			guardianCount: true,
			guardianText: true,
			sortOrder: true,
			draftContent: true,
			draftUpdatedAt: true
		});
		const row = all.find((document) => document.id === id);
		if (!row) throw new Error('document not found');
		return row;
	}

	let seed = $state(await loadSeed());
	let savedAt = $state(untrack(() => new Date(seed.draftUpdatedAt)));
	let generation = $state(0);

	const documents = $derived(
		await client.liveQuery.conferenceDocuments({
			__args: { conferenceId },
			title: true,
			kind: true,
			templateId: true,
			validSignatureCount: true,
			currentVersion: { number: true, createdAt: true, hash: true }
		})
	);
	const live = $derived(documents.find((document) => document.id === id));
	const referenceDocuments = $derived(
		documents
			.filter((document) => document.kind === 'REFERENCE' && document.id !== id)
			.map((document) => ({ id: document.id, title: document.title }))
	);

	let publishOpen = $state(false);
	let publishContent = $state(EMPTY_DOCUMENT_CONTENT);

	async function save({
		content,
		settings
	}: {
		content?: typeof EMPTY_DOCUMENT_CONTENT;
		settings: Partial<ReturnType<typeof settingsOf>>;
	}) {
		const promise = client.mutate.updateConferenceDocument({
			__args: { id, draftContent: content, expectedDraftUpdatedAt: savedAt, ...settings },
			draftUpdatedAt: true
		});
		toast.promise(promise, genericPromiseToastMessages);
		try {
			savedAt = new Date((await promise).draftUpdatedAt);
			return true;
		} catch {
			return false;
		}
	}

	async function openPublish({
		flush,
		content
	}: {
		flush: () => Promise<boolean>;
		content: typeof EMPTY_DOCUMENT_CONTENT;
	}) {
		if (!(await flush())) return;
		publishContent = content;
		publishOpen = true;
	}

	async function resetToTemplate() {
		if (!(await confirmDialog({ text: m.documentResetConfirm(), danger: true }))) return;
		const promise = client.mutate.resetConferenceDocumentToTemplate({
			__args: { id },
			draftUpdatedAt: true
		});
		toast.promise(promise, genericPromiseToastMessages);
		try {
			await promise;
		} catch {
			return;
		}
		seed = await loadSeed();
		savedAt = new Date(seed.draftUpdatedAt);
		generation += 1;
	}

	async function remove() {
		if (!(await confirmDialog({ text: m.documentDeleteConfirm(), danger: true }))) return;
		const promise = Promise.resolve(client.mutate.deleteConferenceDocument({ __args: { id } }));
		toast.promise(promise, { ...genericPromiseToastMessages, error: errorToastMessage });
		try {
			await promise;
			onDeleted();
		} catch {
			// the toast shows the failure
		}
	}
</script>

<section class="flex flex-col gap-4" aria-labelledby="document-heading">
	<DocumentStatusHeader
		title={live?.title ?? seed.title}
		kind={seed.kind}
		version={live?.currentVersion}
		signatures={live?.validSignatureCount}
	/>

	{#if !canEdit}
		<p class="alert alert-info">{m.documentReadOnly()}</p>
	{:else}
		{#key generation}
			<DocumentWorkspace
				kind={seed.kind}
				initial={{ content: parseContent(seed.draftContent), settings: settingsOf(seed) }}
				{referenceDocuments}
				{save}
			>
				{#snippet actions({ flush, content })}
					{#if live?.templateId}
						<button type="button" class="btn btn-ghost btn-sm" onclick={resetToTemplate}>
							<i aria-hidden="true" class="ph-duotone ph-arrow-u-up-left"></i>
							{m.documentResetToTemplate()}
						</button>
					{/if}
					{#if !live?.currentVersion}
						<button type="button" class="btn btn-ghost btn-sm text-error" onclick={remove}>
							<i aria-hidden="true" class="ph-duotone ph-trash"></i>
							{m.delete()}
						</button>
					{/if}
					<button
						type="button"
						class="btn btn-success btn-sm"
						data-tour="team.documents.publish"
						onclick={() => openPublish({ flush, content })}
					>
						<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
						{m.documentPublish()}
					</button>
				{/snippet}
			</DocumentWorkspace>
		{/key}
	{/if}
</section>

{#if publishOpen}
	<PublishDocumentModal
		bind:open={publishOpen}
		{id}
		{conferenceId}
		kind={seed.kind}
		draft={publishContent}
		signatures={live?.validSignatureCount ?? 0}
		published={!!live?.currentVersion}
	/>
{/if}
