<!--
	@component
	One document of a `DocumentList`: its title and kind, the draft's state, who signs, whether
	guardians sign, the published version and how many signed.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { draftStateOf, listFactsOf, type DocumentListEntry } from './documentSettings';
	import { documentKindLabel, participationLabel } from './labels';

	interface Props {
		document: DocumentListEntry;
		active: boolean;
		versioned: boolean;
		onSelect: () => void;
	}

	let { document, active, versioned, onSelect }: Props = $props();

	const draft = $derived(draftStateOf({ document, versioned }));
	const facts = $derived(listFactsOf({ document, versioned }));
	const audience = $derived(
		facts.audience?.map((kind) => participationLabel[kind]()).join(', ') || m.documentNoAudience()
	);
</script>

<li>
	<button
		type="button"
		class={['flex flex-col items-start gap-1 px-4 py-3', active && 'menu-active']}
		aria-current={active ? 'true' : undefined}
		onclick={onSelect}
	>
		<span class="flex w-full items-center gap-2">
			<i
				aria-hidden="true"
				class={['ph-duotone', document.kind === 'SIGNED' ? 'ph-signature' : 'ph-book-open-text']}
			></i>
			<span class="min-w-0 flex-1 font-medium break-words">{document.title}</span>
			{#if draft === 'unpublished'}
				<span class="badge badge-ghost badge-xs">{m.documentUnpublished()}</span>
			{:else if draft === 'changed'}
				<span class="badge badge-warning badge-xs">{m.documentDraftChanged()}</span>
			{/if}
		</span>
		<span class="flex flex-wrap gap-x-3 gap-y-1 text-xs opacity-70">
			<span>{documentKindLabel[document.kind]()}</span>
			{#if facts.audience}<span>{audience}</span>{/if}
			{#if document.needsGuardianSignature}
				<span class="flex items-center gap-1">
					<i aria-hidden="true" class="ph-duotone ph-users-three"></i>
					{m.documentGuardiansShort()}
				</span>
			{/if}
			{#if facts.version !== undefined}
				<span>{m.documentVersionNumber({ number: facts.version })}</span>
			{/if}
			{#if facts.signatures !== undefined}
				<span>{m.documentSignedCount({ count: facts.signatures })}</span>
			{/if}
		</span>
	</button>
</li>
