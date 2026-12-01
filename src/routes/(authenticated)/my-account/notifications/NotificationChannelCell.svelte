<!--
	@component
	One channel of one notification line: the switch, saved right away, and the test of it (none for
	the summary). `locked` keeps a switch on that may not go off: the last way the mails to the team
	reach somebody.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import type { PreferenceChannel, TopicKey } from '#lib/helpers/teamNotifications';
	import NotificationTestButton from './NotificationTestButton.svelte';

	interface Props {
		conferenceId: string;
		key: TopicKey;
		channel: PreferenceChannel;
		/** What the topic is called. */
		label: string;
		checked: boolean;
		/** Why the test cannot be sent (no Slack workspace). */
		testUnavailable?: string;
		/** Why the switch cannot go off; it is disabled then. */
		locked?: string;
	}

	let { conferenceId, key, channel, label, checked, testUnavailable, locked }: Props = $props();

	const toggleLabel = $derived(
		channel === 'EMAIL'
			? m.notificationsToggleEmail({ topic: label })
			: channel === 'SLACK'
				? m.notificationsToggleSlack({ topic: label })
				: m.notificationsToggleDigest({ topic: label })
	);

	/** Saves the switch; one that could not be saved goes back to where it was. */
	async function save(input: HTMLInputElement) {
		const enabled = input.checked;
		try {
			await client.mutate.setNotificationPreference({
				__args: {
					conferenceId,
					topic: key.topic,
					teamFunctionId: key.teamFunctionId,
					channel,
					enabled
				}
			});
		} catch {
			// the failure is toasted globally
			input.checked = !enabled;
		}
	}
</script>

<td class="text-center whitespace-nowrap">
	<input
		type="checkbox"
		class="toggle toggle-primary toggle-sm"
		aria-label={toggleLabel}
		title={locked}
		disabled={!!locked}
		{checked}
		onchange={(event) => save(event.currentTarget)}
	/>
	{#if channel !== 'DIGEST'}
		<NotificationTestButton {conferenceId} {key} {channel} {label} unavailable={testUnavailable} />
	{/if}
</td>
