<!--
	@component
	The payments the bank payment sync settled by itself, newest first, a page at a time. Fetched
	only while the section is open: nobody has to look at them, they are there to check.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import PagedList from '#lib/components/table/PagedList.svelte';
	import AutoConfirmedTable from './AutoConfirmedTable.svelte';

	interface Props {
		conferenceId: string;
		currency: string;
	}

	let { conferenceId, currency }: Props = $props();

	const where = $derived({
		result: { eq: 'RECEIVED' as const },
		paymentTransaction: { conference: { id: { eq: conferenceId } } }
	});
</script>

<PagedList
	pageSize={25}
	count={() => client.subscribe.bankTransfersCount({ __args: { where } })}
	page={(page) =>
		client.subscribe.bankTransfers({
			__args: { where, orderBy: { bookedAt: 'desc', id: 'desc' }, ...page },
			externalId: true,
			amount: true,
			bookedAt: true,
			paymentTransactionId: true
		})}
>
	{#snippet children(transfers)}
		<AutoConfirmedTable {transfers} {conferenceId} {currency} />
	{/snippet}
	{#snippet empty()}
		<p class="py-4 text-center text-base-content/60">{m.paymentsAutoEmpty()}</p>
	{/snippet}
</PagedList>
