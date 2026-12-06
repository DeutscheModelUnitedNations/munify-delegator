<!--
	@component
	A document the person signed, read only: the version they signed with their answers, loaded
	when it is opened under its done step.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import DocumentView from '#lib/components/documents/DocumentView.svelte';
	import { rawAnswersSchema } from '#lib/documents/answers';
	import type { DocumentFacts } from '#lib/documents/conditions';
	import type { DocumentPlaceholderValues } from '#lib/documents/fingerprint';
	import { parseDocumentContent } from '#lib/documents/schema';

	interface Props {
		conferenceId: string;
		userId: string;
		documentId: string;
		facts: DocumentFacts;
		placeholders: DocumentPlaceholderValues;
	}

	let { conferenceId, userId, documentId, facts, placeholders }: Props = $props();

	const [participant] = $derived(
		await client.liveQuery.conferenceParticipants({
			__args: { where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } } },
			documentSignatures: {
				__args: { where: { documentId: { eq: documentId } } },
				invalidatedAt: true,
				answers: true,
				version: { content: true }
			}
		})
	);
	const signature = $derived(
		participant?.documentSignatures.find((candidate) => !candidate.invalidatedAt)
	);
</script>

{#if signature}
	<div class="border-base-300 mt-4 border-t pt-4" data-testid="signed-document">
		<DocumentView
			content={parseDocumentContent(signature.version.content)}
			{facts}
			answers={rawAnswersSchema.catch({}).parse(signature.answers)}
			{placeholders}
			issues={[]}
			disabled
			onAnswer={() => {}}
		/>
	</div>
{/if}
