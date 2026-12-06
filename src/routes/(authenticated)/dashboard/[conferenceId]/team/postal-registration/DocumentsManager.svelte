<!--
	@component
	The documents tab of the postal registration (`team/postal-registration?tab=documents`): the conference's application documents in a list,
	the one picked beside it in the editor (`?document=`; none at first, a hint asks to pick one). Content roles add documents (empty or
	copied from the global templates), edit drafts and publish versions. The flow's fixed steps are
	entries too (`#lib/documents/steps`): moved like documents within the limits the flow needs.
-->
<script lang="ts">
	import NoDocumentSelected from '#lib/components/documents/NoDocumentSelected.svelte';
	import { queryParameters } from 'sveltekit-search-params';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { canEditConferenceContent } from '#lib/helpers/teamAccess';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import DocumentList from '#lib/components/documents/DocumentList.svelte';
	import ConferenceDocumentDetail from './ConferenceDocumentDetail.svelte';
	import LoadBoundary from '#lib/components/LoadBoundary.svelte';
	import AddDocumentModal from './AddDocumentModal.svelte';
	import HoverRail from '#lib/components/documents/HoverRail.svelte';
	import { stepOrderIssue } from '#lib/documents/steps';
	import { stepOrderIssueText } from '#lib/documents/stepOrderText';

	let { conferenceId }: { conferenceId: string } = $props();

	const params = queryParameters({ document: true });

	const [documents, access] = $derived(
		await Promise.all([
			client.liveQuery.conferenceDocuments({
				__args: { conferenceId },
				title: true,
				kind: true,
				needsGuardianSignature: true,
				templateId: true,
				step: true,
				draftUpdatedAt: true,
				draftUpdatedById: true,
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
			needsGuardianSignature: document.needsGuardianSignature,
			version: document.currentVersion?.number,
			unpublishedChanges:
				!document.currentVersion ||
				new Date(document.draftUpdatedAt) > new Date(document.currentVersion.createdAt),
			signatures: document.validSignatureCount ?? undefined,
			step: document.step,
			edited: document.draftUpdatedById !== null
		}))
	);
	/** Nothing until one is picked from the list. */
	const selectedId = $derived(documents.find((document) => document.id === params.document)?.id);

	let addOpen = $state(false);

	/** Saves the list's new order, which participants sign in; only a failure is worth a toast. */
	async function reorder(ids: string[]) {
		// refused here already: the flow cannot follow this order
		const byId = new Map(entries.map((entry) => [entry.id, entry]));
		const issue = stepOrderIssue(
			ids.flatMap((id) => {
				const entry = byId.get(id);
				return entry ? [{ ...entry, step: entry.step ?? null }] : [];
			})
		);
		if (issue) {
			toast.error(stepOrderIssueText[issue]());
			throw new Error(issue);
		}
		try {
			await client.mutate.reorderConferenceDocuments({ __args: { conferenceId, ids } });
		} catch (error) {
			toast.error(errorToastMessage(error));
			throw error;
		}
	}
</script>

<div class="flex flex-col gap-6">
	<!-- the tab names the page; the list below has its own heading -->
	<p class="opacity-70">{m.documentsIntro()}</p>

	<div class="flex items-start gap-6">
		<HoverRail pinned={!selectedId}>
			{#snippet children(collapsed)}
				<DocumentList
					documents={entries}
					{selectedId}
					{collapsed}
					onSelect={(id) => (params.document = id)}
					onAdd={canEdit ? () => (addOpen = true) : undefined}
					onReorder={canEdit ? reorder : undefined}
				/>
			{/snippet}
		</HoverRail>

		{#if selectedId}
			<div class="min-w-0 flex-1">
				{#key selectedId}
					<LoadBoundary pendingClass="py-24">
						<ConferenceDocumentDetail
							id={selectedId}
							{conferenceId}
							{canEdit}
							onDeleted={() => (params.document = null)}
						/>
					</LoadBoundary>
				{/key}
			</div>
		{:else}
			<NoDocumentSelected />
		{/if}
	</div>
</div>

<AddDocumentModal
	{conferenceId}
	bind:open={addOpen}
	onCreated={(ids) => (params.document = ids[0] ?? null)}
/>
