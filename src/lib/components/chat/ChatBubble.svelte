<!--
	@component
	One bubble of a thread: what one author wrote in a row (`runsOf`), the caller's side on the
	right, the other on the left. The author's name heads it where a side has more than one voice,
	the time of the last message closes it, and each message shows its full time on hover. A message
	participant care hid reads as a placeholder for the chat's people; participant care reviewing the
	chat sees its text, marked as hidden, with who hid it and why. While reviewing, `onHide` offers to
	hide each message not hidden yet.
-->
<script lang="ts">
	import type { WidgetMessageFields } from './widgets/widgetContext';
	import { resolve } from '$app/paths';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import ChatMessageText from './ChatMessageText.svelte';
	import ChatWidgetCard from './widgets/ChatWidgetCard.svelte';

	interface Props {
		messages: readonly (WidgetMessageFields & {
			id: string;
			body: string | null;
			createdAt: Date | string;
			paperId?: string | null;
			hiddenAt?: Date | string | null;
			hiddenByName?: string | null;
			hiddenReason?: string | null;
		})[];
		own: boolean;
		/** The name heading the bubble, where one is shown */
		author?: string;
		/** Follows a bubble of the same author, so it sits closer */
		continues: boolean;
		conferenceId: string;
		/**
		 * The participant of a team chat, whose state a widget shows, and whether the reader is
		 * that participant (their widgets' buttons work)
		 */
		widgetReader?: { participantId: string | null; live: boolean };
		/** Participant care reviewing the chat: hides one of these messages */
		onHide?: (messageId: string) => void;
	}

	let {
		messages,
		own,
		author,
		continues,
		conferenceId,
		widgetReader = { participantId: null, live: false },
		onHide
	}: Props = $props();

	const last = $derived(messages.at(-1));
	// a widget is a bubble of its own (`runsOf`): its card stands without the bubble's colour
	const widgetOnly = $derived(messages.every((message) => message.widget));
	const lastWritten = $derived(last ? new Date(last.createdAt) : null);
	// the look of each side: where the bubble sits, its colours, the paper link's, the name's and the time's
	const look = $derived(
		own
			? {
					row: 'items-end',
					bubble: 'bg-primary text-primary-content',
					paper: 'bg-primary-content/15',
					author: 'opacity-80',
					time: 'opacity-80'
				}
			: {
					row: 'items-start',
					bubble: 'bg-base-200 text-base-content',
					paper: 'bg-base-300',
					author: 'text-primary',
					time: 'text-base-content/60'
				}
	);
	// a widget's card stands on its own, with the reader's colours around it
	const frame = $derived(
		widgetOnly
			? {
					bubble: 'w-full lg:max-w-2xl',
					author: 'text-base-content/70 mb-2',
					time: 'text-base-content/60 mt-0'
				}
			: { bubble: `px-3.5 py-2 ${look.bubble}`, author: `mb-0.5 ${look.author}`, time: look.time }
	);
	const enter = $derived({
		y: 10,
		duration: prefersReducedMotion.current ? 0 : 220,
		easing: cubicOut
	});

	const fullTime = (createdAt: Date | string) =>
		new Date(createdAt).toLocaleString(getLocale(), { dateStyle: 'medium', timeStyle: 'short' });
</script>

<!-- a new bubble flies in as a whole, a message joining one flies in on its own -->
<div class={['flex max-w-full flex-col', look.row, continues ? 'mt-1' : 'mt-3']} in:fly={enter}>
	<div class={['flex max-w-11/12 flex-col gap-1.5 rounded-box text-sm sm:max-w-4/5', frame.bubble]}>
		{#each messages as message, index (message.id)}
			<div in:fly={enter} title={fullTime(message.createdAt)} data-testid="chat-message">
				{#if index === 0 && author}
					<span class={['block text-xs font-semibold', frame.author]}>
						{author}
					</span>
				{/if}
				{#if message.widget}
					<ChatWidgetCard
						widget={message.widget}
						{conferenceId}
						participantId={widgetReader.participantId}
						live={widgetReader.live}
						calendarEntryId={message.widgetCalendarEntryId}
						guidePageId={message.widgetGuidePageId}
						paperId={message.paperId}
						inbox={message.widgetInbox}
					/>
				{:else}
					{#if message.paperId}
						<a
							href={resolve(`dashboard/${conferenceId}/paperhub/${message.paperId}`)}
							class={[
								'mb-1.5 flex items-center gap-1.5 rounded-box px-2 py-1 text-xs font-medium',
								look.paper
							]}
						>
							<i aria-hidden="true" class="ph-duotone ph-file-text"></i>
							{m.chatAboutPaper()}
						</a>
					{/if}
					<ChatMessageText {message} onHide={onHide ? () => onHide(message.id) : undefined} />
				{/if}
			</div>
		{/each}
		{#if lastWritten}
			<time
				class={['-mt-1 block text-right text-xs', frame.time]}
				datetime={lastWritten.toISOString()}
			>
				{lastWritten.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' })}
			</time>
		{/if}
	</div>
</div>
