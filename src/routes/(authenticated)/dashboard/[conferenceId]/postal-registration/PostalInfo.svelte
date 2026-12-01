<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { deadlineState as stateOf, formatDeadlineDay } from '#lib/helpers/deadline';

	/** What the postal registration is about, and until when the documents are to arrive. */
	interface Props {
		/** Which documents there are and who signs them, as HTML (`postalRegistrationTexts`). */
		documents: string;
		/** Until when the documents are to arrive; `null` for no deadline. */
		deadline: Date | null;
		/** The conference's time zone, which the deadline's day is read in. */
		timezone: string;
		onRead: () => void;
	}

	let { documents, deadline, timezone, onRead }: Props = $props();

	const deadlineState = $derived(stateOf({ deadline, now: new Date() }));
</script>

{#if deadline}
	<dl class="mb-4 grid gap-3 sm:grid-cols-3">
		<div class="bg-base-200 flex flex-col gap-1 p-4" data-testid="postal-deadline">
			<dt class="text-sm">{m.postalInfoDeadline()}</dt>
			<dd class="text-primary flex flex-wrap items-center gap-2 text-xl font-bold">
				{formatDeadlineDay({ deadline, timezone, locale: getLocale() })}
				{#if deadlineState === 'overdue'}
					<span class="badge badge-warning">{m.paymentDeadlineOverdue()}</span>
				{/if}
			</dd>
		</div>
	</dl>
{/if}

<div class="prose max-w-none">
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted: translation strings authored in messages/ -->
	{@html m.postalRegistrationIntroduction()}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted: translation strings authored in messages/ -->
	{@html documents}
	<div class="not-prose alert alert-info">
		<i aria-hidden="true" class="ph-fill ph-info text-2xl"></i>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted: translation strings authored in messages/ -->
		<span>{@html m.postalRegistrationTermsNotice()}</span>
	</div>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted: translation strings authored in messages/ -->
	{@html m.postalRegistrationOutro()}
</div>
<button type="button" class="btn btn-primary mt-4 self-end" onclick={onRead}>
	{m.next()}
	<i aria-hidden="true" class="ph-duotone ph-arrow-down"></i>
</button>
