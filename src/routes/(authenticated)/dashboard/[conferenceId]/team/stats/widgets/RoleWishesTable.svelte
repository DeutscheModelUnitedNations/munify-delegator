<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import ChartDataTable from '#lib/components/charts/ChartDataTable.svelte';
	import type { RoleWishes } from './roleWishChart';

	// The figures of the role wish chart, for every role of the shown kind: per wish place how
	// many delegations wished for it and how many of those got it (the chart's green share).
	let { roles, roleLabel }: { roles: RoleWishes[]; roleLabel: (role: RoleWishes) => string } =
		$props();

	// Every role is listed, so the places can reach further than the chart's top roles.
	const ranks = $derived(
		Array.from(
			{ length: Math.max(0, ...roles.flatMap((role) => role.byRank.map((wish) => wish.rank))) },
			(_, index) => index + 1
		)
	);
	const wishAt = ({ role, rank }: { role: RoleWishes; rank: number }) =>
		role.byRank.find((wish) => wish.rank === rank);
	const firstWishRoles = $derived(
		roles.filter((role) => (wishAt({ role, rank: 1 })?.count ?? 0) > 0)
	);
</script>

<ChartDataTable>
	<table class="table table-sm">
		<thead>
			<tr>
				<th scope="col">{m.statsWishRoles()}</th>
				{#each ranks as rank (rank)}
					<th scope="col" class="text-right">{m.statsWishRank({ rank })}</th>
				{/each}
				<th scope="col" class="text-right">{m.total()}</th>
				<th scope="col" class="text-right">{m.statsWishGranted()}</th>
			</tr>
		</thead>
		<tbody>
			{#each roles as role (role.roleId)}
				<tr>
					<th scope="row" class="font-normal">{roleLabel(role)}</th>
					{#each ranks as rank (rank)}
						{@render wishCell(wishAt({ role, rank }))}
					{/each}
					<td class="text-right tabular-nums font-semibold">{role.total}</td>
					<td class="text-right tabular-nums">{role.granted}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="mt-2 text-xs text-base-content/60">
		{m.statsWishFirstWishShare({ roles: firstWishRoles.length, total: roles.length })}
	</p>
</ChartDataTable>

{#snippet wishCell(wish: RoleWishes['byRank'][number] | undefined)}
	<td class="text-right tabular-nums">
		{wish?.count ?? 0}
		{#if wish && wish.granted > 0}
			<span class="text-base-content/80 text-xs">
				({m.statsWishGrantedOfRank({ count: wish.granted })})
			</span>
		{/if}
	</td>
{/snippet}
