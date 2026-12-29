<!--
	@component
	When the caller is told, the same in every conference they are on the team of: how long a message
	or a submitted paper waits before it is told, the pause after a notification, and the summary of
	what waits (every 1-3 days at an hour, by mail and/or Slack), with a button sending it right now.
	Each select saves right away.
-->
<script lang="ts">
	import { client, type Mutation } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import FormFieldset from '#lib/components/form/FormFieldset.svelte';
	import {
		COOLDOWN_OPTIONS,
		DELAY_OPTIONS,
		DIGEST_INTERVAL_OPTIONS
	} from '#lib/helpers/notificationSchedule';
	import {
		createSaveTickets,
		cooldownLabel,
		delayLabel,
		digestChannelOf,
		digestChannelChange,
		DIGEST_CHANNELS,
		type DigestChannel
	} from './scheduleOptions';
	import DigestTestButton from './DigestTestButton.svelte';

	const schedule = $derived(
		await client.subscribe.myNotificationSchedule({
			delayMinutes: true,
			cooldownMinutes: true,
			digestIntervalDays: true,
			digestHour: true,
			digestEmail: true,
			digestSlack: true
		})
	);

	const digestOff = $derived(schedule.digestIntervalDays === null);
	const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

	type Change = NonNullable<Parameters<Mutation['updateNotificationSchedule']>[0]>;

	const tickets = createSaveTickets<HTMLSelectElement, string>();

	/**
	 * Saves one change; a select that could not be saved goes back to what the server last stored,
	 * unless a newer change of it started meanwhile.
	 */
	async function save({
		change,
		select,
		stored
	}: {
		change: Change;
		select: HTMLSelectElement;
		stored: string;
	}) {
		const value = select.value;
		const ticket = tickets.take({ control: select, stored });
		try {
			await tickets.queue({
				control: select,
				task: async () => {
					await client.mutate.updateNotificationSchedule({ __args: change });
				}
			});
			tickets.confirm({ control: select, value });
		} catch {
			// the failure is toasted globally
			const previous = tickets.revertTo({ control: select, ticket });
			if (previous !== undefined) select.value = previous;
		}
	}

	const channelLabel = (channel: DigestChannel) =>
		channel === 'EMAIL'
			? m.notificationsChannelEmail()
			: channel === 'SLACK'
				? m.notificationsChannelSlack()
				: m.notificationsDigestEmailAndSlack();
</script>

<section class="flex flex-col gap-4" data-testid="notification-schedule">
	<FormFieldset title={m.notificationsTimingTitle()}>
		{#snippet icon()}
			<i aria-hidden="true" class="ph-duotone ph-timer"></i>
		{/snippet}
		<p class="text-base-content/70 text-sm">{m.notificationsTimingIntro()}</p>
		<div class="grid gap-3 sm:grid-cols-2">
			<label class="flex flex-col gap-1">
				<span class="label">{m.notificationsDelayLabel()}</span>
				<select
					class="select select-sm w-full"
					data-testid="notification-delay"
					value={String(schedule.delayMinutes)}
					onchange={(event) =>
						save({
							change: { delayMinutes: Number(event.currentTarget.value) },
							select: event.currentTarget,
							stored: String(schedule.delayMinutes)
						})}
				>
					{#each DELAY_OPTIONS as minutes (minutes)}
						<option value={String(minutes)}>{delayLabel(minutes)}</option>
					{/each}
				</select>
				<span class="text-base-content/70 text-xs">{m.notificationsDelayHint()}</span>
			</label>
			<label class="flex flex-col gap-1">
				<span class="label">{m.notificationsCooldownLabel()}</span>
				<select
					class="select select-sm w-full"
					data-testid="notification-cooldown"
					value={String(schedule.cooldownMinutes)}
					onchange={(event) =>
						save({
							change: { cooldownMinutes: Number(event.currentTarget.value) },
							select: event.currentTarget,
							stored: String(schedule.cooldownMinutes)
						})}
				>
					{#each COOLDOWN_OPTIONS as minutes (minutes)}
						<option value={String(minutes)}>{cooldownLabel(minutes)}</option>
					{/each}
				</select>
				<span class="text-base-content/70 text-xs">{m.notificationsCooldownHint()}</span>
			</label>
		</div>
	</FormFieldset>

	<FormFieldset title={m.notificationsDigestTitle()}>
		{#snippet icon()}
			<i aria-hidden="true" class="ph-duotone ph-newspaper"></i>
		{/snippet}
		<p class="text-base-content/70 text-sm">{m.notificationsDigestIntro()}</p>
		<div class="grid gap-3 sm:grid-cols-3">
			<label class="flex flex-col gap-1">
				<span class="label">{m.notificationsDigestIntervalLabel()}</span>
				<select
					class="select select-sm w-full"
					data-testid="notification-digest-interval"
					value={schedule.digestIntervalDays === null ? '' : String(schedule.digestIntervalDays)}
					onchange={(event) => {
						const value = event.currentTarget.value;
						save({
							change: { digestIntervalDays: value === '' ? null : Number(value) },
							select: event.currentTarget,
							stored:
								schedule.digestIntervalDays === null ? '' : String(schedule.digestIntervalDays)
						});
					}}
				>
					<option value="">{m.notificationsDigestOff()}</option>
					{#each DIGEST_INTERVAL_OPTIONS as days (days)}
						<option value={String(days)}>{m.notificationsDigestEvery({ days })}</option>
					{/each}
				</select>
			</label>
			<label class="flex flex-col gap-1">
				<span class="label">{m.notificationsDigestHourLabel()}</span>
				<select
					class="select select-sm w-full"
					data-testid="notification-digest-hour"
					disabled={digestOff}
					value={String(schedule.digestHour)}
					onchange={(event) =>
						save({
							change: { digestHour: Number(event.currentTarget.value) },
							select: event.currentTarget,
							stored: String(schedule.digestHour)
						})}
				>
					{#each HOURS as hour (hour)}
						<option value={String(hour)}>{m.notificationsDigestHour({ hour })}</option>
					{/each}
				</select>
			</label>
			<label class="flex flex-col gap-1">
				<span class="label">{m.notificationsDigestChannelLabel()}</span>
				<select
					class="select select-sm w-full"
					data-testid="notification-digest-channel"
					disabled={digestOff}
					value={digestChannelOf(schedule)}
					onchange={(event) => {
						const channel = DIGEST_CHANNELS.find((one) => one === event.currentTarget.value);
						if (!channel) return;
						save({
							change: digestChannelChange(channel),
							select: event.currentTarget,
							stored: digestChannelOf(schedule)
						});
					}}
				>
					{#each DIGEST_CHANNELS as channel (channel)}
						<option value={channel}>{channelLabel(channel)}</option>
					{/each}
				</select>
			</label>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-2">
			<span class="text-base-content/70 text-xs">{m.notificationsDigestHint()}</span>
			<DigestTestButton />
		</div>
	</FormFieldset>
</section>
