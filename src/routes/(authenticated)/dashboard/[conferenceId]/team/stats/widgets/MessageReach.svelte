<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { durationText, shareOf } from './messageCharts';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			messages: {
				messages: { total: true },
				chats: { total: true },
				reach: {
					seated: true,
					wroteAny: true,
					wroteTeam: true,
					wroteDirect: true,
					wroteDelegationGroup: true,
					wroteCommitteeGroup: true,
					wroteRoleGroup: true
				},
				responses: {
					answered: true,
					unanswered: true,
					medianMinutes: true,
					waiting: true,
					archived: true
				}
			}
		})
	);
	const reach = $derived(stats.messages.reach);
	const responses = $derived(stats.messages.responses);
	const perChat = $derived(
		stats.messages.chats.total > 0
			? (stats.messages.messages.total / stats.messages.chats.total).toLocaleString(getLocale(), {
					maximumFractionDigits: 1
				})
			: '–'
	);

	const reachRows = $derived([
		{ label: m.statsMessagesToTeam(), count: reach.wroteTeam },
		{ label: m.statsMessagesDirect(), count: reach.wroteDirect },
		{ label: m.statsMessagesDelegationGroups(), count: reach.wroteDelegationGroup },
		{ label: m.statsMessagesCommitteeGroups(), count: reach.wroteCommitteeGroup },
		{ label: m.statsMessagesRoleGroups(), count: reach.wroteRoleGroup }
	]);

	const median = $derived(
		durationText({
			minutes: responses.medianMinutes ?? null,
			texts: {
				days: m.statsMessagesDaysHours,
				hours: m.statsMessagesHoursMinutes,
				minutes: m.statsMessagesMinutes
			}
		})
	);
</script>

<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-6">
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-users text-base-content/70"></i>
			{m.statsMessagesReach()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsMessagesReachDescription()}</p>
		{#if reach.seated === 0}
			<p class="text-sm text-base-content/60">{m.statsMessagesNoSeated()}</p>
		{:else}
			<div class="stats stats-horizontal w-full">
				<div class="stat py-3 px-4">
					<div class="stat-title text-xs">{m.statsMessagesWroteAny()}</div>
					<div class="stat-value text-2xl">
						{shareOf({ part: reach.wroteAny, whole: reach.seated })} %
					</div>
					<div class="stat-desc">
						{m.statsMessagesOfSeated({ count: reach.wroteAny, total: reach.seated })}
					</div>
				</div>
				<div class="stat py-3 px-4">
					<div class="stat-title text-xs">{m.statsMessagesPerChat()}</div>
					<div class="stat-value text-2xl">{perChat}</div>
				</div>
			</div>
			<ul class="flex flex-col gap-2 mt-2">
				{#each reachRows as row (row.label)}
					{@const share = shareOf({ part: row.count, whole: reach.seated })}
					<li class="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-2 text-sm">
						<span>{row.label}</span>
						<progress
							class="progress progress-primary"
							value={share}
							max="100"
							aria-label={row.label}
						></progress>
						<span class="tabular-nums text-right">
							{share} % ({row.count})
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-6">
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-timer text-base-content/70"></i>
			{m.statsMessagesResponses()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsMessagesResponsesDescription()}</p>
		<div class="stats stats-vertical sm:stats-horizontal w-full">
			<div class="stat py-3 px-4">
				<div class="stat-title text-xs">{m.statsMessagesMedianResponse()}</div>
				<div class="stat-value text-2xl">{median}</div>
				<div class="stat-desc">
					{m.statsMessagesAnswered({
						answered: responses.answered,
						unanswered: responses.unanswered
					})}
				</div>
			</div>
			<div class="stat py-3 px-4">
				<div class="stat-title text-xs">{m.statsMessagesWaiting()}</div>
				<div class="stat-value text-2xl" class:text-warning={responses.waiting > 0}>
					{responses.waiting}
				</div>
				<div class="stat-desc whitespace-normal">{m.statsMessagesWaitingDescription()}</div>
			</div>
			<div class="stat py-3 px-4">
				<div class="stat-title text-xs">{m.statsMessagesArchived()}</div>
				<div class="stat-value text-2xl">{responses.archived}</div>
			</div>
		</div>
	</div>
</section>
