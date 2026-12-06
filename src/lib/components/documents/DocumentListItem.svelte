<!--
	@component
	One document of a `DocumentList`: its kind (or fixed step) as the icon before the title, the draft's state, and
	its attributes as small badges with tooltips: who signs (an icon per part), when it is asked,
	whether guardians sign, the published version, how many signed.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { isLockedStep } from '#lib/documents/steps';
	import {
		documentIconOf,
		draftStateOf,
		listFactsOf,
		type DocumentListEntry,
		type ListItemDrag
	} from './documentSettings';
	import { documentKindLabel } from './labels';

	interface Props {
		document: DocumentListEntry;
		active: boolean;
		versioned: boolean;
		onSelect: () => void;
		drag?: ListItemDrag;
	}

	let { document, active, versioned, onSelect, drag }: Props = $props();

	let button = $state<HTMLButtonElement>();

	function onkeydown(event: KeyboardEvent) {
		if (!drag || !event.altKey) return;
		const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : undefined;
		if (!by) return;
		event.preventDefault();
		drag.move(by);
		// the row moves in the DOM, which can take the focus with it
		requestAnimationFrame(() => button?.focus());
	}

	const draft = $derived(draftStateOf({ document, versioned }));
	const kindText = $derived(
		document.step ? m.documentStepBadge() : documentKindLabel[document.kind]()
	);
	const facts = $derived(listFactsOf({ document, versioned }));
</script>

<li
	class={[
		// the drop marker is a shadow: a border would change the row's height (`ROW` in DocumentList)
		drag?.dropBefore && 'shadow-[inset_0_2px_0_var(--color-primary)]',
		drag?.dropAfter && 'shadow-[inset_0_-2px_0_var(--color-primary)]'
	]}
	draggable={drag ? 'true' : undefined}
	ondragstart={drag?.start}
	ondragover={drag?.over}
	ondrop={drag?.drop}
	ondragend={drag?.end}
>
	<button
		bind:this={button}
		type="button"
		class={[
			'flex h-16 flex-col items-start justify-center gap-1 overflow-hidden px-4',
			active && 'menu-active'
		]}
		aria-current={active ? 'true' : undefined}
		aria-keyshortcuts={drag ? 'Alt+ArrowUp Alt+ArrowDown' : undefined}
		title={drag ? m.documentReorderHint() : undefined}
		onclick={onSelect}
		{onkeydown}
	>
		<span class="flex w-full items-center gap-2">
			{#if drag}
				<i
					aria-hidden="true"
					class="ph-duotone ph-dots-six-vertical -ms-2 shrink-0 cursor-grab opacity-40"
				></i>
			{:else if isLockedStep(document.step)}
				<i
					aria-hidden="true"
					title={m.documentStepLocked()}
					class="ph-duotone ph-lock-simple -ms-2 shrink-0 opacity-40"
				></i>
				<span class="sr-only">{m.documentStepLocked()}</span>
			{/if}
			<i
				aria-hidden="true"
				title={kindText}
				class={['ph-duotone shrink-0 text-lg', documentIconOf(document)]}
			></i>
			<span class="min-w-0 flex-1 truncate leading-snug font-medium" title={document.title}
				>{document.title}</span
			>
			<span class="sr-only">({kindText})</span>
			{#if document.step}
				<span class="badge badge-soft badge-secondary badge-xs shrink-0"
					>{m.documentStepBadge()}</span
				>
			{/if}
			{#if draft === 'unpublished'}
				<span class="badge badge-ghost badge-xs shrink-0">{m.documentUnpublished()}</span>
			{:else if draft === 'changed'}
				<span class="badge badge-warning badge-xs shrink-0">{m.documentDraftChanged()}</span>
			{/if}
		</span>
		{#if facts.guardians || facts.version !== undefined}
			<span
				class={['flex items-center gap-1.5 overflow-hidden', drag ? 'ps-10.5' : 'ps-6.5']}
				data-testid="document-attributes"
			>
				{#if facts.guardians}
					<span
						class="badge badge-sm badge-soft badge-secondary"
						title={m.documentNeedsGuardianSignature()}
					>
						<i aria-hidden="true" class="ph-duotone ph-hand-heart"></i>
						<span class="sr-only">{m.documentGuardiansShort()}</span>
					</span>
				{/if}
				{#if facts.version !== undefined}
					<span
						class="badge badge-sm badge-ghost"
						title={m.documentVersionNumber({ number: facts.version })}
					>
						<i aria-hidden="true" class="ph-duotone ph-git-commit"></i>
						{facts.version}
						<span class="sr-only">{m.documentVersionNumber({ number: facts.version })}</span>
					</span>
				{/if}
				{#if facts.signatures !== undefined}
					<span
						class="badge badge-sm badge-soft badge-success"
						title={m.documentSignedCount({ count: facts.signatures })}
					>
						<i aria-hidden="true" class="ph-duotone ph-signature"></i>
						{facts.signatures}
						<span class="sr-only">{m.documentSignedCount({ count: facts.signatures })}</span>
					</span>
				{/if}
			</span>
		{/if}
	</button>
</li>
