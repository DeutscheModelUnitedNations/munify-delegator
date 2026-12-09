<!--
	@component
	A list of documents or templates to pick from: title, kind, audience, guardian flag, and for
	conference documents the published version and how many signed. With `onReorder` the
	documents are ordered by dragging, or with Alt+↑/↓ on the focused one. `collapsed` (in a
	`HoverRail`) shows a narrow column instead: per document its kind, a dot for an unpublished
	draft and the title's initials, the title on hover.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { movedBefore, movedBy } from '#lib/documents/order';
	import { isLockedStep } from '#lib/documents/steps';
	import type { DocumentListEntry } from './documentSettings';
	import DocumentListItem from './DocumentListItem.svelte';
	import { documentIconOf, draftStateOf, initialsOf } from './documentSettings';

	interface Props {
		documents: readonly DocumentListEntry[];
		selectedId: string | undefined;
		onSelect: (id: string) => void;
		onAdd?: () => void;
		/** Saves a new order (ids, top first); without it the list cannot be reordered. */
		onReorder?: (ids: string[]) => Promise<unknown>;
		/** Templates have no versions. */
		versioned?: boolean;
		/** Narrow: the column of icons and initials shows instead of the list. */
		collapsed?: boolean;
	}

	let {
		documents,
		selectedId,
		onSelect,
		onAdd,
		onReorder,
		versioned = true,
		collapsed = false
	}: Props = $props();

	/** The order just saved, shown until the list arrives in it (or the save fails). */
	let pending = $state<string[] | null>(null);
	const ids = $derived(documents.map((document) => document.id));
	const shown = $derived.by(() => {
		if (!pending) return documents;
		const at = new Map(pending.map((id, index) => [id, index]));
		return documents.toSorted((a, b) => (at.get(a.id) ?? Infinity) - (at.get(b.id) ?? Infinity));
	});
	$effect(() => {
		if (pending && pending.join() === ids.join()) pending = null;
	});

	function reorder(next: string[]) {
		if (!onReorder || next.join() === shown.map((document) => document.id).join()) return;
		pending = next;
		onReorder(next).catch(() => (pending = null));
	}

	/** Where the entries that may move begin and end: the steps locked at start and end stay. */
	const free = $derived.by(() => {
		const first = shown.findIndex((document) => !isLockedStep(document.step));
		if (first === -1) return { from: shown.length, to: shown.length };
		const last = shown.findLastIndex((document) => !isLockedStep(document.step));
		return { from: first, to: last + 1 };
	});

	/** The dragged document, and where it would land: before `beforeId`, or last without one. */
	let held = $state<string | null>(null);
	let target = $state<{ beforeId: string | undefined } | null>(null);

	function over({ event, index }: { event: DragEvent; index: number }) {
		if (!held) return;
		event.preventDefault();
		if (!(event.currentTarget instanceof HTMLElement)) return;
		const box = event.currentTarget.getBoundingClientRect();
		const lowerHalf = event.clientY > box.top + box.height / 2;
		// nothing goes above the steps locked at the start or below those at the end
		const at = Math.min(Math.max(lowerHalf ? index + 1 : index, free.from), free.to);
		target = { beforeId: shown[at]?.id };
	}

	function drop(event: DragEvent) {
		if (!held || !target) return;
		event.preventDefault();
		reorder(
			movedBefore({
				ids: shown.map((document) => document.id),
				id: held,
				beforeId: target.beforeId
			})
		);
		held = null;
		target = null;
	}

	/** Alt+↑/↓ moves the focused document; focus follows it to its new place. */
	function move({ id, by }: { id: string; by: -1 | 1 }) {
		const from = shown.findIndex((document) => document.id === id);
		if (from + by < free.from || from + by >= free.to) return;
		reorder(movedBy({ ids: shown.map((document) => document.id), id, by }));
	}
</script>

