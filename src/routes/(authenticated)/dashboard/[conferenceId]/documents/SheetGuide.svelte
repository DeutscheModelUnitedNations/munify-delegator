<!--
	@component
	The animated guide to sending the guardian sheet (`PostalGuide`), a step of its own between the
	address and the download. Whoever watched it to its end before (or impersonates) may skip it.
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

	let { onDone }: { onDone: () => void } = $props();

	/** Watched (or skipped) here: the download buttons don't ask for it again. */
	function passed() {
		markPostalGuidePassed();
		onDone();
	}

	const status = await fetchPostalGuideStatus();
	const progress = createGuideProgress({ durations: GUIDE_DURATIONS, skippable: status.skippable });
</script>

<div class="flex flex-col gap-4" data-testid="sheet-guide">
	<p>{m.guardianSheetGuideIntro()}</p>
	<PostalGuide
		{progress}
		onComplete={() => completePostalGuide(status)}
		finish={{ label: m.next(), icon: 'arrow-right', onclick: passed }}
		onSkip={status.skippable ? passed : undefined}
	/>
</div>
