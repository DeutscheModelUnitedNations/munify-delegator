<!--
	@component
	One page of the preparation guide, as the reader's guide has it: its title and section, and the
	way to it. A page not (yet) in the reader's guide says so: the guide is not published, or the
	page is for others.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, live, guidePageId }: WidgetContext & { guidePageId: string | null } =
		$props();

	const page = $derived(
		guidePageId
			? await client.liveQuery.guideReaderPage({
					__args: { conferenceId, pageId: guidePageId },
					title: true,
					sectionTitle: true
				})
			: null
	);
</script>

{#if page}
	<div class="bg-base-100 rounded-box flex items-start gap-2 px-3 py-2">
		<i aria-hidden="true" class="ph-duotone ph-book-open-text text-primary mt-0.5 text-lg"></i>
		<span class="min-w-0">
			<span class="text-base-content/70 block text-xs">{page.sectionTitle}</span>
			<span class="font-semibold">{page.title}</span>
		</span>
	</div>
	<div class="flex flex-wrap gap-2">
		<WidgetAction
			{live}
			primary
			icon="arrow-square-out"
			label={m.chatWidgetOpenPage()}
			href={resolve(`dashboard/${conferenceId}/guide/${guidePageId}`)}
		/>
	</div>
{:else}
	<p class="text-base-content/70 text-sm" data-testid="chat-widget-guide-missing">
		{m.chatWidgetGuideUnavailable()}
	</p>
{/if}
