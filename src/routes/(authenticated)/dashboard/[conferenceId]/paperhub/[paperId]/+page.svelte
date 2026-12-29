<script lang="ts">
	import { untrack } from 'svelte';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { fetchMyPaperHubRoles } from '../myPaperHubRoles';
	import { editorContentStore, resolutionStore } from '#lib/components/paper/editor/editorStore';
	import { compareEditorContentHash } from '#lib/components/paper/editor/contentHash';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { toast } from 'svelte-sonner';
	import {
		buildResolutionHeaderData,
		currentEditorContent,
		paperEntityName,
		paperTitle
	} from '../paperDisplay';
	import PaperHeaderCard from '../PaperHeaderCard.svelte';
	import WriteToDelegateButton from '#lib/components/chat/WriteToDelegateButton.svelte';
	import { fetchAnswersInbox } from '#lib/api/chats';
	import { openUserCard } from '#lib/components/userCard/userCardState.svelte.js';
	import PaperContent from '../PaperContent.svelte';
	import { createLoadedPaper } from '../loadedPaper.svelte';
	import { conferenceHeaderInfo } from '../conferenceHeaderInfo';
	import { paperSaveToastMessages, reviewerEditToastMessages } from '../paperSaving';
	import PaperActionBar from './PaperActionBar.svelte';
	import { fetchPaperDetail, type PaperDetail } from './paperDetail';
	import PaperExportButtons from './PaperExportButtons.svelte';
	import PaperReviewSection from './PaperReviewSection.svelte';
	import AuthorConferenceNumber from './AuthorConferenceNumber.svelte';
	import PaperHistory from './PaperHistory.svelte';
	import DiscussionPointsBox from '#lib/components/discussionPoints/DiscussionPointsBox.svelte';
	import PaperDangerZone from './PaperDangerZone.svelte';
	import NoReviewNotice from './NoReviewNotice.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	// The hub's boundary is keyed by pathname, so every paper gets its own page: read the route
	// once. A reactive read made the old page refetch the next paper while it was being torn down,
	// and that pending fetch held the new page on its skeleton (#544).
	const paperId = untrack(() => params.paperId);
	const conferenceId = untrack(() => params.conferenceId);

	const [currentUser, paperData, myRoles] = $derived(
		await Promise.all([
			getCurrentUser(),
			fetchPaperDetail(paperId),
			fetchMyPaperHubRoles(conferenceId)
		])
	);

	// "Write to delegate" is for team members answering an inbox of the chats
	const answersInbox = $derived(
		myRoles.isReviewer
			? await fetchAnswersInbox({
					conferenceId,
					userId: currentUser.sub,
					cares: myRoles.caresForParticipants
				})
			: false
	);

	// View mode detection
	let isAuthor = $derived(paperData?.author.id === currentUser.sub);
	let isReviewer = $derived(myRoles.isReviewer);
	let isSupervisor = $derived(
		myRoles.supervisedDelegationIds.includes(paperData?.delegation.id ?? '')
	);
	let baseViewMode = $derived<'author' | 'reviewer' | 'supervisor'>(
		isAuthor ? 'author' : isReviewer ? 'reviewer' : isSupervisor ? 'supervisor' : 'author'
	);

	// Edit mode toggle for reviewers
	let reviewerEditMode = $state(false);
	let editorEditable = $derived(baseViewMode === 'author' || reviewerEditMode);

	const loaded = createLoadedPaper();

	// Only the latest version is fetched, ordered newest first.
	let latestVersion = $derived(paperData?.versions.at(0));
	let versionNumber = $derived(latestVersion?.version ?? 0);

	// Initialize stores when paper data arrives
	$effect(() => {
		if (paperData) {
			loaded.loadIfNew({ paper: paperData, latestContent: latestVersion?.content });
		}
	});

	const conferenceInfo = $derived(await conferenceHeaderInfo(paperData?.conference));

	let resolutionHeaderData = $derived(
		paperData
			? buildResolutionHeaderData({ paper: paperData, conference: conferenceInfo })
			: undefined
	);

	// Get the current content from the correct store based on paper type
	let currentContent = $derived(
		paperData?.type === 'WORKING_PAPER' ? resolutionStore.snapshot : $editorContentStore
	);

	let hasCurrentContent = $derived(currentContent !== undefined && currentContent !== null);
	let latestContentHash = $derived(latestVersion?.contentHash);

	let unsavedChanges = $state(false);

	$effect(() => {
		if (paperData && hasCurrentContent && !loaded.validationError) {
			let outdated = false;
			compareEditorContentHash({
				content: currentContent,
				hash: latestContentHash
			}).then((areEqual) => {
				if (!outdated) unsavedChanges = !areEqual;
			});
			// Hashes may finish out of order: only the one of the current content counts
			return () => {
				outdated = true;
			};
		}
	});

	const saveFile = async (submit: boolean) => {
		if (!paperData) return;

		const reviewerEdit = reviewerEditMode;
		const promise = client.mutate.updatePaper({
			__args: {
				paperId: paperData.id,
				content: currentEditorContent(paperData.type),
				// A reviewer's edit keeps the status; only the author drafts or submits
				status: reviewerEdit ? undefined : submit ? 'SUBMITTED' : 'DRAFT'
			},
			id: true
		});
		toast.promise(
			promise,
			reviewerEdit ? reviewerEditToastMessages() : paperSaveToastMessages(submit)
		);
		try {
			await promise;
		} catch {
			// the toast told; a reviewer stays in the edit to try again
			return;
		}
		// A reviewer's saved edit ends it: back to the paper and the review form
		if (reviewerEdit) reviewerEditMode = false;
	};

	// Quote selection state for reviewers
	let quoteToInsert = $state<string | null>(null);

	const handleQuoteSelection = (text: string) => {
		quoteToInsert = text;
	};

	const clearQuote = () => {
		quoteToInsert = null;
	};

	// Paper editor container reference for cite navigation
	let paperEditorContainer = $state<HTMLElement | null>(null);

	let deleteConfirmationExpected = $derived(
		paperData ? `${paperTitle(paperData)} - ${paperEntityName(paperData.delegation) ?? ''}` : ''
	);
