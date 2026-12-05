<!--
	@component
	The answers of one signature, read back with the labels of the version it was given to: for
	signatures without a PDF (recorded on paper, the paper registration's record).
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { answerLines } from '#lib/documents/answers';
	import { parseDocumentContent } from '#lib/documents/schema';
	import { m } from '#lib/paraglide/messages';

	interface Props {
		participantId: string;
		signatureId: string;
	}

	let { participantId, signatureId }: Props = $props();

	const [participant] = $derived(
		await client.liveQuery.conferenceParticipants({
			__args: { where: { id: { eq: participantId } } },
			documentSignatures: {
				__args: { where: { id: { eq: signatureId } } },
				answers: true,
				version: { content: true }
			}
		})
	);
	const signature = $derived(participant?.documentSignatures[0]);
	const lines = $derived(
		signature
			? answerLines({
					content: parseDocumentContent(signature.version.content),
					answers: signature.answers
				})
			: []
	);

	const shown = (value: string | number | boolean) =>
		typeof value === 'boolean'
			? value
				? m.documentAnswerYes()
				: m.documentAnswerNo()
			: String(value);
</script>

{#if lines.length === 0}
	<p class="text-sm opacity-70">{m.documentAnswersNone()}</p>
{:else}
	<dl class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm">
		{#each lines as line (line.fieldId)}
			<dt class="text-base-content/70">{line.label}</dt>
			<dd class="text-end">{shown(line.value)}</dd>
		{/each}
	</dl>
{/if}
