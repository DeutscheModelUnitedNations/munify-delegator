<!--
	@component
	Editing one document or template, under a heading of two rows. The first is about the document
	as a whole: its title (pen at the heading), whether it is saved, publishing (`primaryAction`) and
	rarer actions (reset, delete: `menuActions`, a "⋮" menu). The second is the work on it: text or
	preview, the tools of the one shown, and for a signed document whether guardians sign it too
	(`guardiansSetting`). `header` places them with badges beside the title. Below, its text
	(`DocumentEditor`) or a preview as a participant, saved automatically a moment after the last
	change (`flush` saves at once; leaving saves what is pending; a failed save waits for the next
	change or a retry). Seeded once from `initial`: re-reading while typing would discard edits, so a
	change elsewhere comes back as CONFLICT on save.
-->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { m } from '#lib/paraglide/messages';
	import { contentIssues, type DocumentContent, type DocumentKind } from '#lib/documents/schema';
	import { canonicalJson } from '#lib/documents/fingerprint';
	import DocumentEditor from './editor/DocumentEditor.svelte';
	import DocumentPreview from './DocumentPreview.svelte';
	import { changedSettings, type DocumentSettings } from './documentSettings';
	import { contentIssueText } from './contentIssueText';
	import EditableTitle from './EditableTitle.svelte';

	interface Props {
		kind: DocumentKind;
		initial: { content: DocumentContent; settings: DocumentSettings };
		referenceDocuments: readonly { id: string; title: string }[];
		/** Saves what changed; whether it worked (a failure is toasted by the caller). */
		save: (change: {
			content?: DocumentContent;
			settings: Partial<DocumentSettings>;
		}) => Promise<boolean>;
		/** The button after save; `flush` saves first and answers whether everything is saved. */
		primaryAction?: Snippet<
			[
				{
					dirty: boolean;
					flush: () => Promise<boolean>;
					content: DocumentContent;
					settings: DocumentSettings;
				}
			]
		>;
		/** Menu entries (`<li><button>`) of the "…" menu. */
		menuActions?: Snippet;
		/** Shown under the heading, above the text (what a fixed step is). */
		intro?: Snippet;
		/**
		 * The heading: the editable title (badges beside it), the actions on the document, and the
		 * working row (text or preview, their tools, the document's settings) below; a plain bar
		 * without it.
		 */
		header?: Snippet<[title: Snippet, actions: Snippet, tools: Snippet]>;
		/** Offers whether a minor's guardians sign it too (a signed document, not a step). */
		guardiansSetting?: boolean;
	}

	let {
		kind,
		initial,
		referenceDocuments,
		save,
		primaryAction,
		menuActions,
		intro,
		header,
		guardiansSetting = false
	}: Props = $props();

	let tab = $state<'text' | 'preview'>('text');
	// replaced whole on each change, never mutated: no deep proxies needed
	let saved = $state.raw(untrack(() => initial));
	let content = $state.raw(untrack(() => initial.content));
	let settings = $state.raw(untrack(() => initial.settings));
	let saving = $state(false);
	/** The editor's text tools, shown in the bar under the title. */
	let editorTools = $state<Snippet>();
	/** The preview's switches and check, shown there while previewing. */
	let previewControls = $state<Snippet>();

	const contentDirty = $derived(canonicalJson(content) !== canonicalJson(saved.content));
	const settingsChange = $derived(changedSettings({ before: saved.settings, after: settings }));
	const dirty = $derived(contentDirty || Object.keys(settingsChange).length > 0);
	const issues = $derived(contentIssues({ content, kind }));
	/** What `save` gets: the content only when it changed, the changed settings. */
	const change = $derived({
		content: contentDirty ? content : undefined,
		settings: settingsChange
	});

	/** The save under way; another waits for it. */
	let inFlight: Promise<boolean> | undefined;
	/** The state whose save failed: not tried again on its own, only after the next change or by hand. */
	let failedState = $state<string>();
	const stateKey = $derived(canonicalJson({ content, settings }));

	/** Saves what is not saved yet, after a save under way; whether everything is saved then. */
	async function flush(): Promise<boolean> {
		while (inFlight) await inFlight;
		if (!dirty) return true;
		const snapshot = { content, settings };
		const key = stateKey;
		saving = true;
		inFlight = save(change);
		try {
			const ok = await inFlight;
			if (ok) {
				saved = snapshot;
				failedState = undefined;
			} else failedState = key;
			return ok;
		} finally {
			inFlight = undefined;
			saving = false;
		}
	}

	/** Saves a moment after the last change; a save under way delays it. */
	const AUTOSAVE_DELAY_MS = 1500;
	$effect(() => {
		if (!dirty || saving || stateKey === failedState) return;
		const timer = setTimeout(flush, AUTOSAVE_DELAY_MS);
		return () => clearTimeout(timer);
	});

	// leaving (another document too) saves what is pending; only an unsaved failure asks first. A
	// workspace dropped without navigating (reset, delete) discards it, as it should.
	beforeNavigate((navigation) => {
		if (!dirty) return;
		if (failedState === stateKey && !confirm(m.documentUnsavedLeave())) navigation.cancel();
		else flush();
	});
	$effect(() => {
		const warn = (event: BeforeUnloadEvent) => {
			if (dirty) event.preventDefault();
		};
		window.addEventListener('beforeunload', warn);
		return () => window.removeEventListener('beforeunload', warn);
	});
</script>

