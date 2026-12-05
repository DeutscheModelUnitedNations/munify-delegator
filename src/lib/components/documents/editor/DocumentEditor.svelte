<!--
	@component
	The editor of a document's text (`docs/plans/digital-documents.md`, "Team side"): TipTap with
	sections, fields, placeholders and links to reference documents. Fields show as chips; the panel
	beside the text edits the selected field, or the section around the cursor. Used for conference
	documents and the global templates alike.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { EditorContent, type Editor } from 'svelte-tiptap';
	import { NodeSelection } from '@tiptap/pm/state';
	import { createEditor } from '#lib/components/paper/editor/createEditor';
	import MenuButton from '#lib/components/paper/editor/menu/Button.svelte';
	import MenuDivider from '#lib/components/paper/editor/menu/Divider.svelte';
	import MarkButtons from '#lib/components/paper/editor/menu/MarkButtons.svelte';
	import BlockButtons from '#lib/components/paper/editor/menu/BlockButtons.svelte';
	import HistoryButtons from '#lib/components/paper/editor/menu/HistoryButtons.svelte';
	import { createEditorTools } from '#lib/components/paper/editor/menu/editorTools';
	import { promptDialog } from '#lib/state/dialogs.svelte.js';
	import { m } from '#lib/paraglide/messages';
	import {
		fieldsBeforeSelection,
		fromEditorJson,
		newField,
		sectionInsertPos,
		withoutNulls
	} from '#lib/documents/editing';
	import {
		DOCUMENT_PLACEHOLDERS,
		FIELD_TYPES,
		fieldAttrsSchema,
		sectionAttrsSchema,
		type DocumentContent,
		type DocumentField,
		type DocumentPlaceholder,
		type DocumentKind,
		type FieldType
	} from '#lib/documents/schema';
	import { documentExtensions, FIELD_TYPE_ICONS } from './documentExtensions';
	import FieldPanel from './FieldPanel.svelte';
	import InsertMenu from './InsertMenu.svelte';
	import SectionPanel from './SectionPanel.svelte';
	import { fieldTypeLabel } from '../labels';
	import './documentEditor.css';

	interface Props {
		content: DocumentContent;
		kind: DocumentKind;
		/** The reference documents its text may link. */
		referenceDocuments: readonly { id: string; title: string }[];
		onChange: (content: DocumentContent) => void;
	}

	let { content, kind, referenceDocuments, onChange }: Props = $props();

	let editor = $state<Readable<Editor>>();
	/** The editor's content as last reported, for the panel's "fields before". */
	let current = $state<DocumentContent>();

	onMount(() => {
		current = content;
		editor = createEditor({
			extensions: documentExtensions({
				placeholder: m.documentEditorPlaceholder(),
				untitledSection: m.documentSectionUntitled(),
				conditional: m.documentConditional(),
				requiredLabel: m.documentFieldRequired()
			}),
			content,
			editorProps: {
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

	/** The field node selected, with its position. */
	const selectedField = $derived.by(() => {
		const selection = $editor?.state.selection;
		if (!(selection instanceof NodeSelection) || selection.node.type.name !== 'documentField')
			return undefined;
		const parsed = fieldAttrsSchema.safeParse(withoutNulls(selection.node.attrs));
		return parsed.success ? { pos: selection.from, field: parsed.data } : undefined;
	});

	/** The section around the cursor, when no field is selected. */
	const selectedSection = $derived.by(() => {
		if (selectedField || !$editor?.isActive('documentSection')) return undefined;
		const parsed = sectionAttrsSchema.safeParse(
			withoutNulls($editor.getAttributes('documentSection'))
		);
		return parsed.success ? parsed.data : undefined;
	});

	const panelFieldsBefore = $derived(
		fieldsBeforeSelection({
			content: current,
			id: selectedField?.field.fieldId ?? selectedSection?.sectionId
		})
	);

	function updateField({ pos, field }: { pos: number; field: DocumentField }) {
		run((chain) =>
			chain.command(({ tr }) => {
				tr.setNodeMarkup(pos, undefined, field);
				tr.setSelection(NodeSelection.create(tr.doc, pos));
				return true;
			})
		);
	}

	function removeField(pos: number) {
		run((chain) => chain.setNodeSelection(pos).deleteSelection());
	}

	function insertField(fieldType: FieldType) {
		const field = newField({
			fieldType,
			label: m.documentFieldNew(),
			optionLabel: m.documentFieldOptionNew({ number: 1 })
		});
		run((chain) => chain.insertContent({ type: 'documentField', attrs: field }));
	}

	const insertPlaceholder = (name: DocumentPlaceholder) =>
		run((chain) => chain.insertContent({ type: 'placeholder', attrs: { name } }));

	function insertLink(documentId: string) {
		const label = referenceDocuments.find((reference) => reference.id === documentId)?.title;
		run((chain) => chain.insertContent({ type: 'documentLink', attrs: { documentId, label } }));
	}

	/** Inserts a section below the section around the cursor (sections do not nest). */
	async function insertSection() {
		const title = await promptDialog({
			title: m.documentSectionAdd(),
			text: m.documentSectionTitle()
		});
		if (title === null || !$editor) return;
		const pos = sectionInsertPos({
			cursor: $editor.state.selection.$from,
			docSize: $editor.state.doc.content.size
		});
		run((chain) =>
			chain.insertContentAt(pos, {
				type: 'documentSection',
				attrs: { sectionId: crypto.randomUUID(), title: title.trim() },
				content: [{ type: 'paragraph' }]
			})
		);
	}

	async function renameSection(title: string) {
		const next = await promptDialog({
			title: m.documentSectionTitle(),
			text: m.documentSectionTitle(),
			initialValue: title
		});
		if (next !== null)
			run((chain) => chain.updateAttributes('documentSection', { title: next.trim() }));
	}

	const setSectionCondition = (condition: DocumentField['condition']) =>
		run((chain) => chain.updateAttributes('documentSection', { condition: condition ?? null }));

	/** Lifts the content out of the section around the cursor. */
	const unwrapSection = () => run((chain) => chain.lift('documentSection'));

	const setLink = () =>
		tools.setLink({ title: m.guideEditorLink(), text: m.documentEditorLinkPrompt() });
</script>

{#if $editor}
	<ul
		class="menu menu-horizontal bg-base-100 border-base-300 rounded-box sticky top-16 z-10 w-full flex-wrap gap-1 border shadow-sm"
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
		<MenuButton
			label={m.documentSectionAdd()}
			icon="square-split-vertical"
			onClick={insertSection}
		/>
		{#if kind === 'SIGNED'}
			<InsertMenu
				label={m.documentFieldAdd()}
				icon="textbox"
				showLabel
				tourAnchor="team.documents.addField"
				items={FIELD_TYPES.map((key) => ({
					key,
					label: fieldTypeLabel[key](),
					icon: FIELD_TYPE_ICONS[key]
				}))}
				onPick={insertField}
			/>
		{/if}
		<InsertMenu
			label={m.documentPlaceholders()}
			icon="brackets-curly"
			items={DOCUMENT_PLACEHOLDERS.map((key) => ({ key, label: `{{${key}}}` }))}
			onPick={insertPlaceholder}
		/>
		{#if referenceDocuments.length > 0}
			<InsertMenu
				label={m.documentLinkAdd()}
				icon="file-text"
				widthClass="w-64"
				items={referenceDocuments.map((reference) => ({
					key: reference.id,
					label: reference.title
				}))}
				onPick={insertLink}
			/>
		{/if}
		<MenuDivider />
		<HistoryButtons {tools} />
	</ul>
{/if}

<div class="mt-2 flex flex-wrap items-start gap-4">
	<div
		class="rounded-box border-base-content/30 bg-base-100 focus-within:border-primary focus-within:ring-primary/40 min-w-0 grow-999 basis-128 border focus-within:ring-2"
		data-testid="document-editor"
	>
		{#if $editor}
			<EditorContent editor={$editor} />
		{/if}
	</div>

	<aside
		class="border-base-300 bg-base-100 rounded-box sticky top-32 grow basis-72 border p-4"
		aria-label={m.documentEditorPanel()}
	>
		{#if selectedField}
			{@const { pos, field } = selectedField}
			{#key field.fieldId}
				<FieldPanel
					{field}
					fieldsBefore={panelFieldsBefore}
					onChange={(next) => updateField({ pos, field: next })}
					onRemove={() => removeField(pos)}
				/>
			{/key}
		{:else if selectedSection}
			{@const section = selectedSection}
			<SectionPanel
				{section}
				fieldsBefore={panelFieldsBefore}
				onRename={() => renameSection(section.title)}
				onUnwrap={unwrapSection}
				onCondition={setSectionCondition}
			/>
		{:else}
			<p class="text-sm opacity-70">{m.documentEditorPanelHint()}</p>
		{/if}
	</aside>
</div>