<nav aria-labelledby="document-list-heading" class="relative">
	<!-- narrow: icon, draft dot and initials per document; for the pointer only, the keyboard
	     reaches the full list below, which opens the rail -->
	<div
		aria-hidden="true"
		class={[
			'flex w-14 flex-col items-center transition-opacity duration-200',
			collapsed ? 'opacity-100' : 'pointer-events-none absolute inset-x-0 top-0 opacity-0'
		]}
	>
		<span
			class="border-base-300 bg-base-200 text-base-content/70 flex h-10 w-full items-center justify-center gap-1 border-b text-xs"
		>
			<i aria-hidden="true" class="ph-duotone ph-files text-lg"></i>
			{documents.length}
		</span>
		{#each shown as document (document.id)}
			{@const draft = draftStateOf({ document, versioned })}
			<button
				type="button"
				tabindex="-1"
				title={document.title}
				class={[
					// as high as a row of the open list (h-16, one divider), so both line up
					'border-base-300 flex h-16 w-full flex-col items-center justify-center gap-0.5 border-b last:border-b-0',
					document.id === selectedId ? 'bg-base-content/10' : 'hover:bg-base-200'
				]}
				onclick={() => onSelect(document.id)}
			>
				<span class="relative">
					<i aria-hidden="true" class={['ph-duotone text-xl', documentIconOf(document)]}></i>
					{#if draft}
						<span
							class={[
								'ring-base-100 absolute -end-1 -top-0.5 size-2 rounded-full ring-2',
								draft === 'changed' ? 'bg-warning' : 'bg-base-content/40'
							]}
						></span>
					{/if}
				</span>
				<span class="text-[0.65rem] leading-none font-semibold tracking-wide opacity-80">
					{initialsOf(document.title)}
				</span>
			</button>
		{/each}
		{#if onAdd}
			<div class="border-base-300 w-full border-t p-2">
				<button
					type="button"
					tabindex="-1"
					title={m.documentAdd()}
					class="border-base-300 rounded-field text-base-content/60 hover:border-primary hover:text-primary flex h-10 w-full items-center justify-center border-2 border-dashed transition-colors"
					onclick={onAdd}
				>
					<i aria-hidden="true" class="ph-duotone ph-plus"></i>
				</button>
			</div>
		{/if}
	</div>

	<div
		class={[
			'w-full min-w-sm transition-opacity duration-200',
			collapsed ? 'pointer-events-none absolute inset-x-0 top-0 opacity-0' : 'opacity-100'
		]}
	>
		<div
			class="border-base-300 bg-base-200 flex h-10 items-center justify-between gap-2 border-b ps-4 pe-1"
		>
			<h2
				id="document-list-heading"
				class="text-base-content/70 text-xs font-semibold tracking-wide uppercase"
			>
				{m.documentsTitle()}
				<span class="ms-1 font-normal">{documents.length}</span>
			</h2>
		</div>

		{#if documents.length === 0}
			<p class="p-4 text-sm opacity-70">{m.documentsEmpty()}</p>
		{:else}
			<ul
				class="menu divide-base-300 w-full divide-y p-0 [&_li>*]:rounded-none"
				data-tour="team.documents.list"
			>
				{#each shown as document, index (document.id)}
					<DocumentListItem
						{document}
						active={document.id === selectedId}
						{versioned}
						onSelect={() => onSelect(document.id)}
						drag={onReorder && !isLockedStep(document.step)
							? {
									dropBefore: target?.beforeId === document.id,
									dropAfter: target !== null && !target.beforeId && index === shown.length - 1,
									start: (event) => {
										held = document.id;
										// Firefox starts no drag without data
										event.dataTransfer?.setData('text/plain', document.id);
										if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
									},
									over: (event) => over({ event, index }),
									drop,
									end: () => {
										held = null;
										target = null;
									},
									move: (by) => move({ id: document.id, by })
								}
							: undefined}
					/>
				{/each}
			</ul>
		{/if}
		{#if onAdd}
			<div class="border-base-300 border-t p-2">
				<button
					type="button"
					class="border-base-300 rounded-field text-base-content/60 hover:border-primary hover:text-primary hover:bg-primary/5 flex h-10 w-full items-center justify-center gap-2 border-2 border-dashed px-3 text-sm font-medium transition-colors"
					data-testid="document-add-entry"
					data-tour="team.documents.add"
					onclick={onAdd}
				>
					<i aria-hidden="true" class="ph-duotone ph-plus"></i>
					{m.documentAdd()}
				</button>
			</div>
		{/if}
	</div>
</nav>
