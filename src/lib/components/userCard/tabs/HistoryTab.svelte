<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import EmailLogSection from '../sections/EmailLogSection.svelte';
	import OtherConferences from '../sections/OtherConferences.svelte';
	import AccountActionLog from '../sections/AccountActionLog.svelte';

	/**
	 * What reached the person by mail, the other conferences they took part in and, for whoever may
	 * manage their login, what the team changed on it.
	 */
	interface Props {
		userId: string;
		conferenceId: string;
		/** The person has a part in this conference, so it may have written to them */
		emails: boolean;
		/** The caller may manage the person's login, so reads what was changed on it */
		accountLog: boolean;
	}

	let { userId, conferenceId, emails, accountLog }: Props = $props();
</script>

<div
	class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(34rem,(100%-3rem)/2)),1fr))] items-start gap-x-12 gap-y-6"
>
	{#if emails}
		<EmailLogSection {userId} {conferenceId} />
	{/if}
	<section class="flex min-w-0 flex-col gap-2">
		<h3 class="text-lg font-bold">{m.conferences()}</h3>
		<OtherConferences {userId} {conferenceId} />
	</section>
	{#if accountLog}
		<AccountActionLog {userId} {conferenceId} />
	{/if}
</div>
