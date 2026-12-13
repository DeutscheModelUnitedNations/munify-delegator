<!--
	@component
	Above the preview: what the participant would not see of the widget as picked (`chatWidgetReach`),
	so the sender knows before sending. Sending stays possible.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { widgetParamArgs, type ChatWidget, type WidgetParams } from '#lib/chatWidgets/catalog';
	import type { WidgetReachIssue } from '#lib/chatWidgets/reach';
	import { m } from '#lib/paraglide/messages';

	let { chatId, widget, params }: { chatId: string; widget: ChatWidget; params: WidgetParams } =
		$props();

	const reach = $derived(
		await client.query.chatWidgetReach({
			__args: { chatId, widget, ...widgetParamArgs(params) },
			issues: true
		})
	);

	const TEXTS: Record<WidgetReachIssue, () => string> = {
		CALENDAR_HIDDEN: () => m.chatWidgetReachCalendarHidden(),
		GUIDE_HIDDEN: () => m.chatWidgetReachGuideHidden(),
		GUIDE_PAGE_NOT_FOR_PERSON: () => m.chatWidgetReachGuidePage(),
		INBOX_UNREACHABLE: () => m.chatWidgetReachInbox()
	};
	const texts = $derived(reach.issues.map((issue) => TEXTS[issue]()));
</script>

{#if texts.length > 0}
	<div
		role="status"
		class="bg-warning/10 rounded-box flex items-start gap-3 px-4 py-3 text-sm"
		data-testid="chat-widget-reach-warning"
	>
		<i aria-hidden="true" class="ph-duotone ph-eye-slash text-warning mt-0.5 text-lg"></i>
		<div class="flex flex-col gap-1">
			<p class="font-semibold">{m.chatWidgetReachTitle()}</p>
			{#each texts as text (text)}
				<p>{text}</p>
			{/each}
			<p class="text-base-content/60 text-xs">{m.chatWidgetReachStillSend()}</p>
		</div>
	</div>
{/if}
