<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import PaperEnum from '#lib/components/paper/paperEnum/index';
	import PaperTypeStatusColumns from './PaperTypeStatusColumns.svelte';
	import MyPaperRows from './MyPaperRows.svelte';
	import { client, type PapertypeEnum } from '#lib/api/rumbleClient/client';
	import type { ResolvedPathname } from '$app/types';
	import { fetchWritablePaperTypes } from './writablePaperTypes';

	interface Props {
		conferenceId: string;
		/** Whether the delegation is a non-state actor: the conference offers each kind its own paper types. */
		isNSA: boolean;
	}

	let { conferenceId, isNSA }: Props = $props();

	const currentUser = $derived(await getCurrentUser());

	/** The papers the conference lets this delegate start, as tiles. */
	const writableTypes = $derived(await fetchWritablePaperTypes({ conferenceId, isNSA }));

	const tiles: Record<PapertypeEnum, { description: () => string; href: () => ResolvedPathname }> =
		{
			INTRODUCTION_PAPER: {
				description: m.paperTypeIntroductionPaperDescription,
				href: () => resolve(`dashboard/${conferenceId}/paperhub/newPaper?type=INTRODUCTION_PAPER`)
			},
			POSITION_PAPER: {
				description: m.paperTypePositionPaperDescription,
				href: () => resolve(`dashboard/${conferenceId}/paperhub/newPaper?type=POSITION_PAPER`)
			},
			WORKING_PAPER: {
				description: m.paperTypeWorkingPaperDescription,
				href: () => resolve(`dashboard/${conferenceId}/paperhub/newResolution`)
			}
		};

	// The caller's own papers in this conference
	const paperQueryData = $derived(
		await client.liveQuery.papers({
			__args: {
				where: {
					author: { id: { eq: currentUser.sub } },
					conference: { id: { eq: conferenceId } }
				}
			},
			id: true,
			status: true,
			type: true,
			createdAt: true,
			updatedAt: true,
			firstSubmittedAt: true,
			agendaItem: { id: true, title: true }
		})
	);
</script>

{#snippet PaperTypeBlock(paperType: PapertypeEnum, description: string, href: ResolvedPathname)}
	<div
		class="card w-full bg-base-100 border border-base-content/10 rounded-box flex flex-col items-start p-5 gap-3 transition-colors hover:border-primary/40"
	>
		<PaperEnum.Type type={paperType} size="md" />

		<p class="text-sm text-base-content/70 leading-relaxed grow">{description}</p>

		<a class="btn btn-primary btn-sm mt-1" {href}>
			<i aria-hidden="true" class="ph-duotone ph-plus"></i>
			{m.paperCreateNew()}
		</a>
	</div>
{/snippet}

<!-- The root marks the view, whether or not there are papers yet -->
<div class="flex flex-col gap-4 w-full" data-tour="paperhub.view.participant">
	{#if paperQueryData && paperQueryData.length > 0}
		<div class="w-full flex flex-col bg-base-200 p-4 rounded-box" data-tour="paperhub.my-papers">
			<h3 class="text-xl">{m.yourPapers()}</h3>
			<!-- Phones get one tappable row per paper instead of the wide table -->
			<MyPaperRows papers={paperQueryData} {conferenceId} />
			<div class="overflow-x-auto w-full max-sm:hidden">
				<table class="table table-sm w-full">
					<thead>
						<tr>
							<PaperTypeStatusColumns />
							<th>{m.paperTopic()}</th>
							<th class="w-0 whitespace-nowrap">{m.paperCreatedAt()}</th>
							<th class="w-0 whitespace-nowrap">{m.paperUpdatedAt()}</th>
							<th class="w-0 whitespace-nowrap">{m.submittedAt()}</th>
							<th class="w-0"><span class="sr-only">{m.actions()}</span></th>
						</tr>
					</thead>
					<tbody>
						{#each paperQueryData as paper (paper.id)}
							<tr>
								<PaperTypeStatusColumns {paper} />
								<td class="align-middle">
									{#if paper.type !== 'INTRODUCTION_PAPER'}
										{paper.agendaItem?.title}
									{/if}
								</td>
								<td class="align-middle whitespace-nowrap text-base-content/60">
									{new Date(paper.createdAt).toLocaleDateString(getLocale())}
								</td>
								<td class="align-middle whitespace-nowrap text-base-content/60">
									{new Date(paper.updatedAt).toLocaleDateString(getLocale())}
								</td>
								<td class="align-middle whitespace-nowrap">
									{#if paper.firstSubmittedAt}
										{new Date(paper.firstSubmittedAt).toLocaleDateString(getLocale())}
									{:else}
										<span class="text-base-content/40">{m.notYetSubmitted()}</span>
									{/if}
								</td>
								<td class="align-middle">
									<a
										href={resolve(`dashboard/${conferenceId}/paperhub/${paper.id}`)}
										class="btn btn-primary btn-sm"
									>
										{m.openPaper()}
										<i aria-hidden="true" class="ph-fill ph-arrow-right"></i>
									</a>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	<div class="w-full flex flex-col bg-base-200 p-4 rounded-box" data-tour="paperhub.create">
		<h3 class="text-xl">{m.submitAPaper()}</h3>

		{#if writableTypes.length === 0}
			<p class="mt-2 flex items-start gap-2 text-sm text-base-content/70">
				<i aria-hidden="true" class="ph-duotone ph-info mt-0.5 shrink-0"></i>
				<span>{m.noPaperTypesOffered()}</span>
			</p>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] gap-4 mt-4">
				{#each writableTypes as type (type)}
					{@render PaperTypeBlock(type, tiles[type].description(), tiles[type].href())}
				{/each}
			</div>
		{/if}
	</div>
</div>
