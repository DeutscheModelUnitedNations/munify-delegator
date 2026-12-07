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
	import ToneIcon from '../ui/ToneIcon.svelte';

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
	<p class="text-base-content/70 text-sm">{m.documentAnswersNone()}</p>
{:else}
	<dl class="divide-base-content/10 divide-y text-sm">
		{#each lines as line (line.fieldId)}
			<div class="flex items-start justify-between gap-x-6 py-2 first:pt-0 last:pb-0">
				<dt class="text-base-content/80 min-w-0 leading-relaxed">{line.label}</dt>
				<dd
					class="flex max-w-[50%] shrink-0 items-center justify-end gap-1.5 pt-0.5 text-end font-medium wrap-anywhere"
				>
					{#if typeof line.value === 'boolean'}
						<ToneIcon
							icon={line.value ? 'check-circle' : 'x-circle'}
							tone={line.value ? 'success' : 'error'}
							small
						/>
					{/if}
					{shown(line.value)}
				</dd>
			</div>
		{/each}
	</dl>
{/if}
