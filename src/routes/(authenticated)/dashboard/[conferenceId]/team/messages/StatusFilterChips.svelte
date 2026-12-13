<!--
	@component
	Narrows the team's chat list by where a chat stands: everything, what is still open (unread, or
	an inbox's chat nobody finished) or what somebody is working on (`keptByStatus`).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { STATUS_FILTERS, type StatusFilter } from '#lib/components/chat/readState';

	interface Props {
		selected: StatusFilter;
		onSelect: (filter: StatusFilter) => void;
	}

	let { selected, onSelect }: Props = $props();

	const LABEL: Record<StatusFilter, () => string> = {
		ALL: m.chatStatusFilterAll,
		OPEN: m.chatStatusFilterOpen,
		IN_PROGRESS: m.chatStatusFilterInProgress
	};
	const ICON: Record<StatusFilter, string | null> = {
		ALL: null,
		OPEN: 'tray',
		IN_PROGRESS: 'hourglass-medium'
	};
</script>

<div
	class="bg-base-content/5 flex gap-0.5 rounded-field p-0.5"
	role="group"
	aria-label={m.chatStatusFilterLabel()}
	data-testid="chat-status-filter"
	data-tour="team.messages.status"
>
	{#each STATUS_FILTERS as filter (filter)}
		{@const pressed = selected === filter}
		{@const icon = ICON[filter]}
		<button
			type="button"
			class={[
				'btn btn-xs h-7 flex-1 gap-1 border-0 px-2 font-medium',
				pressed
					? 'bg-base-100 text-base-content shadow-sm'
					: 'btn-ghost text-base-content/70 shadow-none'
			]}
			aria-pressed={pressed}
			onclick={() => onSelect(filter)}
			data-testid="chat-status-filter-{filter}"
		>
			{#if icon}<i aria-hidden="true" class="ph-duotone ph-{icon}"></i>{/if}
			{LABEL[filter]()}
		</button>
	{/each}
</div>
