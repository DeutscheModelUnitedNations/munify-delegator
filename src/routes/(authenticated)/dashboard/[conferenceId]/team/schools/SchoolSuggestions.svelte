<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { toast } from 'svelte-sonner';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import Kbd from '#lib/components/Kbd.svelte';
	import hotkeys from 'hotkeys-js';
	import { onDestroy, onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { mergeSchools } from './mergeSchools';

	/** Groups of very similar school names to merge with one click, one group at a time. */
	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const rows = $derived(
		await client.subscribe.schoolSuggestions({
			__args: { where: { conferenceId: { eq: conferenceId }, dismissed: { eq: false } } },
			id: true,
			similarity: true,
			variants: {
				__args: { limit: LIST_LIMITS.details },
				sumParticipants: true,
				school: { id: true, name: true }
			}
		})
	);

	// One plain copy per result (see `liveSnapshot`): reading rows and variants one by one would
	// subscribe once per read.
	const suggestions = $derived(
		rows
			.slice()
			.map((row) => ({
				id: row.id,
				similarity: row.similarity,
				variants: row.variants
					.slice()
					.map((variant) => ({
						id: variant.school.id,
						name: variant.school.name,
						sumParticipants: variant.sumParticipants
					}))
					.sort((a, b) => b.sumParticipants - a.sumParticipants || a.name.localeCompare(b.name))
			}))
			.sort((a, b) => b.similarity - a.similarity || b.variants.length - a.variants.length)
	);

	async function analyze() {
		await client.mutate.analyzeSchoolSuggestions({ __args: { conferenceId } });
	}

	// The tables hold what the last analysis found, so look again when the page opens.
	$effect(() => {
		if (conferenceId) void analyze();
	});

	let chosen = $state<Record<string, string>>({});
	/** Names typed for a suggestion, by suggestion and target, so picking another target starts over */
	let typed = $state<Record<string, string>>({});
	let index = $state(0);
	let merging = $state(false);

	function dismiss(id: string) {
		const promise = Promise.resolve(client.mutate.dismissSchoolSuggestion({ __args: { id } }));
		toast.promise(promise, genericPromiseToastMessages);
	}

	/**
	 * Schools merged away on this page. Their suggestions are hidden at once, before the live
	 * update and the next analysis catch up, and a group needs two schools to suggest anything.
	 */
	const mergedAway = new SvelteSet<string>();
	const open = $derived(
		suggestions.filter(
			(suggestion) =>
				suggestion.variants.length > 1 &&
				!suggestion.variants.some((variant) => mergedAway.has(variant.id))
		)
	);
	const position = $derived(Math.min(index, Math.max(open.length - 1, 0)));
	const current = $derived(open[position]);
	const key = $derived(current?.id ?? '');
	const picked = $derived(current?.variants.map(({ id, name }) => ({ id, name })) ?? []);
	/** The school the others go into, by id; the most named one unless another was picked. */
	const target = $derived(chosen[key] ?? current?.variants[0].id ?? '');
	const targetName = $derived(picked.find((school) => school.id === target)?.name ?? '');
	const nameKey = $derived(`${key}:${target}`);
	const name = $derived(typed[nameKey] ?? targetName);

	function cycle(step: number) {
		if (open.length < 2) return;
		index = (position + step + open.length) % open.length;
	}

	async function merge() {
		if (!current || merging || !name.trim()) return;
		const sources = picked.map((school) => school.id).filter((id) => id !== target);
		merging = true;
		const merged = await mergeSchools({ targetId: target, sourceIds: sources, name: name.trim() });
		merging = false;
		if (!merged) return;
		sources.forEach((id) => mergedAway.add(id));
		// The target's counts changed, and it may now group differently
		await analyze();
	}

	onMount(() => {
		hotkeys('left', () => cycle(-1));
		hotkeys('right', () => cycle(1));
		hotkeys('alt+enter', (event) => {
			event.preventDefault();
			void merge();
		});
	});

	onDestroy(() => {
		hotkeys.unbind('left');
		hotkeys.unbind('right');
		hotkeys.unbind('alt+enter');
	});
</script>

{#if current}
	<div
		class="bg-base-200 border-base-300 rounded-box mb-6 border"
		data-tour="team.schools.suggestions"
	>
		<div class="border-base-300 flex flex-wrap items-center gap-2 border-b px-4 py-2">
			<div class="min-w-0 flex-1 max-sm:basis-full">
				<span class="font-bold">{m.schoolSuggestionsTitle()}</span>
				<span class="text-sm opacity-60">{m.schoolSuggestionsDescription()}</span>
			</div>
			<button
				type="button"
				class="btn btn-ghost btn-sm btn-circle max-sm:ml-auto"
				aria-label={m.schoolSuggestionsPrevious()}
				disabled={open.length < 2}
				onclick={() => cycle(-1)}
			>
				<i aria-hidden="true" class="ph-duotone ph-caret-left"></i>
			</button>
			<span class="min-w-12 text-center text-sm tabular-nums">{position + 1} / {open.length}</span>
			<button
				type="button"
				class="btn btn-ghost btn-sm btn-circle"
				aria-label={m.schoolSuggestionsNext()}
				disabled={open.length < 2}
				onclick={() => cycle(1)}
			>
				<i aria-hidden="true" class="ph-duotone ph-caret-right"></i>
			</button>
		</div>

		<div class="flex flex-col gap-1 px-4 py-3">
			{#each current.variants as variant (variant.id)}
				<label
					class="hover:bg-base-300 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5"
				>
					<input
						type="radio"
						class="radio radio-primary radio-sm"
						name="suggestionTarget"
						checked={variant.id === target}
						onchange={() => (chosen[key] = variant.id)}
					/>
					<span class="min-w-0 flex-1 break-words">{variant.name}</span>
					<span class="text-sm whitespace-nowrap opacity-60">
						{m.schoolSuggestionsParticipants({ count: variant.sumParticipants })}
					</span>
				</label>
			{/each}
		</div>

		<div class="px-4 pb-3">
			<input
				type="text"
				class="input input-sm w-full"
				bind:value={() => name, (value) => (typed[nameKey] = value)}
				aria-label={m.schoolMergeNewName()}
				placeholder={m.schoolMergeNewNamePlaceholder()}
			/>
		</div>

		<div class="border-base-300 flex flex-wrap justify-end gap-2 border-t px-4 py-2">
			<button type="button" class="btn btn-ghost btn-sm" onclick={() => dismiss(key)}>
				<i aria-hidden="true" class="ph-duotone ph-eye-slash"></i>
				{m.schoolSuggestionsDismiss()}
			</button>
			<button
				type="button"
				class="btn btn-primary btn-sm"
				disabled={merging || !name.trim()}
				onclick={() => void merge()}
			>
				{#if merging}
					<span class="loading loading-spinner loading-xs"></span>
				{:else}
					<i aria-hidden="true" class="ph-duotone ph-git-merge"></i>
				{/if}
				{m.schoolSuggestionsMerge({ name: name.trim() })}
				<Kbd hotkey="alt+enter" size="xs" />
			</button>
		</div>
	</div>
{/if}
