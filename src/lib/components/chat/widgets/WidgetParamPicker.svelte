<!--
	@component
	What a widget in the picker is about, where it takes something (`WidgetParam`): one calendar
	entry or the next ones, the guide page, one paper of the participant or the paperhub, the inbox a
	referral points to. Offers only what the sender may see themselves.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchCalendarDays } from '#lib/api/calendarDays';
	import {
		CHAT_WIDGET_SPECS,
		referralTargets,
		type ChatWidget,
		type WidgetParams
	} from '#lib/chatWidgets/catalog';
	import type { ChatInbox } from '#lib/helpers/chat';
	import { calendarDayText } from '#lib/helpers/calendarDay';
	import { formatClock } from '#lib/helpers/formatClock';
	import { paperTypeLook } from '#lib/helpers/paperLooks';
	import { m } from '#lib/paraglide/messages';
	import { referralLabels } from './referralLabels';

	interface Props {
		widget: ChatWidget;
		conferenceId: string;
		inbox: ChatInbox;
		participantId: string | null;
		params: WidgetParams;
	}

	let { widget, conferenceId, inbox, participantId, params = $bindable() }: Props = $props();

	const param = $derived(CHAT_WIDGET_SPECS[widget].param);

	const days = $derived(param === 'calendarEntry' ? await fetchCalendarDays(conferenceId) : []);
	const entries = $derived(days.flatMap((day) => day.entries));
	const guide = $derived(
		param === 'guidePage'
			? await client.liveQuery.myGuide({
					__args: { conferenceId },
					sections: { title: true, entries: { key: true, pageId: true, title: true } }
				})
			: null
	);
	const pages = $derived(
		(guide?.sections ?? []).flatMap((section) =>
			section.entries.map((entry) => ({
				pageId: entry.pageId,
				key: entry.key,
				label: `${section.title} · ${entry.title}`
			}))
		)
	);
	// the sender's own reading: nothing where they do not review papers
	const papers = $derived(
		param === 'paper' && participantId
			? await client.liveQuery.papers({
					__args: { where: { authorParticipantId: { eq: participantId } } },
					type: true,
					agendaItem: { title: true }
				})
			: []
	);
	const targets = $derived(referralTargets(inbox));

	const set = (patch: WidgetParams) => (params = { ...params, ...patch });
</script>

<!-- fallow-ignore-next-line complexity -->
{#if param === 'calendarEntry'}
	<label class="flex flex-col gap-1 text-sm">
		<span class="font-medium">{m.chatWidgetParamEntry()}</span>
		<select
			class="select select-sm w-full"
			value={params.calendarEntryId ?? ''}
			onchange={(event) => set({ calendarEntryId: event.currentTarget.value || null })}
			data-testid="chat-widget-param"
		>
			<option value="">{m.chatWidgetParamNextEntries()}</option>
			{#each entries as entry (entry.id)}
				<option value={entry.id}>
					{calendarDayText(entry.startTime)}, {formatClock({ time: entry.startTime })} · {entry.name}
				</option>
			{/each}
		</select>
	</label>
{:else if param === 'guidePage'}
	<label class="flex flex-col gap-1 text-sm">
		<span class="font-medium">{m.chatWidgetParamPage()}</span>
		<select
			class="select select-sm w-full"
			value={params.guidePageId ?? ''}
			onchange={(event) => set({ guidePageId: event.currentTarget.value || null })}
			data-testid="chat-widget-param"
		>
			<option value="" disabled>{m.chatWidgetParamPickPage()}</option>
			{#each pages as page (page.key)}
				<option value={page.pageId}>{page.label}</option>
			{/each}
		</select>
		{#if pages.length === 0}
			<span class="text-base-content/60 text-xs">{m.chatWidgetParamNoPages()}</span>
		{/if}
	</label>
{:else if param === 'paper'}
	<label class="flex flex-col gap-1 text-sm">
		<span class="font-medium">{m.chatWidgetParamPaper()}</span>
		<select
			class="select select-sm w-full"
			value={params.paperId ?? ''}
			onchange={(event) => set({ paperId: event.currentTarget.value || null })}
			data-testid="chat-widget-param"
		>
			<option value="">{m.chatWidgetParamAllPapers()}</option>
			{#each papers as paper (paper.id)}
				<option value={paper.id}>
					{paperTypeLook(paper.type).label}{paper.agendaItem ? ` · ${paper.agendaItem.title}` : ''}
				</option>
			{/each}
		</select>
	</label>
{:else if param === 'inbox'}
	<fieldset class="flex flex-col gap-1 text-sm">
		<legend class="mb-1 font-medium">{m.chatWidgetParamInbox()}</legend>
		{#each targets as target (target)}
			<label class="flex items-center gap-2">
				<input
					type="radio"
					class="radio radio-sm"
					name="chat-widget-inbox"
					checked={params.inbox === target}
					onchange={() => set({ inbox: target })}
					data-testid="chat-widget-inbox"
					value={target}
				/>
				{referralLabels(target).who}
			</label>
		{/each}
	</fieldset>
{/if}
