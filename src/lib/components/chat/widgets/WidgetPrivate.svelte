<!--
	@component
	Where a team member reading a widget may not see the participant's own state: greyed lines
	instead of it, saying that only the person sees it. The rest of the card stays.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
</script>

<div
	class="bg-base-100 text-base-content/60 rounded-box flex flex-col gap-2 p-3"
	data-testid="chat-widget-private"
>
	<div class="flex flex-col gap-1.5" aria-hidden="true">
		<span class="bg-base-300 h-2.5 w-3/4 rounded-full"></span>
		<span class="bg-base-300 h-2.5 w-1/2 rounded-full"></span>
	</div>
	<p class="flex items-center gap-1.5 text-xs">
		<i aria-hidden="true" class="ph-duotone ph-eye-slash"></i>
		{m.chatWidgetOnlyForPerson()}
	</p>
</div>