</script>

{#snippet actionBar()}
	{#if baseViewMode !== 'supervisor'}
		<PaperActionBar
			status={paperData?.status ?? 'DRAFT'}
			viewMode={baseViewMode}
			{isReviewer}
			bind:reviewerEditMode
			{unsavedChanges}
			onSave={saveFile}
		/>
	{/if}
{/snippet}

{#snippet paperHeader(paper: PaperDetail)}
	<PaperHeaderCard
		{paper}
		status={paper.status}
		{versionNumber}
		createdAt={paper.createdAt}
		footer={baseViewMode === 'supervisor' ? undefined : actionBar}
	>
		{#snippet meta()}
			{#if baseViewMode === 'reviewer'}
				<AuthorConferenceNumber paperId={paper.id} />
			{/if}
		{/snippet}
		{#snippet actions()}
			{#if baseViewMode === 'reviewer' && answersInbox && paper.authorParticipantId}
				<WriteToDelegateButton
					{conferenceId}
					participantId={paper.authorParticipantId}
					paperId={paper.id}
				/>
			{/if}
			<!-- The card is for participant care (and admins), like its page -->
			{#if baseViewMode === 'reviewer' && myRoles.caresForParticipants}
				<button
					type="button"
					class="btn btn-sm"
					onclick={() => openUserCard(paper.author.id)}
					data-testid="open-participant-card"
				>
					<i aria-hidden="true" class="ph-duotone ph-address-book"></i>
					{m.paperOpenParticipantCard()}
				</button>
			{/if}
			<PaperExportButtons {paper} {conferenceId} {resolutionHeaderData} />
		{/snippet}
	</PaperHeaderCard>

	{#if baseViewMode === 'supervisor'}
		<!-- Supervisor Read-Only Banner -->
		<div class="alert alert-info" data-tour="paperhub.paper.supervisor-notice">
			<i aria-hidden="true" class="ph-duotone ph-chalkboard-teacher"></i>
			<span>{m.readOnlyViewSupervisor()}</span>
		</div>
	{/if}
{/snippet}

{#snippet paperBody(paper: PaperDetail)}
	<!-- Paper, review and history share one centred reading column; the header above stays wide -->
	<div class="w-full max-w-3xl mx-auto flex flex-col gap-4">
		<!-- Sent back without a review: why, and what to do now (authors and supervisors) -->
		{#if baseViewMode !== 'reviewer' && paper.status === 'NOT_REVIEWED'}
			<NoReviewNotice paperId={paper.id} {conferenceId} type={paper.type} forAuthor={isAuthor} />
		{/if}
		<!-- What papers on the agenda item should answer: for writing and for reviewing -->
		{#if paper.agendaItem && paper.agendaItem.discussionPoints.length > 0}
			<div data-tour="paperhub.paper.discussion-points">
				<DiscussionPointsBox points={paper.agendaItem.discussionPoints} />
			</div>
		{/if}
		<!-- Paper Editor - key forces re-creation when paper or editable changes -->
		<div bind:this={paperEditorContainer} data-tour="paperhub.paper.content">
			{#key `${paper.id}-${editorEditable}`}
				<PaperContent
					{paper}
					{loaded}
					editable={editorEditable}
					headerData={resolutionHeaderData}
					onQuoteSelection={baseViewMode === 'reviewer' ? handleQuoteSelection : undefined}
				/>
			{/key}
		</div>

		{#if baseViewMode === 'reviewer'}
			<!-- Review form, followed by the history -->
			{#key paper.id}
				<PaperReviewSection
					paperId={paper.id}
					{conferenceId}
					currentStatus={paper.status}
					latestVersion={versionNumber}
					quoteToInsert={quoteToInsert ?? undefined}
					onQuoteInserted={clearQuote}
					paperContainer={paperEditorContainer}
					agendaItemId={paper.agendaItem?.id}
				/>
			{/key}
		{:else}
			<!-- History for authors and supervisors (versions + reviews) -->
			<PaperHistory
				paperId={paper.id}
				{conferenceId}
				paperContainer={paperEditorContainer}
				showReviewText={isAuthor}
			/>
		{/if}
	</div>
{/snippet}

<div class="flex flex-col gap-4 w-full">
	{#if paperData}
		{@render paperHeader(paperData)}
	{:else}
		<div>
			<i aria-hidden="true" class="ph-duotone ph-spinner-gap animate-spin text-3xl"></i>
		</div>
	{/if}
	{#if loaded.initialized && paperData}
		{@render paperBody(paperData)}
	{:else}
		<div class="mt-6 w-full h-12 skeleton"></div>
	{/if}

	<!-- Hidden Danger Zone: the paper team, or the author while it is still a draft -->
	{#if paperData && (isReviewer || (isAuthor && paperData.status === 'DRAFT'))}
		<PaperDangerZone
			paperId={paperData.id}
			{conferenceId}
			confirmationText={deleteConfirmationExpected}
		/>
	{/if}
</div>

{#if unsavedChanges}
	<!-- On phones it sits at the bottom, where it does not cover the header -->
	<div class="fixed z-50 bottom-4 left-4 sm:bottom-auto sm:left-auto sm:top-4 sm:right-4">
		<div
			class="bg-warning p-2 sm:p-4 rounded-box shadow-lg tooltip tooltip-right sm:tooltip-left tooltip-warning"
			data-tip={m.paperNotSavedAlert()}
		>
			<i aria-hidden="true" class="ph-duotone ph-warning icon-beat-fade text-2xl sm:text-4xl"></i>
			<span class="sr-only">{m.paperNotSavedAlert()}</span>
		</div>
	</div>
{/if}
