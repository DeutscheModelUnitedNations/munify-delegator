<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import EChartsBase from '#lib/components/charts/echarts/EChartsBase.svelte';
	import { messageNetworkOptions } from './messageCharts';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			messages: {
				network: {
					nodes: {
						key: true,
						kind: true,
						name: true,
						abbreviation: true,
						sent: true,
						received: true
					},
					edges: { from: true, to: true, messages: true }
				}
			}
		})
	);
	const network = $derived(stats.messages.network);

	const nodes = $derived(
		network.nodes.map((node) => ({
			key: node.key,
			kind: node.kind,
			label:
				node.kind === 'OTHER'
					? m.statsMessagesNetworkOther()
					: (node.abbreviation ?? node.name ?? node.key),
			sent: node.sent,
			received: node.received
		}))
	);
	const labelOf = $derived(new Map(nodes.map((node) => [node.key, node.label])));
	const edges = $derived(
		network.edges.map((edge) => ({ from: edge.from, to: edge.to, messages: edge.messages }))
	);
	const options = $derived(
		messageNetworkOptions({ nodes, edges, seriesName: m.statsMessagesDirect() })
	);

	let tableOpen = $state(false);
</script>

<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12">
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-graph text-base-content/70"></i>
			{m.statsMessagesNetwork()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsMessagesNetworkDescription()}</p>
		{#if edges.length === 0}
			<p class="text-sm text-base-content/60">{m.statsMessagesNetworkNone()}</p>
		{:else}
			<!-- the table below says the same for screen readers -->
			<div aria-hidden="true">
				<EChartsBase {options} height="480px" notMerge={true} />
			</div>
			<div
				class="collapse collapse-arrow border border-base-300 mt-3 {tableOpen
					? 'collapse-open'
					: ''}"
			>
				<button
					type="button"
					class="collapse-title w-full cursor-pointer py-2 min-h-0 text-left text-sm font-medium"
					aria-expanded={tableOpen}
					onclick={() => (tableOpen = !tableOpen)}
				>
					{m.statsMessagesNetworkTable()}
				</button>
				<div class="collapse-content overflow-x-auto">
					<table class="table table-sm">
						<thead>
							<tr>
								<th scope="col">{m.statsMessagesNetworkFrom()}</th>
								<th scope="col">{m.statsMessagesNetworkTo()}</th>
								<th scope="col" class="text-right">{m.statsMessages()}</th>
							</tr>
						</thead>
						<tbody>
							{#each edges as edge (`${edge.from}>${edge.to}`)}
								<tr>
									<td>{labelOf.get(edge.from)}</td>
									<td>{labelOf.get(edge.to)}</td>
									<td class="text-right tabular-nums">{edge.messages}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/if}
	</div>
</section>
