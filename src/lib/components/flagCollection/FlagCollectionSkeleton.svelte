<!-- The flag collection's shape while it loads: the stats row, the filter tabs, a grid of flags. -->
<div data-testid="flag-collection-placeholder">
	<div class="grid grid-cols-1 gap-3 lg:grid-cols-4">
		{#each Array.from({ length: 4 }, (_, i) => i) as i (i)}
			<div class="skeleton h-24 w-full"></div>
		{/each}
	</div>
	<div class="mt-4 mb-3 flex gap-2">
		{#each Array.from({ length: 4 }, (_, i) => i) as i (i)}
			<div class="skeleton h-8 w-24"></div>
		{/each}
	</div>
	<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
		{#each Array.from({ length: 12 }, (_, i) => i) as i (i)}
			<div class="card bg-base-100 p-2 flex flex-col gap-2">
				<div class="skeleton h-4 w-3/4"></div>
				<div class="skeleton aspect-[3/2] w-full"></div>
			</div>
		{/each}
	</div>
</div>
