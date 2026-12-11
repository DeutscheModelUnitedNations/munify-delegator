<script module lang="ts">
	function getContentPreview(content: unknown): string {
		if (!content || typeof content !== 'object') return '';
		const jsonContent = content as JSONContent;
		let text = '';

		function traverse(node: JSONContent) {
			if (node.type === 'text' && node.text) {
				text += node.text + ' ';
			}
			if (node.content) {
				node.content.forEach(traverse);
			}
		}

		traverse(jsonContent);
		const trimmed = text.trim();
		return trimmed.length > 60 ? trimmed.slice(0, 60) + '...' : trimmed;
	}
</script>

<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { toast } from 'svelte-sonner';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import Modal from '#lib/components/Modal.svelte';
	import { EditorContent, type Editor } from 'svelte-tiptap';
	import { createEditor } from '#lib/components/paper/editor/createEditor';
	import Placeholder from '@tiptap/extension-placeholder';
	import Heading from '@tiptap/extension-heading';
	import Blockquote from '@tiptap/extension-blockquote';
	import { OrderedList, BulletList, ListItem } from '@tiptap/extension-list';
	import { UndoRedo } from '@tiptap/extensions';
	import { getCommonExtensions } from '#lib/components/paper/editor/settings/common.svelte.js';
	import type { JSONContent } from '@tiptap/core';
	import type { Readable } from 'svelte/store';
	import Menu from '#lib/components/paper/editor/menu/index';
	import { checkSnippet } from './snippetValidation';
	import SnippetAiToggle from './SnippetAiToggle.svelte';
	import { PlaceholderHighlight } from '#lib/components/paper/editor/extensions/PlaceholderHighlight';
	import {
		isValidTipTapContent,
		getEmptyTipTapDocument
	} from '#lib/components/paper/editor/contentValidation';

	const snippets = $derived(
		await client.liveQuery.myReviewerSnippets({
			id: true,
			name: true,
			content: true,
			aiReadable: true,
			createdAt: true,
			updatedAt: true
		})
	);

	// State for editing
	let isEditing = $state(false);
	let editingId = $state<string | null>(null);
	let editName = $state('');
	let editAiReadable = $state(false);
	let editContent = $state<JSONContent>({ type: 'doc', content: [] });
	let editor = $state<Readable<Editor> | undefined>(undefined);

	// State for delete confirmation
	let deleteConfirmOpen = $state(false);
	let deletingSnippet = $state<{ id: string; name: string } | null>(null);

	function initEditor(content: JSONContent) {
		editor = createEditor({
			extensions: [
				...getCommonExtensions(),
				OrderedList,
				BulletList,
				ListItem,
				UndoRedo,
				Blockquote,
				Heading.configure({ levels: [2, 3] }),
				Placeholder.configure({
					placeholder: m.snippetContentPlaceholder()
				}),
				PlaceholderHighlight
			],
			content,
			editorProps: {
				attributes: {
					class: 'prose prose-sm focus:outline-none px-2 pb-2 min-h-32'
				}
			},
			onUpdate: ({ editor }) => {
				editContent = editor.getJSON();
			}
		});
	}

	function openCreateModal() {
		editingId = null;
		editName = '';
		editAiReadable = false;
		editContent = { type: 'doc', content: [{ type: 'paragraph' }] };
		initEditor(editContent);
		isEditing = true;
	}

	function openEditModal(snippet: {
		id: string;
		name: string;
		content: unknown;
		aiReadable: boolean;
	}) {
		editingId = snippet.id;
		editName = snippet.name;
		editAiReadable = snippet.aiReadable;
		// Validate content before using it, fallback to empty document if invalid
		editContent = isValidTipTapContent(snippet.content)
			? (snippet.content as JSONContent)
			: getEmptyTipTapDocument();
		initEditor(editContent);
		isEditing = true;
	}

	function closeModal() {
		isEditing = false;
		editingId = null;
		editName = '';
		if (editor) {
			$editor?.destroy();
		}
		editor = undefined;
	}

	/** Updates the snippet being edited, or creates it if it is new. */
	function saveSnippet({
		name,
		content,
		aiReadable
	}: {
		name: string;
		content: JSONContent;
		aiReadable: boolean;
	}) {
		return editingId
			? client.mutate.updateReviewerSnippet({
					__args: { id: editingId, name, content, aiReadable },
					id: true,
					name: true,
					content: true
				})
			: client.mutate.createReviewerSnippet({
					__args: { name, content, aiReadable },
					id: true,
					name: true,
					content: true
				});
	}

	async function handleSave() {
		const check = checkSnippet({ name: editName, content: editContent });
		if (check.error) {
			toast.error(check.error);
			return;
		}

		// Show detected placeholders as info
		if (check.hasPlaceholders) {
			toast.success(m.detectedPlaceholders());
		}

		await saveSnippet({
			name: editName.trim(),
			content: editContent,
			aiReadable: editAiReadable
		});
		toast.success(m.snippetSaved());
		closeModal();
	}

	/** Lets AI assistants read the snippet, or stops them, right from the list. */
	async function toggleAiReadable(snippet: { id: string; aiReadable: boolean }) {
		const promise = client.mutate.updateReviewerSnippet({
			__args: { id: snippet.id, aiReadable: !snippet.aiReadable },
			aiReadable: true
		});
		toast.promise(promise, {
			...genericPromiseToastMessages,
			success: m.snippetAiReadableChanged()
		});
		await promise.catch(() => undefined);
	}

	function confirmDelete(snippet: { id: string; name: string }) {
		deletingSnippet = snippet;
		deleteConfirmOpen = true;
	}

	async function handleDelete() {
		if (!deletingSnippet) return;

		await client.mutate.deleteReviewerSnippet({ __args: { id: deletingSnippet.id } });
		toast.success(m.snippetDeleted());
		deleteConfirmOpen = false;
		deletingSnippet = null;
	}
