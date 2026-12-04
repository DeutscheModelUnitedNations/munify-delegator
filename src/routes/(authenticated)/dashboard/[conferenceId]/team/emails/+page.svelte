<!--
	@component
	The conference's automatic mails. Every switch, the sending pace, the texts and the footer save
	right away; a switch turned on first asks whether those it already applies to get it.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import TabIntro from '../configuration/sections/TabIntro.svelte';
	import EmailSettings from './EmailSettings.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<div class="card-body bg-base-100 dark:bg-base-200 rounded-box max-sm:px-3">
	<h1 class="sr-only">{m.emailSettingsTab()}</h1>

	<!-- What the page is for. -->
	<div class="mb-2 flex flex-col gap-1">
		<TabIntro>
			{m.emailSettingsIntro()}
		</TabIntro>
		<p class="text-base-content/70 flex items-center gap-2 text-sm">
			<i aria-hidden="true" class="ph-duotone ph-clock text-primary"></i>
			{m.emailSettingsJobHint()}
		</p>
	</div>

	<EmailSettings {conferenceId} />
</div>
