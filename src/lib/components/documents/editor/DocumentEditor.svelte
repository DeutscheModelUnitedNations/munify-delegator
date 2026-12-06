<!--
	@component
	The editor of a document's text (`docs/plans/digital-documents.md`, "Team side"): TipTap with
	fields, info blocks, placeholders and links to reference documents (listed beside the text, a
	click inserts one at the cursor, a drag where it is dropped). Fields show as chips, on a line of
	their own or inside a sentence; the panel beside the text edits the selected one, or the
	condition of the info block the cursor is in. The toolbar spans the width (or sits in the caller's bar, `onToolbar`); below it the text on the left, the panel, fields, placeholders
	and references in a column on the right. The preview takes the whole width. Used for conference
	documents and the global templates alike.
-->
<script lang="ts">
	import { onDestroy, onMount, untrack, type Snippet } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { EditorContent, type Editor } from 'svelte-tiptap';
	import { NodeSelection, Selection, type EditorState } from '@tiptap/pm/state';
	import { createEditor } from '#lib/components/paper/editor/createEditor';
	import MenuButton from '#lib/components/paper/editor/menu/Button.svelte';
	import MenuDivider from '#lib/components/paper/editor/menu/Divider.svelte';
	import MarkButtons from '#lib/components/paper/editor/menu/MarkButtons.svelte';
	import BlockButtons from '#lib/components/paper/editor/menu/BlockButtons.svelte';
	import HistoryButtons from '#lib/components/paper/editor/menu/HistoryButtons.svelte';
	import { createEditorTools } from '#lib/components/paper/editor/menu/editorTools';
	import { m } from '#lib/paraglide/messages';
	import {
		canBeInline,
		fieldsBeforeSelection,
		fromEditorJson,
		newField,
		newInfo,
		withoutNulls
	} from '#lib/documents/editing';
	import {
		DOCUMENT_PLACEHOLDERS,
		FIELD_TYPES,
		fieldAttrsSchema,
		infoAttrsSchema,
		isFieldNode,
		type DocumentContent,
		type DocumentField,
		type DocumentInfo,
		type DocumentKind
	} from '#lib/documents/schema';
	import { documentExtensions, FIELD_TYPE_ICONS } from './documentExtensions';
	import FieldPanel from './FieldPanel.svelte';
	import InfoPanel from './InfoPanel.svelte';
	import InsertList from './InsertList.svelte';
	import { removeInfo, setFieldAttrs, setFieldInline, setInfoAttrs } from './fieldCommands';
	import { INSERT_DRAG_TYPE, insertDragOf, type InsertDrag } from './insertDrag';
	import type { EditorView } from '@tiptap/pm/view';
	import type { JSONContent } from '@tiptap/core';
	import { placeholderMeaning } from '../labels';
	import { fieldTypeLabel } from '../labels';
	import './documentEditor.css';

	interface Props {
		content: DocumentContent;
		kind: DocumentKind;
		/** The reference documents its text may link. */
		referenceDocuments: readonly { id: string; title: string }[];
		onChange: (content: DocumentContent) => void;
		/** Shows `preview` in place of the text (the editor stays, hidden), without the editing tools. */
		previewing?: boolean;
		preview?: Snippet;
		/** Takes the text tools, to show them in the caller's bar; shown above the text without it. */
		onToolbar?: (toolbar: Snippet) => void;
	}

	let {
		content,
		kind,
		referenceDocuments,
		onChange,
		previewing = false,
		preview,
		onToolbar
	}: Props = $props();
	// the caller places the tools once; they follow the editor's state from there
	untrack(() => onToolbar?.(tools_));

	let editor = $state<Readable<Editor>>();
	/** The editor's content as last reported, for the panel's "fields before". */
	let current = $state<DocumentContent>();

	onMount(() => {
		current = content;
		editor = createEditor({
			extensions: documentExtensions({
				placeholder: m.documentEditorPlaceholder(),
				requiredLabel: m.documentFieldRequired(),
				conditionalLabel: m.documentConditional(),
				guardianLabel: m.documentGuardianConsentBadge(),
				removeLabel: m.documentFieldRemove(),
				requiredLockedLabel: m.documentFieldRequiredLocked(),
				infoTitle: m.documentInfoTitle()
			}),
			content,
			editorProps: {
				handleDrop: (view, event) => handleDrop(view, event),
				attributes: {
					class: 'prose max-w-none focus:outline-none p-4 min-h-96',
					'aria-label': m.documentEditorLabel()
				}
			},
			onUpdate: ({ editor: changed }) => {
				const next = fromEditorJson({ type: 'doc', content: changed.getJSON().content });
				current = next;
				onChange(next);
			}
		});
	});

	onDestroy(() => {
		$editor?.destroy();
	});

	const tools = createEditorTools(() => $editor);
	const { run, isActive } = tools;

	/** The field node selected, with its position and whether it sits inside a sentence. */
	const selectedField = $derived.by(() => {
		const selection = $editor?.state.selection;
		if (!(selection instanceof NodeSelection) || !isFieldNode(selection.node.type.name))
			return undefined;
		const parsed = fieldAttrsSchema.safeParse(withoutNulls(selection.node.attrs));
		return parsed.success
			? { pos: selection.from, field: parsed.data, inline: selection.node.isInline }
			: undefined;
	});

	/** The innermost info block the cursor is in, with its position. */
	function infoAt(state: EditorState): { pos: number; info: DocumentInfo } | undefined {
		const from = state.selection.$from;
		for (let depth = from.depth; depth > 0; depth--) {
			const node = from.node(depth);
			if (node.type.name !== 'documentInfo') continue;
			const parsed = infoAttrsSchema.safeParse(withoutNulls(node.attrs));
			return parsed.success ? { pos: from.before(depth), info: parsed.data } : undefined;
		}
		return undefined;
	}
	const selectedInfo = $derived($editor && !selectedField ? infoAt($editor.state) : undefined);

	/**
	 * Leaves a selected field: the cursor goes to the nearest text after it (or before it), so the
	 * column beside the text shows the lists to insert from again.
	 */
	function deselect() {
		const active = $editor;
		const selection = active?.state.selection;
		if (!active || !(selection instanceof NodeSelection)) return;
		active
			.chain()
			.command(({ tr }) => {
				const at = tr.doc.resolve(selection.to);
				const near = Selection.findFrom(at, 1, true) ?? Selection.findFrom(at, -1, true);
				if (!near) return false;
				tr.setSelection(near);
				return true;
			})
			.run();
	}

	/** Toolbar and text with the column beside it: a press anywhere else leaves a selected field. */
	let toolbar = $state<HTMLElement>();
	let area = $state<HTMLElement>();

	function pressedElsewhere(event: PointerEvent) {
		if (!selectedField || !(event.target instanceof Node)) return;
		if (toolbar?.contains(event.target) || area?.contains(event.target)) return;
		// a dialog opened from the panel is part of it
		if (event.target instanceof Element && event.target.closest('dialog, [role="dialog"]')) return;
		deselect();
	}

	/** Escape in the text or the panel leaves a selected field. */
	function escape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !selectedField || !(event.target instanceof Node)) return;
		if (area?.contains(event.target)) deselect();
	}

	const panelFieldsBefore = $derived(
		fieldsBeforeSelection({
			content: current,
			id: selectedField?.field.fieldId ?? selectedInfo?.info.infoId
		})
	);

	function updateField({ pos, field }: { pos: number; field: DocumentField }) {
		if ($editor) setFieldAttrs({ editor: $editor, pos, field });
	}

	/**
	 * The node something from the lists beside the text becomes; `inSentence` when it goes into a
	 * paragraph with text, where a field that can sits inside the sentence.
	 */
	function nodeOf({
		insert,
		inSentence
	}: {
		insert: InsertDrag;
		inSentence: boolean;
	}): JSONContent {
		switch (insert.kind) {
			case 'field': {
				const field = newField({
					fieldType: insert.key,
					label: m.documentFieldNew(),
					optionLabel: m.documentFieldOptionNew({ number: 1 })
				});
				const inline = inSentence && canBeInline(field);
				return { type: inline ? 'documentInlineField' : 'documentField', attrs: field };
			}
			case 'info':
				return {
					type: 'documentInfo',
					attrs: newInfo(),
					content: [{ type: 'paragraph', content: [{ type: 'text', text: m.documentInfoNew() }] }]
				};
			case 'placeholder':
				return { type: 'placeholder', attrs: { name: insert.key } };
			case 'link': {
				const label = referenceDocuments.find((reference) => reference.id === insert.key)?.title;
				return { type: 'documentLink', attrs: { documentId: insert.key, label } };
			}
		}
	}

	/** Whether a position is in a paragraph that already has text. */
	const inSentenceAt = (state: EditorState, pos: number) => {
		const parent = state.doc.resolve(pos).parent;
		return parent.isTextblock && parent.content.size > 0;
	};

	/**
	 * Inserts at the cursor (a click in the lists beside the text); an info block wraps the
	 * paragraphs of a selected stretch of text.
	 */
	function insert(what: InsertDrag) {
		const state = $editor?.state;
		if (!state) return;
		const { selection } = state;
		if (what.kind === 'info' && !selection.empty && !(selection instanceof NodeSelection)) {
			run((chain) => chain.wrapIn('documentInfo', newInfo()));
			return;
		}
		const inSentence = selection.empty && inSentenceAt(state, selection.from);
		run((chain) => chain.insertContent(nodeOf({ insert: what, inSentence })));
	}

	/** Takes a drop from the lists beside the text where the drop cursor shows it. */
	function handleDrop(view: EditorView, event: DragEvent) {
		const dropped = insertDragOf(event.dataTransfer?.getData(INSERT_DRAG_TYPE));
		if (!dropped) return false;
		const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
		if (!at) return false;
		event.preventDefault();
		const inSentence = inSentenceAt(view.state, at.pos);
		run((chain) => chain.insertContentAt(at.pos, nodeOf({ insert: dropped, inSentence })));
		return true;
	}

	const setLink = () =>
		tools.setLink({ title: m.guideEditorLink(), text: m.documentEditorLinkPrompt() });
