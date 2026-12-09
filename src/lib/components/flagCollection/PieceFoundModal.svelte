<script lang="ts">
	import Modal from '#lib/components/Modal.svelte';
	import Flag from '#lib/components/Flag.svelte';
	import CompletionCelebration from './CompletionCelebration.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';

	interface Props {
		open: boolean;
		flagName: string;
		flagAlpha2Code?: string | null;
		flagAlpha3Code?: string | null;
		flagType: 'NATION' | 'NSA';
		icon?: string | null;
		pieceName: string;
		isComplete: boolean;
		foundCount: number;
		totalCount: number;
		onclose: () => void;
		onViewCollection?: () => void;
		/** Given when another paper waits: its button leads the way on, the others only close. */
		onNext?: () => void;
		/** Nothing of the agenda item waits any more: says so instead of the way on. */
		allPapersReviewed?: boolean;
	}

	let {
		open = $bindable(),
		flagName,
		flagAlpha2Code,
		flagAlpha3Code,
		flagType,
		icon,
		pieceName,
		isComplete,
		foundCount,
		totalCount,
		onclose,
		onViewCollection,
		onNext,
		allPapersReviewed = false
	}: Props = $props();

	// Get the translated country name for nations, fallback to flagName for NSAs
	let displayName = $derived(
		flagType === 'NATION' && flagAlpha3Code
			? getFullTranslatedCountryNameFromISO3Code(flagAlpha3Code)
			: flagName
	);

	const handleViewCollection = () => {
		open = false;
		onViewCollection?.();
	};

	const handleNext = () => {
		open = false;
		onNext?.();
	};
</script>

<Modal bind:open {onclose} title={m.pieceFound()}>
	<div class="flex flex-col items-center gap-4 p-4 relative">
		{#if isComplete}
			<CompletionCelebration />
		{/if}

		<div class="animate-bounce">
			{#if isComplete}
				<i aria-hidden="true" class="ph-duotone ph-trophy text-6xl text-warning"></i>
			{:else}
				<i aria-hidden="true" class="ph-duotone ph-puzzle-piece text-6xl text-primary"></i>
			{/if}
		</div>

		<div class="text-center">
			{#if isComplete}
				<h3 class="text-xl font-bold text-success">{m.flagComplete()}</h3>
				<p class="text-base-content/70 mt-2">{m.allPiecesCollected()}</p>
			{:else}
				<h3 class="text-xl font-bold">{m.newPieceUnlocked()}</h3>
				<p class="text-base-content/70 mt-2">{pieceName}</p>
			{/if}
		</div>

		<div class="flex items-center gap-3 bg-base-200 p-4 rounded-box">
			{#if flagType === 'NATION' && flagAlpha2Code}
				<Flag size="sm" alpha2Code={flagAlpha2Code} />
			{:else}
				<Flag size="sm" nsa={true} {icon} />
			{/if}
			<div>
				<div class="font-semibold">{displayName}</div>
				<div class="text-sm text-base-content/60">
					{foundCount}/{totalCount}
					{m.piecesCollected()}
				</div>
				<progress
					class="progress progress-success w-32 h-2 mt-1"
					value={foundCount}
					max={totalCount}
				></progress>
			</div>
		</div>

		{#if isComplete}
			<div class="alert alert-success">
				<i aria-hidden="true" class="ph-duotone ph-confetti"></i>
				<span>{m.congratulationsFlagComplete()}</span>
			</div>
		{/if}

		{#if allPapersReviewed && !onNext}
			<p class="font-semibold text-success text-center" data-testid="piece-found-all-reviewed">
				{m.allPapersReviewed()}
			</p>
		{/if}
	</div>

	{#snippet action()}
		<div class="flex gap-2">
			{#if onViewCollection}
				<button class="btn btn-ghost" onclick={handleViewCollection}>
					<i aria-hidden="true" class="ph-duotone ph-puzzle-piece"></i>
					{m.viewCollection()}
				</button>
			{/if}
			{#if onNext}
				<button class="btn btn-ghost" onclick={() => (open = false)}>{m.close()}</button>
				<!-- svelte-ignore a11y_autofocus -->
				<button
					class="btn btn-primary"
					autofocus
					onclick={handleNext}
					data-testid="piece-found-next-paper"
				>
					<i aria-hidden="true" class="ph-duotone ph-caret-double-right"></i>
					{m.goToNextPaper()}
				</button>
			{:else}
				<button class="btn btn-primary" onclick={() => (open = false)}>
					{#if isComplete}
						<i aria-hidden="true" class="ph-duotone ph-confetti"></i>
						{m.celebrate()}
					{:else}
						<i aria-hidden="true" class="ph-duotone ph-arrow-right"></i>
						{m.continueReviewing()}
					{/if}
				</button>
			{/if}
		</div>
	{/snippet}
</Modal>
