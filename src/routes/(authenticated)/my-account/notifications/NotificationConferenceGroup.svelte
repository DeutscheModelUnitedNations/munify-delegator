<!--
	@component
	One conference's rows of the notification matrix: its heading with the buttons switching all of
	it and whether Slack reaches the caller there, then a line per topic with both channels and the
	summary. The mails to the team have no summary, and keep at least one channel.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import NotificationAllButtons from './NotificationAllButtons.svelte';
	import NotificationRow, { type NotificationRowSetting } from './NotificationRow.svelte';
	import SlackConnectionNote from './SlackConnectionNote.svelte';

	interface Props {
		conference: {
			conferenceId: string;
			conferenceTitle: string;
			slackWorkspaceName?: string | null;
			settings: NotificationRowSetting[];
		};
		/** A switch of everything is underway. */
		busy: boolean;
		onsetall: (enabled: boolean) => void;
	}

	let { conference, busy, onsetall }: Props = $props();

	const slackTestUnavailable = $derived(
		conference.slackWorkspaceName ? undefined : m.notificationsTestNoWorkspace()
	);
</script>

<tbody data-testid="notifications-conference">
	<tr class="bg-base-200/60">
		<th colspan="4" scope="rowgroup" class="font-normal">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="text-base-content text-base font-bold">
					{conference.conferenceTitle}
				</span>
				{#if conference.settings.length > 0}
					<NotificationAllButtons
						settings={conference.settings}
						enableLabel={m.notificationsEnableAllOf({ conference: conference.conferenceTitle })}
						disableLabel={m.notificationsDisableAllOf({ conference: conference.conferenceTitle })}
						{busy}
						onset={onsetall}
					/>
				{/if}
			</div>
			<svelte:boundary>
				<SlackConnectionNote
					conferenceId={conference.conferenceId}
					workspaceName={conference.slackWorkspaceName ?? null}
				/>
				{#snippet pending()}
					<div class="skeleton mt-1 h-4 w-2/3"></div>
				{/snippet}
			</svelte:boundary>
		</th>
	</tr>
	{#each conference.settings as setting (setting.id)}
		<NotificationRow conferenceId={conference.conferenceId} {setting} {slackTestUnavailable} />
	{:else}
		<tr>
			<td colspan="4" class="text-base-content/70 pl-8 text-sm">
				{m.notificationsNoTopics()}
			</td>
		</tr>
	{/each}
</tbody>
