<!--
	@component
	One page of the payments the bank payment sync settled by itself (`AutoConfirmed`), with whom each
	paid for.
-->
<script lang="ts">
	import { fetchAllRows } from '#lib/api/allRows';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { resolve } from '$app/paths';
	import { getLocale } from '#lib/paraglide/runtime';
	import { namesByPayment } from './reviewCases';

	interface Props {
		transfers: readonly {
			id: string;
			externalId: number;
			amount: number;
			bookedAt: Date;
			paymentTransactionId: string;
		}[];
		conferenceId: string;
		currency: string;
	}

	let { transfers, conferenceId, currency }: Props = $props();

	// joined, so a new answer with the same payments does not ask for the people again
	const paymentIds = $derived(transfers.map((transfer) => transfer.paymentTransactionId).join(','));

	// read on their own: a person participant care may not see leaves a gap, not a failed query
	const users = $derived(await fetchCovered(paymentIds.split(',').filter(Boolean)));

	/** Everybody the payments cover: one paying for a school covers many, so a page of them at a time */
	async function fetchCovered(ids: string[]) {
		if (ids.length === 0) return [];
		return fetchAllRows((page) =>
			client.query.users({
				__args: {
					where: { paymentTransactionsReferences: { paymentTransaction: { id: { in: ids } } } },
					orderBy: { id: 'asc' },
					...page
				},
				givenName: true,
				familyName: true,
				paymentTransactionsReferences: {
					__args: { where: { paymentTransactionId: { in: ids } }, limit: 100 },
					paymentTransactionId: true
				}
			})
		);
	}

	const coveredNames = $derived(namesByPayment(users));
</script>

<div class="overflow-x-auto">
	<table class="table table-sm">
		<thead>
			<tr>
				<th scope="col" aria-sort="descending">{m.paymentsAutoBooked()}</th>
				<th scope="col">{m.paymentsAutoReference()}</th>
				<th scope="col">{m.paymentsAutoCovered()}</th>
				<th scope="col" class="text-right">{m.paymentsAutoAmount()}</th>
				<th scope="col">{m.paymentCaseTransfer()}</th>
			</tr>
		</thead>
		<tbody>
			{#each transfers as transfer (transfer.id)}
				<tr>
					<td class="whitespace-nowrap">
						{new Date(transfer.bookedAt).toLocaleDateString(getLocale())}
					</td>
					<td class="whitespace-nowrap">
						<a
							class="link font-mono font-bold"
							href={resolve(
								`dashboard/${conferenceId}/team/payments?searchValue=${encodeURIComponent(transfer.paymentTransactionId)}#reference-lookup`
							)}
						>
							{transfer.paymentTransactionId}
						</a>
					</td>
					<td class="min-w-48">{coveredNames.get(transfer.paymentTransactionId)?.join(', ')}</td>
					<td class="text-right font-mono whitespace-nowrap">
						{transfer.amount.toLocaleString(getLocale(), { style: 'currency', currency })}
					</td>
					<td class="text-base-content/60">{transfer.externalId}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
