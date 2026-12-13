<!--
	@component
	The widget picker above the composer while `open`, with a skeleton while it loads.
-->
<script lang="ts">
	import type { ChatInbox } from '#lib/helpers/chat';
	import ChatWidgetPicker from './ChatWidgetPicker.svelte';

	interface Props {
		chatId: string;
		widgets: { conferenceId: string; inbox: ChatInbox; participantId: string | null } | undefined;
		open: boolean;
		onSent: () => void;
	}

	let { chatId, widgets, open = $bindable(), onSent }: Props = $props();
</script>

{#if widgets && open}
	<svelte:boundary>
		{#snippet pending()}
			<div
				class="bg-base-100 border-base-300 rounded-box absolute inset-x-3 bottom-full mb-2 border p-4 shadow-xl sm:inset-x-5"
			>
				<div class="skeleton h-24 w-full"></div>
			</div>
		{/snippet}
		<ChatWidgetPicker
			{chatId}
			conferenceId={widgets.conferenceId}
			inbox={widgets.inbox}
			participantId={widgets.participantId}
			onClose={() => (open = false)}
			{onSent}
		/>
	</svelte:boundary>
{/if}
