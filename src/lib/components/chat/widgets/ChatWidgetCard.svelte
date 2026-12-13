<!--
	@component
	A widget the team sent into a team chat (`#lib/chatWidgets/catalog`), built live for whoever
	reads it with their own rights: the participant sees their own state and working buttons; the
	team sees the same card as far as it may read the participant's state anyway, the rest greyed
	(`WidgetPrivate`), the buttons shown still. Also the picker's preview before sending. Each card
	loads on its own, so a failing one does not take the thread down.
-->
<script lang="ts">
	import { CHAT_WIDGET_SPECS, type ChatWidget } from '#lib/chatWidgets/catalog';
	import type { ChatInbox } from '#lib/helpers/chat';
	import { m } from '#lib/paraglide/messages';
	import CertificateWidget from './CertificateWidget.svelte';
	import CheckInWidget from './CheckInWidget.svelte';
	import DocumentsWidget from './DocumentsWidget.svelte';
	import GuideWidget from './GuideWidget.svelte';
	import PaperhubWidget from './PaperhubWidget.svelte';
	import PaymentWidget from './PaymentWidget.svelte';
	import ReferralWidget from './ReferralWidget.svelte';
	import RoleWidget from './RoleWidget.svelte';
	import StatusWidget from './StatusWidget.svelte';
	import UpcomingWidget from './UpcomingWidget.svelte';
	import VenueWidget from './VenueWidget.svelte';
	import type { WidgetContext } from './widgetContext';

	interface Props extends WidgetContext {
		widget: ChatWidget;
		calendarEntryId?: string | null;
		guidePageId?: string | null;
		paperId?: string | null;
		inbox?: ChatInbox | null;
	}

	let {
		widget,
		conferenceId,
		participantId,
		live,
		calendarEntryId = null,
		guidePageId = null,
		paperId = null,
		inbox = null
	}: Props = $props();

	const spec = $derived(CHAT_WIDGET_SPECS[widget]);
	const context = $derived({ conferenceId, participantId, live });
</script>

<!-- a tinted head and a soft surface instead of a frame; the body is a shade off the chat -->
<article
	class="bg-base-200 text-base-content rounded-box flex w-full min-w-0 flex-col overflow-hidden shadow-sm sm:min-w-72"
	aria-label={spec.cardTitle()}
	data-testid="chat-widget"
	data-widget={widget}
>
	<header class="bg-primary/10 flex items-center gap-3 px-5 py-3">
		<span
			class="bg-primary text-primary-content grid size-9 shrink-0 place-items-center rounded-full"
		>
			<i aria-hidden="true" class="ph-duotone ph-{spec.icon} text-xl"></i>
		</span>
		<h3 class="text-base font-semibold">{spec.cardTitle()}</h3>
	</header>
	<div class="flex flex-col gap-4 px-5 py-4">
		<svelte:boundary>
			{#snippet pending()}
				<div class="skeleton bg-base-100 h-16 w-full"></div>
			{/snippet}
			{#snippet failed(_error, reset)}
				<p class="text-error flex flex-wrap items-center gap-2 text-sm" role="alert">
					<i aria-hidden="true" class="ph-duotone ph-warning"></i>
					{m.chatWidgetFailed()}
					<button type="button" class="btn btn-ghost btn-xs" onclick={reset}>{m.retry()}</button>
				</p>
			{/snippet}
			{#if widget === 'STATUS'}
				<StatusWidget {...context} />
			{:else if widget === 'CERTIFICATE'}
				<CertificateWidget {...context} />
			{:else if widget === 'PAYMENT'}
				<PaymentWidget {...context} />
			{:else if widget === 'DOCUMENTS'}
				<DocumentsWidget {...context} />
			{:else if widget === 'ROLE'}
				<RoleWidget {...context} />
			{:else if widget === 'CHECK_IN'}
				<CheckInWidget {...context} />
			{:else if widget === 'UPCOMING_EVENTS'}
				<UpcomingWidget {...context} {calendarEntryId} />
			{:else if widget === 'VENUE'}
				<VenueWidget {...context} />
			{:else if widget === 'GUIDE_PAGE'}
				<GuideWidget {...context} {guidePageId} />
			{:else if widget === 'PAPERHUB'}
				<PaperhubWidget {...context} {paperId} />
			{:else}
				<ReferralWidget {...context} {inbox} />
			{/if}
		</svelte:boundary>
	</div>
</article>
