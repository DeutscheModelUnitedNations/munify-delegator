<script lang="ts">
	import { resolve } from '$app/paths';
	import cancel from '#assets/undraw/cancel.svg';
	import { m } from '#lib/paraglide/messages';

	interface Props {
		conferenceIdForWaitingListLink?: string;
		/**
		 * Whether the person sent their application: it stays while they wait, and puts them before
		 * everybody on the waiting list who missed the deadline.
		 */
		applicationSent?: boolean;
	}

	let { conferenceIdForWaitingListLink, applicationSent = false }: Props = $props();
</script>

<div class="mx-auto flex max-w-[600px] flex-col items-center justify-center gap-10 p-4 max-sm:px-0">
	<img src={cancel} alt="Empty" class="w-1/2" />
	<h1 class="text-center text-3xl">{m.applicationRejected()}</h1>
	<p class="text-center">{m.applicationRejectedText()}</p>

	{#if conferenceIdForWaitingListLink}
		<div class="alert alert-info">
			<i aria-hidden="true" class="ph-duotone ph-clock-user text-2xl"></i>
			<div class="flex flex-col gap-2">
				<h2 class="text-2xl font-bold">{m.joinWaitingList()}</h2>
				<p>
					{applicationSent ? m.joinWaitingListText() : m.applicationNotCompletedWaitingListText()}
				</p>
				<a
					href={resolve('/(authenticated)/registration/[conferenceId]/waiting-list', {
						conferenceId: conferenceIdForWaitingListLink
					})}
					class="btn"
					>{m.joinWaitingListBtn()}<i aria-hidden="true" class="ph-fill ph-arrow-right"></i></a
				>
			</div>
		</div>
	{/if}

	<div class="flex flex-col gap-4 md:flex-row-reverse">
		<a class="btn" href={resolve('/')}>{m.backToHome()}</a>
	</div>
</div>
