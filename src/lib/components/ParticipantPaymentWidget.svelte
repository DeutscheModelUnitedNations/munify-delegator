<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import { formatMoney } from '#lib/helpers/paymentFormat';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { resolve } from '$app/paths';
	import formatNames from '#lib/helpers/formatNames';
	import ToneIcon from './userCard/ui/ToneIcon.svelte';

	interface Props {
		userId: string;
		conferenceId: string;
	}

	let { userId, conferenceId }: Props = $props();

	const person = { id: true, givenName: true, familyName: true } as const;

	// The payments covering the person, and those they made for others.
	const transactions = $derived(
		await client.liveQuery.paymentTransactions({
			__args: {
				where: {
					conference: { id: { eq: conferenceId } },
					OR: [{ user: { id: { eq: userId } } }, { paymentFor: { user: { id: { eq: userId } } } }]
				},
				orderBy: { createdAt: 'desc' }
			},
			id: true,
			amount: true,
			recievedAt: true,
			conference: { id: true, currency: true },
			user: person,
			paymentFor: { id: true, user: person }
		})
	);

	const formatAmount = (transaction: (typeof transactions)[number]) =>
		formatMoney({
			amount: transaction.amount,
			currency: transaction.conference.currency ?? 'EUR',
			locale: getLocale()
		});

	const nameOf = (user: { givenName: string; familyName: string }) =>
		formatNames({
			givenName: user.givenName,
			familyName: user.familyName,
			options: {
				givenNameUppercase: false,
				familyNameUppercase: false
			}
		});
</script>

<!-- One block per payment, flush with the section's status above: its state in front of the
     label, then the reference, what came in, whom else it concerns and where it is handled -->
{#each transactions as transaction (transaction.id)}
	{@const amount = formatAmount(transaction)}
	{@const others = transaction.paymentFor.filter((covered) => covered.user.id !== userId)}
	<div class="flex flex-col gap-0.5 py-2 text-sm">
		<span class="text-base-content/60 flex items-center gap-1.5 text-xs">
			<ToneIcon
				icon={transaction.recievedAt ? 'check-circle' : 'hourglass-medium'}
				tone={transaction.recievedAt ? 'success' : 'warning'}
				small
			/>
			{m.paymentReference()}
		</span>
		<span class="font-mono text-base tracking-wide">{transaction.id}</span>
		<span class="text-base-content/70">
			{transaction.recievedAt
				? m.paymentReferenceReceived({
						amount,
						date: new Date(transaction.recievedAt).toLocaleDateString(getLocale(), {
							dateStyle: 'medium'
						})
					})
				: m.paymentReferencePending({ amount })}
		</span>
		<!-- Who else the payment concerns: whoever paid for the person, or whom they paid for -->
		{#if transaction.user.id !== userId}
			<span class="text-base-content/60 text-xs">
				{m.paymentPaidBy({ name: nameOf(transaction.user) })}
			</span>
		{:else if others.length > 0}
			<span class="text-base-content/60 text-xs">
				{m.paymentAlsoCovers({ names: others.map((covered) => nameOf(covered.user)).join(', ') })}
			</span>
		{/if}
		<a
			class="link link-hover text-primary mt-1 inline-flex items-center gap-1 self-start"
			href={resolve(
				`/(authenticated)/dashboard/[conferenceId]/team/payments?searchValue=${transaction.id}`,
				{ conferenceId }
			)}
		>
			<i aria-hidden="true" class="ph-duotone ph-arrow-right"></i>
			{m.paymentReferenceOpen()}
		</a>
	</div>
{/each}
