<script lang="ts">
	import { onMount, onDestroy, type Snippet } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { Editor, EditorContent } from 'svelte-tiptap';
	import BubbleMenu from './BubbleMenu.svelte';
	import { createEditor } from './createEditor';
	import { editorContentStore } from './editorStore';
	import { paperStatsStore, type PaperStats } from './paperStatsStore';
	import { m } from '#lib/paraglide/messages';
	import type { EditorOptions, Editor as CoreEditor } from '@tiptap/core';
	import type { EditorState } from '@tiptap/pm/state';
	import { getSafeTipTapContent } from './contentValidation';

	interface Props {
		settings: Partial<EditorOptions>;
		editable?: boolean;
		fixedMenu?: Snippet<[Editor]>;
		bubbleMenu?: Snippet<[Editor]>;
		baseContent?: EditorOptions['content'];
		additionalClasses?: string;
		onQuoteSelection?: (text: string) => void;
		showStats?: boolean;
	}

	let {
		settings,
		editable = true,
		fixedMenu,
		bubbleMenu,
		baseContent,
		additionalClasses = 'prose prose-sm',
		onQuoteSelection,
		showStats = false
	}: Props = $props();

	// Local stats state for display
	let stats = $state<PaperStats>({
		words: 0,
		characters: 0,
		paragraphs: 0,
		readingTimeMinutes: 0
	});

	const calculateStats = (editor: CoreEditor) => {
		const words = editor.storage.characterCount?.words() ?? 0;
		const characters = editor.storage.characterCount?.characters() ?? 0;

		// Count paragraph nodes
		let paragraphs = 0;
		editor.state.doc.descendants((node) => {
			if (node.type.name === 'paragraph' && node.textContent.trim().length > 0) {
				paragraphs++;
			}
		});

		// Calculate reading time (~200 words per minute)
		const readingTimeMinutes = Math.max(1, Math.ceil(words / 200));

		const newStats = { words, characters, paragraphs, readingTimeMinutes };
		stats = newStats;
		paperStatsStore.set(newStats);
	};

	const handleQuoteClick = () => {
		if ($editor && onQuoteSelection) {
			const { from, to } = $editor.state.selection;
			const selectedText = $editor.state.doc.textBetween(from, to, ' ');
			if (selectedText.trim()) {
				onQuoteSelection(selectedText.trim());
			}
		}
	};

	// Custom shouldShow for quote bubble menu - works even in read-only mode
	const shouldShowQuoteBubble = ({ state }: { state: EditorState }) => {
		const { from, to } = state.selection;
		// Show only when there's actual text selected (not just cursor)
		return from !== to;
	};

	let editor = $state<Readable<Editor> | null>(null);
	let isDestroyed = $state(false);

	/** The store holds whatever a page seeded it with; only a string or a TipTap document is content. */
	const storedContent = (value: unknown) =>
		typeof value === 'string' ? value : getSafeTipTapContent(value);

	onMount(() => {
		editor = createEditor({
			...settings,
			content: storedContent($editorContentStore) ?? baseContent ?? undefined,
			editorProps: {
				attributes: {
					class: `${additionalClasses} focus:outline-none p-3 ${editable ? 'min-h-48' : ''}`
				}
			},
			onUpdate: ({ editor: e }) => {
				if (isDestroyed) return;
				$editorContentStore = e.getJSON();
				if (showStats) {
					calculateStats(e);
				}
			},
			onCreate: ({ editor: e }) => {
				// Calculate initial stats on editor creation (for both edit and view mode)
				if (showStats) {
					calculateStats(e);
				}
			},
			editable
		});
	});

	onDestroy(() => {
		isDestroyed = true;
		if (editor) {
			const e = $editor;
			if (e && !e.isDestroyed) {
				e.destroy();
			}
		}
	});
</script>

<div class="flex w-full flex-col gap-2">
	{#if editor && $editor}
		{#if editable}
			{@render fixedMenu?.($editor)}
		{/if}

		<div
			class={[
				'rounded-field bg-base-100 border',
				editable
					? 'border-base-content/30 cursor-text focus-within:border-primary focus-within:ring-primary/40 focus-within:ring-2'
					: 'border-base-300'
			]}
		>
			<EditorContent editor={$editor} />
		</div>

		{#if editable}
			<BubbleMenu editor={$editor} pluginKey="formatBubbleMenu">
				{@render bubbleMenu?.($editor)}
			</BubbleMenu>
		{/if}

		{#if !editable && onQuoteSelection}
			<BubbleMenu editor={$editor} pluginKey="quoteBubbleMenu" shouldShow={shouldShowQuoteBubble}>
				<button
					class="btn btn-sm btn-primary shadow-lg"
					onclick={handleQuoteClick}
					title={m.quoteInReview()}
				>
					<i aria-hidden="true" class="ph-duotone ph-quotes"></i>
					{m.quote()}
				</button>
			</BubbleMenu>
		{/if}
	{:else}
		<div class="flex justify-center items-center h-32">
			<span class="loading loading-spinner loading-md"></span>
		</div>
	{/if}

	{#if showStats}
		<div class="px-1 text-xs text-base-content/60 flex flex-wrap gap-x-4 gap-y-1">
			<span>
				<i aria-hidden="true" class="ph-duotone ph-text-aa"></i>
				{m.paperStatsWords({ count: stats.words })}
			</span>
			<span>
				<i aria-hidden="true" class="ph-duotone ph-text-columns"></i>
				{m.paperStatsCharacters({ count: stats.characters })}
			</span>
			<span>
				<i aria-hidden="true" class="ph-duotone ph-paragraph"></i>
				{m.paperStatsParagraphs({ count: stats.paragraphs })}
			</span>
			<span>
				<i aria-hidden="true" class="ph-duotone ph-clock"></i>
				{m.paperStatsReadingTime({ count: stats.readingTimeMinutes })}
			</span>
		</div>
	{/if}
</div>
