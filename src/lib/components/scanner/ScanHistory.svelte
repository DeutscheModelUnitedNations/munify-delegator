<script lang="ts" module>
	export interface ScanHistoryEntry {
		id: string;
		name: string;
	}
</script>

<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	interface Props {
		entries: ScanHistoryEntry[];
		/** The entry currently shown, highlighted */
		activeId: string | null;
		onSelect: (id: string) => void;
		/** A row of small chips (by name only), for a phone, instead of a list with the ids */
		chips?: boolean;
	}

	let { entries, activeId, onSelect, chips = false }: Props = $props();
</script>

{#if entries.length > 0 && chips}
	<ul class="flex min-w-0 gap-2 overflow-x-auto pb-1" aria-label={m.history()}>
		{#each entries as entry (entry.id)}
			<li class="shrink-0">
				<button
					type="button"
					class="btn btn-sm max-w-48 rounded-full {entry.id === activeId ? 'btn-primary' : ''}"
					aria-pressed={entry.id === activeId}
					onclick={() => onSelect(entry.id)}
				>
					<i aria-hidden="true" class="ph-duotone ph-clock-counter-clockwise"></i>
					<span class="truncate">{entry.name}</span>
				</button>
			</li>
		{/each}
	</ul>
{:else if entries.length > 0}
	<section class="flex flex-col gap-1" aria-label={m.history()}>
		<h3 class="px-1 text-sm font-semibold text-base-content/60">{m.history()}</h3>
		<ul class="menu w-full rounded-box border border-base-300 bg-base-100 p-1">
			{#each entries as entry (entry.id)}
				<li>
					<button
						type="button"
						class="flex min-w-0 items-center gap-3 {entry.id === activeId ? 'bg-primary/20' : ''}"
						onclick={() => onSelect(entry.id)}
					>
						<i aria-hidden="true" class="ph-duotone ph-clock-counter-clockwise text-base-content/50"
						></i>
						<span class="min-w-0 truncate font-medium">{entry.name}</span>
						<span
							class="ml-auto min-w-0 shrink-[2] truncate font-mono text-xs text-base-content/50"
						>
							{entry.id}
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</section>
{/if}