</script>

{#snippet tools_()}
	{#if $editor && !previewing}
		<ul
			bind:this={toolbar}
			class="menu menu-horizontal w-full flex-wrap gap-1 p-0"
			aria-label={m.documentEditorToolbar()}
			data-tour="team.documents.toolbar"
		>
			<MarkButtons {tools} />
			<MenuDivider />
			<BlockButtons {tools} />
			<MenuButton
				label={m.guideEditorLink()}
				icon="link"
				active={isActive('link')}
				onClick={setLink}
			/>
			<MenuDivider />
			<HistoryButtons {tools} />
		</ul>
	{/if}
{/snippet}

{#if !onToolbar && $editor && !previewing}
	<div class="bg-base-100 border-base-300 rounded-box sticky top-16 z-10 border p-1 shadow-sm">
		{@render tools_()}
	</div>
{/if}

<svelte:document onpointerdown={pressedElsewhere} onkeydown={escape} />

<div
	bind:this={area}
	class={[
		'mt-2 grid items-start gap-4',
		!previewing && 'grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]'
	]}
>
	<div class="flex min-w-0 flex-col gap-2">
		<div
			hidden={previewing}
			class="rounded-box border-base-content/30 bg-base-100 focus-within:border-primary focus-within:ring-primary/40 border focus-within:ring-2"
			data-testid="document-editor"
		>
			{#if $editor}
				<EditorContent editor={$editor} />
			{:else}
				<div class="flex min-h-96 items-center justify-center">
					<span class="loading loading-spinner" aria-label={m.genericToastLoading()}></span>
				</div>
			{/if}
		</div>
		{#if previewing}{@render preview?.()}{/if}
	</div>

	{#if !previewing}
		<div class="sticky top-52 flex max-h-[calc(100dvh-14rem)] flex-col gap-6 overflow-y-auto py-2">
			{#if selectedField}
				{@const { pos, field, inline } = selectedField}
				<aside aria-label={m.documentEditorPanel()}>
					{#key field.fieldId}
						<FieldPanel
							{field}
							{inline}
							fieldsBefore={panelFieldsBefore}
							onChange={(next) => updateField({ pos, field: next })}
							onInline={(next) => {
								if ($editor) setFieldInline({ editor: $editor, pos, field, inline: next });
							}}
							onClose={deselect}
						/>
					{/key}
				</aside>
			{:else}
				{#if selectedInfo && $editor}
					{@const { pos, info } = selectedInfo}
					{@const active = $editor}
					<aside aria-label={m.documentEditorPanel()}>
						{#key info.infoId}
							<InfoPanel
								{info}
								fieldsBefore={panelFieldsBefore}
								onChange={(next) => setInfoAttrs({ editor: active, pos, info: next })}
								onRemove={(keepText) => removeInfo({ editor: active, pos, keepText })}
							/>
						{/key}
					</aside>
				{/if}
				<p class="flex items-center gap-2 text-sm opacity-70">
					<i aria-hidden="true" class="ph-duotone ph-hand-grabbing"></i>
					{m.documentInsertHint()}
				</p>
				{#if kind === 'SIGNED'}
					<InsertList
						title={m.documentFieldsTitle()}
						icon="textbox"
						hint={m.documentFieldsHint()}
						items={FIELD_TYPES.map((key) => ({
							key,
							chip: fieldTypeLabel[key](),
							icon: FIELD_TYPE_ICONS[key]
						}))}
						dragKind="field"
						onInsert={(key) => insert({ kind: 'field', key })}
						tourAnchor="team.documents.addField"
					/>
					<InsertList
						title={m.documentInfoTitle()}
						icon="info"
						hint={m.documentInfoHint()}
						items={[{ key: 'info' as const, chip: m.documentInfoTitle(), icon: 'info' }]}
						dragKind="info"
						onInsert={() => insert({ kind: 'info', key: 'info' })}
					/>
				{/if}
				<InsertList
					title={m.documentPlaceholders()}
					icon="brackets-curly"
					hint={m.documentPlaceholdersHint()}
					items={DOCUMENT_PLACEHOLDERS.map((key) => ({
						key,
						chip: `{{${key}}}`,
						description: placeholderMeaning[key]()
					}))}
					dragKind="placeholder"
					onInsert={(key) => insert({ kind: 'placeholder', key })}
					tourAnchor="team.documents.placeholders"
				/>
				{#if referenceDocuments.length > 0}
					<InsertList
						title={m.documentLinksTitle()}
						icon="file-text"
						hint={m.documentLinksHint()}
						items={referenceDocuments.map((reference) => ({
							key: reference.id,
							chip: reference.title,
							link: true,
							icon: 'file-text'
						}))}
						dragKind="link"
						onInsert={(key) => insert({ kind: 'link', key })}
					/>
				{/if}
			{/if}
		</div>
	{/if}
</div>
