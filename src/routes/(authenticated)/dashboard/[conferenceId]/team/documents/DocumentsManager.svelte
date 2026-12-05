<!--
	@component
	The team's documents page (`team/documents`): the conference's application documents in a list,
	the one picked beside it in the editor (`?document=`). Content roles add documents (empty or
	copied from the global templates), edit drafts and publish versions.
-->
<script lang="ts">
	import { queryParameters } from 'sveltekit-search-params';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { canEditConferenceContent } from '#lib/helpers/teamAccess';
	import { m } from '#lib/paraglide/messages';
	import DocumentList from '#lib/components/documents/DocumentList.svelte';
	import ConferenceDocumentDetail from './ConferenceDocumentDetail.svelte';
	import AddDocumentModal from './AddDocumentModal.svelte';

	let { conferenceId }: { conferenceId: string } = $props();

	const params = queryParameters({ document: true });

	const [documents, access] = $derived(
		await Promise.all([
			client.liveQuery.conferenceDocuments({
				__args: { conferenceId },
				title: true,
				kind: true,
				audience: true,
				needsGuardianSignature: true,
				sortOrder: true,
				templateId: true,
				draftUpdatedAt: true,
				validSignatureCount: true,
				currentVersion: { number: true, createdAt: true }
			}),
			fetchTeamAccess(conferenceId)
		])
	);
	const canEdit = $derived(canEditConferenceContent(access));

	const entries = $derived(
		documents.map((document) => ({
			id: document.id,
			title: document.title,
			kind: document.kind,
			audience: document.audience,
			needsGuardianSignature: document.needsGuardianSignature,
			version: document.currentVersion?.number,
			unpublishedChanges:
				!document.currentVersion ||
				new Date(document.draftUpdatedAt) > new Date(document.currentVersion.createdAt),
			signatures: document.validSignatureCount ?? undefined
		}))
	);
	const selectedId = $derived(
		documents.find((document) => document.id === params.document)?.id ?? documents[0]?.id
	);

	let addOpen = $state(false);
</script>

<div class="flex flex-col gap-6">
	<div class="flex flex-col gap-1">
		<h1 class="text-2xl font-bold">{m.documentsTitle()}</h1>
		<p class="max-w-3xl opacity-70">{m.documentsIntro()}</p>
	</div>

	<div class="flex flex-wrap items-start gap-8">
		<div class="max-w-sm min-w-0 grow basis-76">
			<DocumentList
				documents={entries}
				{selectedId}
				onSelect={(id) => (params.document = id)}
				onAdd={canEdit ? () => (addOpen = true) : undefined}
			/>
		</div>

		<div class="min-w-0 grow-999 basis-160">
			{#if selectedId}
				{#key selectedId}
					<ConferenceDocumentDetail
						id={selectedId}
						{conferenceId}
						{canEdit}
						onDeleted={() => (params.document = null)}
					/>
				{/key}
			{:else}
				<p class="bg-base-200 rounded-box p-6 text-center opacity-70">{m.documentsEmpty()}</p>
			{/if}
		</div>
	</div>
</div>

<AddDocumentModal
	{conferenceId}
	bind:open={addOpen}
	onCreated={(ids) => (params.document = ids[0] ?? null)}
/>
