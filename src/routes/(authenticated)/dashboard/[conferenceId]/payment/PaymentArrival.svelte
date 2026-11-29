<script lang="ts">
	import StageBar from '#lib/components/flowSteps/StageBar.svelte';
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';

	/**
	 * Waiting for the money: how far the payment is, where to look up the transfer again, and what to
	 * do when nothing happens. The step ends when participant care marks the money received, which
	 * turns the page into the paid one.
	 */
	interface Props {
		reference: string;
		createdAt: Date;
		transferReportedAt: Date | null;
		/** The transfer's details, to look them up again. */
		details: Snippet;
		/** Starting over. */
		restart: Snippet;
	}

	let { reference, createdAt, transferReportedAt, details, restart }: Props = $props();

	const onDay = (date: Date) => new Date(date).toLocaleDateString(getLocale());
	const stages = $derived([
		{ label: m.paymentStageReference(), at: onDay(createdAt), done: true },
		{
			label: m.paymentStageTransferred(),
			at: transferReportedAt ? m.paymentStageReportedOn({ date: onDay(transferReportedAt) }) : '',
			done: !!transferReportedAt
		},
		{ label: m.paymentStageReceived(), at: m.paymentStageStillOpen(), done: false }
	]);
</script>

<div class="flex flex-col gap-4">
	<StageBar label={m.paymentStagesLabel()} {stages} />

	<div role="note" class="alert alert-info">
		<i aria-hidden="true" class="ph-duotone ph-hourglass-medium text-2xl"></i>
		<span>{m.paymentArrivalText({ reference })}</span>
	</div>

	<details class="bg-base-200 p-4">
		<summary class="cursor-pointer font-bold">{m.paymentShowTransferDetails()}</summary>
		<div class="mt-4">{@render details()}</div>
	</details>

	<div class="border-base-300 flex flex-col gap-2 border-t pt-4">
		<h3 class="font-bold">{m.paymentSomethingWrong()}</h3>
		<p class="text-base-content/80 text-sm">{m.paymentSomethingWrongText()}</p>
		<div class="flex flex-wrap gap-2">{@render restart()}</div>
	</div>
</div>
