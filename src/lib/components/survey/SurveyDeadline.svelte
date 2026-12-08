<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { formatInTimezone } from '#lib/helpers/conferenceTimezoneDate';
	import { deadlineState } from '#lib/helpers/deadline';

	/**
	 * Whether a survey is still open and until when, in the conference's timezone, plus the
	 * reader's own time where their timezone differs.
	 */
	interface Props {
		deadline: Date | string;
		conferenceTimezone: string;
		/** A line of muted text instead of badges, for places where the deadline is secondary. */
		plain?: boolean;
	}

	let { deadline, conferenceTimezone, plain = false }: Props = $props();

	let deadlineDate = $derived(new Date(deadline));
	let isClosed = $derived(deadlineState({ deadline: deadlineDate, now: new Date() }) === 'overdue');

	let userTimezone = $derived(Intl.DateTimeFormat().resolvedOptions().timeZone);
	let timezoneDiffers = $derived(userTimezone !== conferenceTimezone);

	let conferenceTimeFormatted = $derived(
		formatInTimezone({ date: deadlineDate, timezone: conferenceTimezone })
	);
	let userTimeFormatted = $derived(
		formatInTimezone({ date: deadlineDate, timezone: userTimezone })
	);
</script>

{#if plain}
	<span class="text-base-content/60 flex flex-wrap items-center gap-x-1.5 text-xs">
		{#if isClosed}
			<i aria-hidden="true" class="ph-duotone ph-lock"></i>
			{m.surveyClosed()}
		{:else}
			<i aria-hidden="true" class="ph-duotone ph-clock"></i>
			{m.surveyOpen({ deadline: conferenceTimeFormatted })}
			{#if timezoneDiffers}
				<span>({userTimeFormatted} {m.yourTime()})</span>
			{/if}
		{/if}
	</span>
{:else}
	<div class="flex flex-col gap-0.5">
		<div class="flex flex-col md:flex-row gap-2">
			{#if isClosed}
				<span class="badge badge-error badge-sm">{m.surveyClosed()}</span>
			{:else}
				<span class="badge badge-success badge-sm">
					{m.surveyOpen({ deadline: conferenceTimeFormatted })}
				</span>
				{#if timezoneDiffers}
					<span class="badge badge-success badge-outline badge-sm">
						{userTimeFormatted} ({m.yourTime()})
					</span>
				{/if}
			{/if}
		</div>
	</div>
{/if}
