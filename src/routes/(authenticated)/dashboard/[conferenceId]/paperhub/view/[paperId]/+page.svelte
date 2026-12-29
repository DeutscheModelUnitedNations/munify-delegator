<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { buildResolutionHeaderData } from '../../paperDisplay';
	import PaperHeaderCard from '../../PaperHeaderCard.svelte';
	import PaperContent from '../../PaperContent.svelte';
	import { createLoadedPaper } from '../../loadedPaper.svelte';
	import { conferenceHeaderInfo } from '../../conferenceHeaderInfo';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = $derived(params.conferenceId);
	const paperId = $derived(params.paperId);

	// The read ability decides: everybody with a seat in the conference gets it once it is submitted
	// and the assignment is released, without its status or author.
	const paperData = $derived(
		await client.liveQuery.paper({
			__args: { id: paperId },
			id: true,
			type: true,
			firstSubmittedAt: true,
			conference: { title: true, longTitle: true, emblemFile: { url: true } },
			delegation: {
				assignedRole: {
					kind: true,
					name: true,
					icon: true,
					nation: { alpha2Code: true, alpha3Code: true }
				}
			},
			agendaItem: {
				title: true,
				committee: { abbreviation: true, name: true, resolutionHeadline: true }
			},
			// Only the latest version is shown; of another delegation's paper it is the only one readable.
			versions: {
				__args: { orderBy: { version: 'desc' }, limit: 1 },
				id: true,
				content: true
			}
		})
	);

	const loaded = createLoadedPaper();

	// Reset and reinitialize when paper changes
	$effect(() => {
		if (paperData)
			loaded.loadIfNew({ paper: paperData, latestContent: paperData.versions.at(0)?.content });
	});

	const conferenceInfo = $derived(await conferenceHeaderInfo(paperData?.conference));

	let resolutionHeaderData = $derived(
		paperData
			? buildResolutionHeaderData({ paper: paperData, conference: conferenceInfo })
			: undefined
	);
</script>

<div class="flex flex-col gap-4 w-full">
	<!-- Back Button -->
	<div data-tour="paperhub.read.back">
		<a
			href={resolve(`dashboard/${conferenceId}/paperhub?view=global`)}
			class="btn btn-ghost btn-sm"
		>
			<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
			{m.backToConferencePapers()}
		</a>
	</div>

	{#if paperData}
		<PaperHeaderCard paper={paperData} />

		<!-- Read-Only Info Banner -->
		<div class="alert alert-info" data-tour="paperhub.read.notice">
			<i aria-hidden="true" class="ph-duotone ph-eye"></i>
			<span>{m.readOnlyViewParticipant()}</span>
		</div>
	{:else}
		<div>
			<i aria-hidden="true" class="ph-duotone ph-spinner-gap animate-spin text-3xl"></i>
		</div>
	{/if}

	{#if loaded.initialized && paperData}
		<div class="w-full max-w-3xl mx-auto flex flex-col gap-4" data-tour="paperhub.read.content">
			<!-- Paper Content -->

			<PaperContent paper={paperData} {loaded} editable={false} headerData={resolutionHeaderData} />
		</div>
	{:else if !paperData}
		<div class="mt-6 w-full h-12 skeleton"></div>
	{/if}
</div>
