<script lang="ts">
	import FlagRevealGrid from './FlagRevealGrid.svelte';
	import { toggleButtonProps } from '#lib/helpers/toggleButtonProps';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { m } from '#lib/paraglide/messages';

	interface Piece {
		id: string;
		agendaItemId: string | null;
		agendaItemTitle: string | null;
		committeeAbbreviation: string | null;
		state: 'LOCKED' | 'UNLOCKED' | 'FOUND';
	}

	interface FlagProgress {
		id: string;
		type: 'NATION' | 'NSA';
		alpha2Code: string | null;
		alpha3Code: string | null;
		name: string;
		icon: string | null;
		totalPieces: number;
		foundPieces: number;
		pieces: Piece[];
		isComplete: boolean;
	}

	interface Props {
		flag: FlagProgress;
	}

	let { flag }: Props = $props();
	let expanded = $state(false);

	// Get translated name for nations, use original name for NSAs
	let displayName = $derived(
		flag.type === 'NATION' && flag.alpha3Code
			? getFullTranslatedCountryNameFromISO3Code(flag.alpha3Code)
			: flag.name
	);

	let progressPercent = $derived(
		flag.totalPieces > 0 ? (flag.foundPieces / flag.totalPieces) * 100 : 0
	);

	const pieceIcons: Record<Piece['state'], string> = {
		FOUND: 'ph-check text-success',
		UNLOCKED: 'ph-puzzle-piece text-primary/50',
		LOCKED: 'ph-lock text-base-content/30'
	};
</script>

{#snippet pieceList()}
	<div class="mt-3 pt-3 border-t border-base-200">
		<ul class="text-xs space-y-1">
			{#each flag.pieces as piece (piece.id)}
				<li class="flex items-center gap-2">
					<i aria-hidden="true" class="ph-duotone {pieceIcons[piece.state]}"></i>
					<span class="truncate {piece.state === 'LOCKED' ? 'opacity-50' : ''}">
						{#if piece.committeeAbbreviation}
							<span class="font-semibold">{piece.committeeAbbreviation}:</span>
						{/if}
						{piece.agendaItemTitle ?? m.paperPieceFallback()}
					</span>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

<div
	class="card bg-base-100 shadow-sm hover:shadow-md transition-all cursor-pointer"
	class:ring-2={flag.isComplete}
	class:ring-success={flag.isComplete}
	class:flag-complete-pulse={flag.isComplete}
	{...toggleButtonProps(() => (expanded = !expanded))}
>
	<div class="p-2">
		<!-- Flag name header -->
		<div class="flex items-center justify-between gap-2 mb-2">
			<span class="font-semibold text-sm truncate flex-1" title={displayName}>{displayName}</span>
			{#if flag.isComplete}
				<i aria-hidden="true" class="ph-duotone ph-trophy text-warning text-sm animate-trophy-shine"
				></i>
			{/if}
		</div>

		<!-- Flag reveal puzzle grid -->
		<FlagRevealGrid
			pieces={flag.pieces}
			type={flag.type}
			alpha2Code={flag.alpha2Code}
			icon={flag.icon}
			nsaId={flag.type === 'NSA' ? flag.id : null}
			compact={!expanded}
		/>

		<!-- Progress bar -->
		<div class="flex justify-between items-center mt-2 text-xs">
			<span class="text-base-content/60">
				{flag.foundPieces}/{flag.totalPieces}
			</span>
			<progress class="progress progress-success w-16 h-2" value={progressPercent} max="100"
			></progress>
		</div>

		<!-- Expanded piece list -->
		{#if flag.pieces.length > 0}
			<div class="collapse rounded-none {expanded ? 'collapse-open' : ''}">
				<div class="collapse-content px-0 pb-0">
					{@render pieceList()}
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	.flag-complete-pulse {
		animation: flag-complete 2s infinite;
	}

	@keyframes flag-complete {
		0%,
		100% {
			box-shadow: 0 0 0 0 rgba(var(--color-success) / 0.4);
		}
		50% {
			box-shadow: 0 0 0 8px rgba(var(--color-success) / 0);
		}
	}
</style>
