<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';

	/** The footer under every mail the conference sends: whether it has one, and the way to edit it. */
	interface Props {
		conferenceId: string;
		onedit: () => void;
	}

	let { conferenceId, onedit }: Props = $props();

	const footers = $derived(
		await client.liveQuery.conferenceEmailFooters({
			__args: { where: { conferenceId: { eq: conferenceId } } },
			locale: true
		})
	);
	const written = $derived(footers.length > 0);
</script>

<div
	class="flex flex-col gap-1 border-l-4 border-transparent py-1 pl-3"
	data-tour="team.emails.footer"
>
	<div class="flex flex-wrap items-center gap-2">
		<i aria-hidden="true" class="ph-duotone ph-signature text-primary"></i>
		<span class="font-semibold">{m.emailFooterTitle()}</span>
		{#if written}
			<span class="badge badge-primary badge-soft badge-sm">{m.emailTextCustomized()}</span>
		{/if}
		<span class="flex-1"></span>
		<button class="btn btn-ghost btn-sm" onclick={onedit}>
			<i aria-hidden="true" class="ph-duotone ph-pen"></i>
			{m.emailTextEdit()}
		</button>
	</div>
	<p class="text-base-content/70 text-sm">
		{written ? m.emailFooterDescription() : m.emailFooterNone()}
	</p>
</div>