</script>

<div class="flex flex-col gap-6 w-full">
	<!-- Header -->
	<div class="flex flex-col gap-2">
		<div class="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
			<div>
				<h2 class="text-2xl font-bold">{m.reviewerSnippets()}</h2>
				<p class="text-base-content/70">{m.reviewerSnippetsDescription()}</p>
			</div>
			<button
				class="btn btn-primary"
				onclick={openCreateModal}
				data-tour="paperhub.snippets.create"
			>
				<i aria-hidden="true" class="ph-duotone ph-plus"></i>
				{m.createSnippet()}
			</button>
		</div>
	</div>

	<!-- Help Section -->
	<div class="collapse collapse-arrow bg-base-200" data-tour="paperhub.snippets.help">
		<input type="checkbox" />
		<div class="collapse-title font-medium flex items-center gap-2">
			<i aria-hidden="true" class="ph-duotone ph-question"></i>
			{m.snippetHelpTitle()}
		</div>
		<div class="collapse-content overflow-hidden">
			<div class="prose prose-sm max-w-none break-words">
				<h4>{m.snippetHelpCreating()}</h4>
				<ul>
					<li class="break-words">{m.snippetHelpCreatingStep1()}</li>
					<li class="break-words">{m.snippetHelpCreatingStep2()}</li>
					<li class="break-words">{m.snippetHelpCreatingStep3()}</li>
				</ul>

				<h4>{m.snippetHelpPlaceholders()}</h4>
				<p class="break-words">{m.snippetHelpPlaceholdersDescription()}</p>
				<div class="mockup-code text-sm overflow-x-auto">
					<pre class="whitespace-pre-wrap break-all"><code>{m.snippetHelpPlaceholderExample()}</code
						></pre>
				</div>

				<h4>{m.snippetHelpAi()}</h4>
				<p class="break-words">{m.snippetHelpAiDescription()}</p>

				<h4>{m.snippetHelpUsing()}</h4>
				<ul>
					<li class="break-words">
						<strong>{m.snippetHelpSlashCommand()}</strong>: {m.snippetHelpSlashCommandDescription()}
					</li>
					<li class="break-words">
						<strong>{m.snippetHelpDropdown()}</strong>: {m.snippetHelpDropdownDescription()}
					</li>
				</ul>
			</div>
		</div>
	</div>

	<!-- Snippets List -->
	<div class="bg-base-200 rounded-box p-4" data-tour="paperhub.snippets.list">
		{#if snippets.length === 0}
			<div class="text-center py-8 text-base-content/50">
				<i aria-hidden="true" class="ph-duotone ph-bookmark-simple text-4xl mb-4"></i>
				<p>{m.noSnippetsYet()}</p>
				<button class="btn btn-primary btn-sm mt-4" onclick={openCreateModal}>
					{m.createFirstSnippet()}
				</button>
			</div>
		{:else}
			<div class="overflow-x-auto">
				<table class="table w-full">
					<thead>
						<tr>
							<th>{m.snippetName()}</th>
							<th class="hidden md:table-cell">{m.snippetPreview()}</th>
							<th class="hidden sm:table-cell">{m.snippetUpdatedAt()}</th>
							<th class="text-center" data-tour="paperhub.snippets.ai">{m.snippetAiColumn()}</th>
							<th class="text-right">{m.actions()}</th>
						</tr>
					</thead>
					<tbody>
						{#each snippets as snippet (snippet.id)}
							{@const contentPreview = getContentPreview(snippet.content)}
							<tr>
								<td class="font-medium">
									<div class="flex items-center gap-2">
										<i aria-hidden="true" class="ph-duotone ph-bookmark-simple text-primary"></i>
										{snippet.name}
									</div>
								</td>
								<td class="hidden md:table-cell">
									<span class="text-base-content/60 truncate max-w-xs block">
										{contentPreview}
									</span>
								</td>
								<td class="hidden sm:table-cell text-base-content/60">
									{new Date(snippet.updatedAt).toLocaleDateString(getLocale())}
								</td>
								<td class="text-center">
									<SnippetAiToggle
										name={snippet.name}
										aiReadable={snippet.aiReadable}
										onToggle={() => toggleAiReadable(snippet)}
									/>
								</td>
								<td>
									<div class="flex justify-end gap-2">
										<button
											class="btn btn-ghost btn-sm"
											onclick={() => openEditModal(snippet)}
											aria-label={m.editSnippet()}
										>
											<i aria-hidden="true" class="ph-duotone ph-pen"></i>
										</button>
										<button
											class="btn btn-ghost btn-sm text-error"
											onclick={() => confirmDelete(snippet)}
											aria-label={m.deleteSnippet()}
										>
											<i aria-hidden="true" class="ph-duotone ph-trash"></i>
										</button>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>

<!-- Edit/Create Modal -->
<Modal
	bind:open={isEditing}
	title={editingId ? m.editSnippet() : m.createSnippet()}
	onclose={closeModal}
>
	<div class="flex flex-col gap-4">
		<!-- Name fieldset -->
		<fieldset class="fieldset bg-base-200 border-base-300 rounded-box w-full border p-4">
			<legend class="fieldset-legend">{m.snippetName()}</legend>
			<input
				id="snippet-name"
				type="text"
				class="input input-bordered w-full"
				bind:value={editName}
				placeholder={m.snippetNamePlaceholder()}
			/>
			<p class="text-xs text-base-content/60 mt-2 break-words">{m.snippetNameHint()}</p>
		</fieldset>

		<!-- Content fieldset (editor) -->
		<fieldset
			class="fieldset bg-base-200 border-base-300 rounded-box w-full border p-4 min-h-[200px]"
		>
			<legend class="fieldset-legend">{m.snippetContent()}</legend>
			{#if $editor}
				<Menu.Wrapper>
					<Menu.TextStyleButtons editor={$editor} />
					<Menu.Divider />
					<Menu.ToggleButtons
						editor={$editor}
						items={['bulletList', 'orderedList', 'blockquote']}
					/>
				</Menu.Wrapper>
				<div class="prose prose-sm max-w-none focus:outline-none px-2 pb-2 min-h-32">
					<EditorContent editor={$editor} />
				</div>
			{/if}
			<p class="text-xs text-base-content/60 mt-2 break-words">{m.snippetPlaceholderHelp()}</p>
		</fieldset>

		<fieldset class="fieldset bg-base-200 border-base-300 rounded-box w-full border p-4">
			<label class="label cursor-pointer justify-start gap-3">
				<input type="checkbox" class="toggle toggle-primary" bind:checked={editAiReadable} />
				<span class="flex items-center gap-2">
					<i aria-hidden="true" class="ph-duotone ph-robot"></i>
					{m.snippetAiReadable()}
				</span>
			</label>
			<p class="text-xs text-base-content/60 mt-2 break-words">{m.snippetAiReadableHint()}</p>
		</fieldset>
	</div>

	{#snippet action()}
		<div class="flex gap-2">
			<button class="btn" onclick={closeModal}>{m.cancel()}</button>
			<button class="btn btn-primary" onclick={handleSave}>
				<i aria-hidden="true" class="ph-duotone ph-floppy-disk"></i>
				{m.save()}
			</button>
		</div>
	{/snippet}
</Modal>

<!-- Delete Confirmation Modal -->
<Modal bind:open={deleteConfirmOpen} title={m.deleteSnippet()}>
	<p>{m.deleteSnippetConfirmation({ name: deletingSnippet?.name ?? '' })}</p>

	{#snippet action()}
		<div class="flex gap-2">
			<button class="btn" onclick={() => (deleteConfirmOpen = false)}>{m.cancel()}</button>
			<button class="btn btn-error" onclick={handleDelete}>
				<i aria-hidden="true" class="ph-duotone ph-trash"></i>
				{m.delete()}
			</button>
		</div>
	{/snippet}
</Modal>
