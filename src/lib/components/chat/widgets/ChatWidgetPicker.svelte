<!--
	@component
	The team's widget picker over the composer of a team chat: the widgets the inbox offers in the
	conference as it stands (`widgetsFor`), searchable, each with its icon and a sentence on what
	the participant gets. Picking one shows the card as the participant will get it, as far as the
	sender's own rights reach, with what it is about to choose (an entry, a page, a paper, an
	inbox); only "Send" sends it, so a slip of the mouse sends nothing.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import {
		CHAT_WIDGET_SPECS,
		matchesSearch,
		paramsFit,
		widgetParamArgs,
		widgetsFor,
		type ChatWidget,
		type WidgetParams
	} from '#lib/chatWidgets/catalog';
	import type { ChatInbox } from '#lib/helpers/chat';
	import { modalFocus } from '#lib/helpers/modalFocus';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import ChatWidgetCard from './ChatWidgetCard.svelte';
	import WidgetParamPicker from './WidgetParamPicker.svelte';

	interface Props {
		chatId: string;
		conferenceId: string;
		/** The inbox the chat is with, which decides what it offers */
		inbox: ChatInbox;
		/** The chat's participant, whose state the personal widgets show */
		participantId: string | null;
		onClose: () => void;
		onSent?: () => void;
	}

	let { chatId, conferenceId, inbox, participantId, onClose, onSent }: Props = $props();

	const conference = $derived(
		await client.liveQuery.conference({
			__args: { id: conferenceId },
			state: true,
			assignmentReleased: true,
			unlockPayments: true,
			unlockDocuments: true
		})
	);
	const offered = $derived(
		widgetsFor({
			inbox,
			conference: {
				state: conference.state,
				assignmentReleased: conference.assignmentReleased,
				unlockPayments: conference.unlockPayments,
				unlockDocuments: conference.unlockDocuments
			}
		})
	);

	let search = $state('');
	const shown = $derived(offered.filter((spec) => matchesSearch({ spec, search })));
	let picked = $state<ChatWidget | null>(null);
	let params = $state<WidgetParams>({});
	let sending = $state(false);
	const ready = $derived(picked !== null && paramsFit({ widget: picked, params }));

	function pick(widget: ChatWidget) {
		picked = widget;
		params = {};
	}

	// fallow-ignore-next-line complexity
	async function send() {
		if (!picked || !ready || sending) return;
		sending = true;
		try {
			await client.mutate.sendChatWidget({
				__args: { chatId, widget: picked, ...widgetParamArgs(params) },
				id: true
			});
			onSent?.();
			onClose();
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			sending = false;
		}
	}

	function onSearchKeydown(event: KeyboardEvent) {
		// Enter takes the only (or first) match, as a command palette does
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		const first = shown.at(0);
		if (first) pick(first.widget);
	}
</script>

<div
	class="bg-base-100 border-base-300 rounded-box absolute inset-x-0 bottom-full z-20 mb-2 flex max-h-[min(70vh,36rem)] flex-col overflow-hidden border shadow-xl"
	role="dialog"
	aria-modal="true"
	aria-label={m.chatWidgetPickerTitle()}
	data-testid="chat-widget-picker"
	{@attach modalFocus(onClose)}
>
	<header class="border-base-300 flex items-center gap-2 border-b px-3 py-2">
		{#if picked}
			<button
				type="button"
				class="btn btn-ghost btn-sm btn-square"
				aria-label={m.chatWidgetPickerBack()}
				onclick={() => (picked = null)}
			>
				<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
			</button>
			<h2 class="flex-1 font-semibold">{CHAT_WIDGET_SPECS[picked].title()}</h2>
		{:else}
			<h2 class="flex-1 font-semibold">{m.chatWidgetPickerTitle()}</h2>
		{/if}
		<button
			type="button"
			class="btn btn-ghost btn-sm btn-square"
			aria-label={m.close()}
			onclick={onClose}
		>
			<i aria-hidden="true" class="ph-duotone ph-x"></i>
		</button>
	</header>

	{#if !picked}
		<div class="px-3 pt-3">
			<label class="input input-sm w-full">
				<i aria-hidden="true" class="ph-duotone ph-magnifying-glass"></i>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					type="search"
					bind:value={search}
					placeholder={m.chatWidgetPickerSearch()}
					aria-label={m.chatWidgetPickerSearch()}
					onkeydown={onSearchKeydown}
					autofocus
					data-testid="chat-widget-search"
				/>
			</label>
		</div>
		<ul class="flex flex-col gap-1 overflow-y-auto p-2" aria-label={m.chatWidgetPickerTitle()}>
			{#each shown as spec (spec.widget)}
				<li>
					<button
						type="button"
						class="hover:bg-base-200 focus-visible:bg-base-200 rounded-field flex w-full items-start gap-3 px-2 py-2 text-left"
						onclick={() => pick(spec.widget)}
						data-testid="chat-widget-option"
						data-widget={spec.widget}
					>
						<span
							class="bg-primary/10 text-primary grid size-9 shrink-0 place-items-center rounded-full"
						>
							<i aria-hidden="true" class="ph-duotone ph-{spec.icon} text-lg"></i>
						</span>
						<span class="min-w-0">
							<span class="block font-medium">{spec.title()}</span>
							<span class="text-base-content/70 block text-sm">{spec.description()}</span>
						</span>
					</button>
				</li>
			{:else}
				<li class="text-base-content/60 px-2 py-4 text-center text-sm">
					{m.chatWidgetPickerNothing()}
				</li>
			{/each}
		</ul>
	{:else}
		<div class="flex min-h-0 flex-col gap-3 overflow-y-auto p-3">
			<p class="text-base-content/70 text-sm">{CHAT_WIDGET_SPECS[picked].description()}</p>
			<WidgetParamPicker widget={picked} {conferenceId} {inbox} {participantId} bind:params />
			<p class="text-base-content/60 flex items-center gap-1.5 text-xs">
				<i aria-hidden="true" class="ph-duotone ph-eye"></i>
				{m.chatWidgetPickerPreviewHint()}
			</p>
			{#key `${picked}:${params.calendarEntryId}:${params.guidePageId}:${params.paperId}:${params.inbox}`}
				<ChatWidgetCard
					widget={picked}
					{conferenceId}
					{participantId}
					live={false}
					calendarEntryId={params.calendarEntryId}
					guidePageId={params.guidePageId}
					paperId={params.paperId}
					inbox={params.inbox}
				/>
			{/key}
		</div>
		<footer class="border-base-300 flex justify-end gap-2 border-t px-3 py-2">
			<button type="button" class="btn btn-sm" onclick={() => (picked = null)}>
				{m.chatWidgetPickerBack()}
			</button>
			<button
				type="button"
				class="btn btn-primary btn-sm"
				disabled={!ready || sending}
				onclick={send}
				data-testid="chat-widget-send"
			>
				<i aria-hidden="true" class="ph-fill ph-paper-plane-right"></i>
				{m.chatWidgetPickerSend()}
			</button>
		</footer>
	{/if}
</div>
