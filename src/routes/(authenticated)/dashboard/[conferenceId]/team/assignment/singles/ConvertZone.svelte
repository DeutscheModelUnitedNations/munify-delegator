<script lang="ts">
	import { CONVERT_CONTAINER } from '../boardState';
	import formatNames from '#lib/helpers/formatNames';
	import { m } from '#lib/paraglide/messages';
	import { droppable, type DragDropState } from '@thisux/sveltednd';
	import type { BoardSingleParticipant } from '../board';

	/** Drop zone turning single participants into delegations, listing those already planned. */
	interface Props {
		converted: { singleParticipantId: string; single: BoardSingleParticipant | undefined }[];
		highlight: boolean;
		/** Whether the conversion of a participant is being taken back right now. */
		reverting: (singleParticipantId: string) => boolean;
		onDrop: (state: DragDropState<{ id: string }>) => void;
		onRevert: (singleParticipantId: string) => void;
	}

	let { converted, highlight, reverting, onDrop, onRevert }: Props = $props();
</script>

<section
	class="flex max-h-[25%] min-h-14 shrink-0 flex-col gap-1 overflow-y-auto rounded-box border-2 border-dashed px-3 py-2 transition-colors
		{highlight ? 'border-primary bg-primary/10' : 'border-base-300'}"
	aria-label={m.assignmentConvertToDelegation()}
	data-tour="team.assignmentSingles.convert"
	use:droppable={{ container: CONVERT_CONTAINER, callbacks: { onDrop } }}
>
	<h3 class="flex items-center gap-2 font-bold">
		<i aria-hidden="true" class="ph-duotone ph-user-plus"></i>
		{m.assignmentConvertToDelegation()}
		{#if converted.length > 0}
			<span class="badge badge-ghost badge-sm">{converted.length}</span>
		{/if}
	</h3>
	<!-- once people are listed, the title says enough: the pool above keeps the room -->
	{#if converted.length === 0 || highlight}
		<p class="text-base-content/60 text-xs">{m.assignmentConvertHint()}</p>
	{/if}
	<ul class="flex flex-col">
		{#each converted as { singleParticipantId, single } (singleParticipantId)}
			<li class="flex items-center justify-between gap-2 text-sm">
				{#if single}
					<span
						>{formatNames({
							givenName: single.user.givenName,
							familyName: single.user.familyName
						})}</span
					>
				{/if}
				<button
					class="btn btn-ghost btn-xs"
					disabled={reverting(singleParticipantId)}
					onclick={() => onRevert(singleParticipantId)}
				>
					{#if reverting(singleParticipantId)}
						<span class="loading loading-spinner loading-xs"></span>
					{:else}
						<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
					{/if}
					{m.assignmentRevertConversion()}
				</button>
			</li>
		{/each}
	</ul>
</section>
