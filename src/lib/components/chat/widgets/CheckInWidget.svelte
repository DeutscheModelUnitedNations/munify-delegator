<!--
	@component
	How the entrance works and where the participant finds their entry code. The code itself is
	never in the chat: a screenshot of the chat would pass it on.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import WidgetAction from './WidgetAction.svelte';
	import WidgetFindIt from './WidgetFindIt.svelte';
	import type { WidgetContext } from './widgetContext';

	let { conferenceId, live }: WidgetContext = $props();
</script>

<ol class="list-inside list-decimal text-sm">
	<li>{m.chatWidgetCheckInStepOpen()}</li>
	<li>{m.chatWidgetCheckInStepShow()}</li>
	<li>{m.chatWidgetCheckInStepOffline()}</li>
</ol>
<WidgetFindIt path={m.chatWidgetPathCheckIn()} />
<div class="flex flex-wrap gap-2">
	<WidgetAction
		{live}
		primary
		icon="qr-code"
		label={m.chatWidgetToCheckIn()}
		href={resolve(`dashboard/${conferenceId}/check-in`)}
	/>
</div>
