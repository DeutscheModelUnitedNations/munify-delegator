<!--
	@component
	The participant's papers with their state (or the one paper the team picked) and the way into
	the paperhub, which explains what goes where: no button starts a new paper from here. The team
	sees the papers where it reviews them (`reviewPapers`).
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { canReviewPapers } from '#lib/helpers/teamAccess';
	import { paperStatusLook, paperTypeLook } from '#lib/helpers/paperLooks';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetPrivate from './WidgetPrivate.svelte';
	import type { WidgetContext } from './widgetContext';

	let {
		conferenceId,
		participantId,
		live,
		paperId = null
	}: WidgetContext & { paperId?: string | null } = $props();

	const readable = $derived(
		!!participantId && (live || canReviewPapers(await fetchTeamAccess(conferenceId)))
	);
	const papers = $derived(
		readable && participantId
			? await client.liveQuery.papers({
					__args: {
						where: paperId
							? { id: { eq: paperId } }
							: { authorParticipantId: { eq: participantId } }
					},
					type: true,
					status: true,
					agendaItem: { title: true }
				})
			: []
	);
</script>

{#if !readable}
	<WidgetPrivate />
{:else if papers.length === 0}
	<p class="text-base-content/70 text-sm">
		{paperId ? m.chatWidgetPaperGone() : m.chatWidgetNoPapers()}
	</p>
{:else}
	<p class="text-base-content/70 text-sm font-medium">
		{paperId ? m.chatWidgetPaperhubOne() : m.chatWidgetPaperhubAll()}
	</p>
	<ul class="flex flex-col gap-1.5">
		{#each papers as paper (paper.id)}
			{@const status = paperStatusLook(paper.status)}
			<li
				class={[
					'bg-base-100 rounded-box flex flex-wrap items-center gap-2 px-3 py-2 text-sm',
					paperId && 'ring-primary/40 ring-2'
				]}
			>
				<i aria-hidden="true" class="ph-duotone {paperTypeLook(paper.type).icon}"></i>
				<span class="min-w-0 flex-1">
					<span class="font-semibold">{paperTypeLook(paper.type).label}</span>
					{#if paper.agendaItem}
						<span class="text-base-content/70 block text-xs">{paper.agendaItem.title}</span>
					{/if}
				</span>
				<span class="badge badge-sm {status.badge}">{status.label}</span>
				<WidgetAction
					{live}
					icon="arrow-square-out"
					label={m.chatWidgetOpenPaper()}
					href={resolve(`dashboard/${conferenceId}/paperhub/${paper.id}`)}
				/>
			</li>
		{/each}
	</ul>
{/if}
<div class="flex flex-wrap gap-2">
	<WidgetAction
		{live}
		primary
		icon="files"
		label={m.chatWidgetToPaperhub()}
		href={resolve(`dashboard/${conferenceId}/paperhub`)}
	/>
</div>
