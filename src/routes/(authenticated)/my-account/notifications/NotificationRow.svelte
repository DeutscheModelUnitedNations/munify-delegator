<!--
	@component
	One topic of the notification matrix: its name, mail and Slack with their tests, and whether it
	is in the summary (a dash where it cannot be). The mails to the team keep at least one channel:
	the last one on cannot be switched off.
-->
<script lang="ts" module>
	import type { NotificationTopic } from '#lib/helpers/teamNotifications';

	export interface NotificationRowSetting {
		id: string;
		topic: NotificationTopic;
		teamFunctionId?: string | null;
		functionKind?: string | null;
		committeeAbbreviation?: string | null;
		committeeName?: string | null;
		roleName?: string | null;
		/** Null where the topic tells only in the summary (papers: per agenda item instead). */
		email: boolean | null;
		slack: boolean | null;
		digest?: boolean | null;
	}
</script>

<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { notificationTopicLabel } from '#lib/helpers/teamNotificationLabels';
	import NotificationChannelCell from './NotificationChannelCell.svelte';

	interface Props {
		conferenceId: string;
		setting: NotificationRowSetting;
		/** Why Slack cannot be tested (no workspace). */
		slackTestUnavailable?: string;
	}

	let { conferenceId, setting, slackTestUnavailable }: Props = $props();

	const label = $derived(notificationTopicLabel(setting));
	const key = $derived({ topic: setting.topic, teamFunctionId: setting.teamFunctionId ?? null });
	/** Why a channel of the mails to the team cannot go off: it is the only one on. */
	const lockedIfLast = (on: boolean, other: boolean | null) =>
		setting.topic === 'TEAM_MAILS' && on && !other ? m.notificationsTeamMailsLocked() : undefined;
</script>

{#snippet none(text: string)}
	<td class="text-base-content/50 text-center text-xs">
		<span aria-hidden="true">–</span>
		<span class="sr-only">{text}</span>
	</td>
{/snippet}

<tr data-testid="notification-row" data-topic={`${setting.topic}:${setting.teamFunctionId ?? ''}`}>
	<th scope="row" class="pl-8 font-normal">
		<span class="font-medium">{label}</span>
		{#if setting.committeeName}
			<span class="text-base-content/70 block text-xs">{setting.committeeName}</span>
		{/if}
	</th>
	{#if setting.email === null}
		{@render none(m.notificationsOnlyDigest())}
	{:else}
		<NotificationChannelCell
			{conferenceId}
			{key}
			channel="EMAIL"
			{label}
			checked={setting.email}
			locked={lockedIfLast(setting.email, setting.slack)}
		/>
	{/if}
	{#if setting.slack === null}
		{@render none(m.notificationsOnlyDigest())}
	{:else}
		<NotificationChannelCell
			{conferenceId}
			{key}
			channel="SLACK"
			{label}
			checked={setting.slack}
			testUnavailable={slackTestUnavailable}
			locked={lockedIfLast(setting.slack, setting.email)}
		/>
	{/if}
	{#if setting.digest === null || setting.digest === undefined}
		{@render none(m.notificationsNoDigest())}
	{:else}
		<NotificationChannelCell
			{conferenceId}
			{key}
			channel="DIGEST"
			{label}
			checked={setting.digest}
		/>
	{/if}
</tr>