{#snippet viewSwitch()}
	<div role="tablist" class="tabs tabs-box tabs-sm shrink-0" data-tour="team.documents.tabs">
		{#each [{ id: 'text', icon: 'text-aa', label: m.documentTabText() }, { id: 'preview', icon: 'eye', label: m.documentTabPreview() }] as const as view (view.id)}
			<button
				type="button"
				role="tab"
				class={['tab gap-1.5', tab === view.id && 'tab-active']}
				aria-selected={tab === view.id}
				onclick={() => (tab = view.id)}
			>
				<i aria-hidden="true" class="ph-duotone ph-{view.icon}"></i>
				{view.label}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet saveState()}
	<span
		class="flex items-center gap-1.5 text-sm whitespace-nowrap"
		role="status"
		title={m.documentAutosaveHint()}
		data-tour="team.documents.save"
		data-testid="document-save-state"
	>
		{#if dirty && failedState === stateKey}
			<span class="text-error flex items-center gap-1">
				<i aria-hidden="true" class="ph-duotone ph-warning-circle"></i>
				{m.documentSaveFailed()}
			</span>
			<button type="button" class="btn btn-ghost btn-xs" onclick={flush}>{m.retry()}</button>
		{:else if dirty}
			<span class="loading loading-spinner loading-xs opacity-60" aria-hidden="true"></span>
			<span class="opacity-60">{m.saving()}</span>
		{:else}
			<i aria-hidden="true" class="ph-duotone ph-cloud-check opacity-60"></i>
			<span class="opacity-60">{m.saved()}</span>
		{/if}
	</span>
{/snippet}

<!-- what is done with the document as a whole: whether it is saved, publishing it, rarer actions -->
{#snippet actionsBox()}
	<div class="flex shrink-0 items-center gap-2">
		{@render saveState()}
		{@render primaryAction?.({ dirty, flush, content, settings })}
		{#if menuActions}
			<div class="dropdown dropdown-end">
				<button
					type="button"
					class="btn btn-ghost btn-sm btn-square"
					aria-label={m.documentMoreActions()}
					title={m.documentMoreActions()}
				>
					<i aria-hidden="true" class="ph-duotone ph-dots-three-vertical text-lg"></i>
				</button>
				<ul class="dropdown-content menu bg-base-100 rounded-box z-20 w-60 p-2 shadow">
					{@render menuActions()}
				</ul>
			</div>
		{/if}
	</div>
{/snippet}

<!-- working on it: text or preview, the tools of the one shown, and the document's settings -->
{#snippet toolsRow()}
	{@const row = tab === 'text' ? editorTools : previewControls}
	<div class="border-base-300 flex flex-wrap items-center gap-x-3 gap-y-2 border-t px-3 py-2">
		{@render viewSwitch()}
		<div class="flex min-w-0 flex-1 items-center gap-3">
			{#if row}
				<span class="bg-base-300 hidden h-6 w-px shrink-0 sm:block" aria-hidden="true"></span>
				<div class="min-w-0 flex-1">{@render row()}</div>
			{/if}
		</div>
		{#if guardiansSetting}{@render settingsLine()}{/if}
	</div>
{/snippet}

{#snippet settingsLine()}
	<!-- short in the bar; the full sentence and what it means in the tooltip and for screen readers -->
	<label
		class="tooltip tooltip-left flex shrink-0 cursor-pointer items-center gap-1.5 text-sm"
		data-tip={`${m.documentGuardiansSign()}. ${m.documentGuardiansSignHint()}`}
		data-tour="team.documents.guardians"
	>
		<input
			type="checkbox"
			class="toggle toggle-xs toggle-secondary"
			aria-label={m.documentGuardiansSign()}
			aria-describedby="document-guardians-hint"
			checked={settings.guardiansSign}
			onchange={(event) => (settings = { ...settings, guardiansSign: event.currentTarget.checked })}
		/>
		<i aria-hidden="true" class="ph-duotone ph-hand-heart text-secondary"></i>
		<span aria-hidden="true" class={settings.guardiansSign ? '' : 'opacity-60'}>
			{m.documentGuardiansSignShort()}
		</span>
		<span id="document-guardians-hint" class="sr-only">{m.documentGuardiansSignHint()}</span>
	</label>
{/snippet}

{#snippet titleEditor()}
	<EditableTitle
		id="document-heading"
		title={settings.title}
		onChange={(title) => (settings = { ...settings, title })}
	/>
{/snippet}

<div class="flex flex-col gap-4">
	{#if header}
		{@render header(titleEditor, actionsBox, toolsRow)}
	{:else}
		<header
			class="bg-base-200 border-base-300 rounded-box sticky top-16 z-10 flex flex-col border shadow-sm"
		>
			<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
				{@render titleEditor()}
				{@render actionsBox()}
			</div>
			{@render toolsRow()}
		</header>
	{/if}

	{@render intro?.()}

	{#if issues.length > 0}
		<div class="alert alert-warning" role="status">
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			<div>
				<p class="font-semibold">{m.documentIssuesTitle()}</p>
				<ul class="list-disc ps-5 text-sm">
					{#each issues.slice(0, 6) as issue, index (index)}
						<li>{contentIssueText({ issue, content })}</li>
					{/each}
				</ul>
			</div>
		</div>
	{/if}

	<DocumentEditor
		content={initial.content}
		{kind}
		{referenceDocuments}
		onChange={(next) => (content = next)}
		previewing={tab === 'preview'}
		onToolbar={(toolbar) => (editorTools = toolbar)}
	>
		{#snippet preview()}
			<DocumentPreview {content} onControls={(controls) => (previewControls = controls)} />
		{/snippet}
	</DocumentEditor>
</div>
