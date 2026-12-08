<!--
	@component
	A person's application documents in the user card (`docs/plans/digital-documents.md`): a row per
	document (`SignedDocumentRow`) with its status, signature, PDF, answers and, for a minor, what was
	read of each guardian's lines; below, the current guardian sheet's download and their post
	(`post`).
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';
	import { asDocumentStatus } from '#lib/components/documents/labels';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { canManageParticipants } from '#lib/helpers/teamAccess';
	import ActionModal from '#lib/components/ActionModal.svelte';
	import Section from '../ui/Section.svelte';
	import PaperSignatureModal from './PaperSignatureModal.svelte';
	import Empty from '../ui/Empty.svelte';
	import SignedDocumentRow from './SignedDocumentRow.svelte';
	import type { DocumentReview } from '#lib/documents/status';
	import GuardianSheetButton from '#lib/components/documents/GuardianSheetButton.svelte';
	import Row from '../ui/Row.svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		conferenceId: string;
		participantId: string;
		/** Beside the title: how many are done */
		subtitle?: string;
		/** Beside the title, after the count: where their post is, where they go by post */
		badge?: Snippet;
		/** Above the documents: the number the originals are filed under, where they go by post */
		filing?: Snippet;
		/** Below the documents: their post, where they go by post */
		post?: Snippet;
	}

	let { conferenceId, participantId, subtitle, badge, filing, post }: Props = $props();

	const [statuses, documents, [participant], teamAccess] = $derived(
		await Promise.all([
			client.liveQuery.documentStatuses({
				__args: { conferenceId, participantIds: [participantId] },
				documentId: true,
				status: true
			}),
			client.liveQuery.conferenceDocuments({
				__args: { conferenceId },
				title: true,
				kind: true,
				sortOrder: true
			}),
			client.liveQuery.conferenceParticipants({
				__args: { where: { id: { eq: participantId } } },
				documentReviews: { documentId: true, review: true },
				documentProgress: { documentId: true },
				documentSignatures: {
					documentId: true,
					via: true,
					signedAt: true,
					invalidatedAt: true,
					invalidatedReason: true,
					pdfFile: { url: true, fileName: true }
				},
				guardianSheets: {
					guardianNames: true,
					supersededAt: true,
					signatures: { signature: { documentId: true } },
					readings: {
						documentId: true,
						guardianIndex: true,
						signed: true,
						placeDate: true,
						source: true
					}
				}
			}),
			fetchTeamAccess(conferenceId)
		])
	);
	/** Participant care settles guardian readings. */
	const canSettle = $derived(canManageParticipants(teamAccess));

	const validSignatureOf = (documentId: string) =>
		participant?.documentSignatures.find(
			(signature) => signature.documentId === documentId && !signature.invalidatedAt
		);
	/** The signature taken back last, for saying why the person signs again. */
	const takenBackOf = (documentId: string) =>
		participant?.documentSignatures
			.filter((signature) => signature.documentId === documentId && signature.invalidatedAt)
			.toSorted(
				(a, b) =>
					new Date(b.invalidatedAt ?? 0).getTime() - new Date(a.invalidatedAt ?? 0).getTime()
			)
			.map(({ invalidatedAt, invalidatedReason }) =>
				invalidatedAt ? { invalidatedAt, invalidatedReason } : undefined
			)
			.at(0);
	const sheet = $derived(participant?.guardianSheets.find((candidate) => !candidate.supersededAt));
	/** The guardians' lines of a document the current sheet covers. */
	const guardiansOf = (documentId: string) =>
		sheet?.signatures.some(({ signature }) => signature.documentId === documentId)
			? {
					sheetId: sheet.id,
					names: sheet.guardianNames,
					readings: sheet.readings.filter((reading) => reading.documentId === documentId)
				}
			: undefined;
	/** Documents the person is asked, and those asking nobody they hold a signature of (a record). */
	const rows = $derived(
		statuses
			.filter((entry) => entry.status !== 'NOT_REQUIRED' || validSignatureOf(entry.documentId))
			.map((entry) => ({
				documentId: entry.documentId,
				status: asDocumentStatus(entry.status),
				title: documents.find((document) => document.id === entry.documentId)?.title ?? '',
				signature: validSignatureOf(entry.documentId),
				saved: !!participant?.documentProgress.some(
					(progress) => progress.documentId === entry.documentId
				),
				takenBack: takenBackOf(entry.documentId),
				guardians: guardiansOf(entry.documentId),
				review: participant?.documentReviews.find(
					(review) => review.documentId === entry.documentId
				)?.review
			}))
	);

	let paperFor = $state<string | undefined>();
	let invalidating = $state<{ signatureId: string; title: string } | undefined>();
	let busy = $state(false);

	async function act(run: () => Promise<unknown>) {
		busy = true;
		try {
			await run();
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		} finally {
			busy = false;
		}
	}

	const review = ({ documentId, value }: { documentId: string; value: DocumentReview | null }) =>
		act(() =>
			Promise.resolve(
				client.mutate.setDocumentReview({ __args: { participantId, documentId, review: value } })
			)
		);

	const invalidate = (signatureId: string) =>
		act(async () => {
			await client.mutate.invalidateDocumentSignature({
				__args: { signatureId },
				invalidatedAt: true
			});
			invalidating = undefined;
		});
</script>

<Section icon="signature" title={m.userCardSignedDocuments()} {subtitle} actions={badge}>
	{#if filing}
		<div class="border-base-content/10 mb-1 border-b pb-3">{@render filing()}</div>
	{/if}
	{#if rows.length === 0}
		<Empty icon="info" text={m.userCardDocumentsNone()} />
	{:else}
		<ul class="divide-base-content/10 flex flex-col divide-y">
			{#each rows as row (row.documentId)}
				<SignedDocumentRow
					{participantId}
					documentId={row.documentId}
					title={row.title}
					status={row.status}
					signature={row.signature}
					saved={row.saved}
					takenBack={row.takenBack}
					review={row.review}
					guardians={row.guardians}
					{canSettle}
					{busy}
					onReview={(value) => void review({ documentId: row.documentId, value })}
					onInvalidate={() =>
						row.signature && (invalidating = { signatureId: row.signature.id, title: row.title })}
					onRecordPaper={() => (paperFor = row.documentId)}
				/>
			{/each}
		</ul>
	{/if}

	{#if sheet}
		<div class="border-base-content/10 border-t">
			<Row icon="users" title={m.userCardGuardianSheet()}>
				{sheet.guardianNames.join(', ')}
				{#snippet actions()}
					<GuardianSheetButton
						{conferenceId}
						sheetId={sheet.id}
						class="link link-hover text-base-content/70 inline-flex items-center gap-1 text-sm"
					/>
				{/snippet}
			</Row>
		</div>
	{/if}
	{@render post?.()}
</Section>

{#if paperFor}
	<PaperSignatureModal
		{conferenceId}
		{participantId}
		documentId={paperFor}
		onClose={() => (paperFor = undefined)}
	/>
{/if}
{#if invalidating}
	{@const target = invalidating}
	<ActionModal
		title={m.documentInvalidate()}
		confirmLabel={m.documentInvalidate()}
		confirmClass="btn-warning"
		loading={busy}
		onConfirm={() => void invalidate(target.signatureId)}
		onClose={() => (invalidating = undefined)}
	>
		<p>{m.documentInvalidateConfirm({ title: target.title })}</p>
	</ActionModal>
{/if}
