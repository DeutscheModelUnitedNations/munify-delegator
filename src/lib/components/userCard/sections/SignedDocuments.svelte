<!--
	@component
	A person's application documents in the user card (`docs/plans/digital-documents.md`): each
	document's status, when it was signed and its PDF, and a minor's guardian sheet with what was read
	of each guardian's lines, which participant care settles by hand.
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
	import GuardianSheetReadings from './GuardianSheetReadings.svelte';

	interface Props {
		conferenceId: string;
		participantId: string;
	}

	let { conferenceId, participantId }: Props = $props();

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
				documentSignatures: {
					documentId: true,
					via: true,
					signedAt: true,
					invalidatedAt: true,
					pdfFile: { url: true, fileName: true }
				},
				guardianSheets: {
					guardianNames: true,
					supersededAt: true,
					createdAt: true,
					pdfFile: { url: true, fileName: true },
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
	/** Documents the person is asked, and those asking nobody they hold a signature of (a record). */
	const rows = $derived(
		statuses
			.filter((entry) => entry.status !== 'NOT_REQUIRED' || validSignatureOf(entry.documentId))
			.map((entry) => ({
				documentId: entry.documentId,
				status: asDocumentStatus(entry.status),
				title: documents.find((document) => document.id === entry.documentId)?.title ?? '',
				signature: validSignatureOf(entry.documentId),
				review: participant?.documentReviews.find(
					(review) => review.documentId === entry.documentId
				)?.review
			}))
	);
	const sheet = $derived(participant?.guardianSheets.find((candidate) => !candidate.supersededAt));
	const titleOf = (documentId: string) =>
		documents.find((document) => document.id === documentId)?.title ?? '';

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

<Section icon="signature" title={m.userCardSignedDocuments()}>
	{#if rows.length === 0}
		<Empty icon="info" text={m.userCardDocumentsNone()} />
	{:else}
		<ul class="flex flex-col gap-2">
			{#each rows as row (row.documentId)}
				<SignedDocumentRow
					{participantId}
					title={row.title}
					status={row.status}
					signature={row.signature}
					review={row.review}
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

	{#if sheet}<GuardianSheetReadings {sheet} {titleOf} {canSettle} />
	{/if}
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
