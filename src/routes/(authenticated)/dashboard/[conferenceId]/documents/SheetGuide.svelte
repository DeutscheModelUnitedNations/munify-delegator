<!--
	@component
	The animated guide to sending the guardian sheet (`PostalGuide`), ending in its download. Whoever
	watched it to its end before (or impersonates) may skip it, which downloads as well.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import PostalGuide from '#lib/components/postalGuide/PostalGuide.svelte';
	import { createGuideProgress } from '#lib/components/postalGuide/guideProgress.svelte.js';
	import { GUIDE_DURATIONS } from '#lib/components/postalGuide/steps';
	import {
		completePostalGuide,
		fetchPostalGuideStatus,
		markPostalGuidePassed
	} from '#lib/state/postalGuide.svelte.js';

	let { onDownload: download }: { onDownload: () => void } = $props();

	/** Watched (or skipped) here: the download buttons don't ask for it again. */
	function onDownload() {
		markPostalGuidePassed();
		download();
	}

	const status = await fetchPostalGuideStatus();
	const progress = createGuideProgress({ durations: GUIDE_DURATIONS, skippable: status.skippable });
</script>

<div class="flex flex-col gap-4" data-testid="sheet-guide">
	<p>{m.guardianSheetGuideIntro()}</p>
	<PostalGuide
		{progress}
		onComplete={() => completePostalGuide(status)}
		finish={{ label: m.guardianSheetDownload(), icon: 'download-simple', onclick: onDownload }}
		onSkip={status.skippable ? onDownload : undefined}
	/>
</div>
