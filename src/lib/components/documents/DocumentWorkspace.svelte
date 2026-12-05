<!--
	@component
	Editing one document or template: its title (pen at the heading) and the save state with the actions;
	`header` places both (badges beside them), its settings (signed documents: folded below the heading, summed up in one line), its text
	(`DocumentEditor`) and a preview as a participant, saved automatically a moment after the last change (`flush` saves at once; leaving saves what
	is pending; a failed save waits for the next change or a retry). Seeded once from
	`initial`: re-reading while typing would discard edits, so a change elsewhere comes back as
	CONFLICT on save. The final step (publish) comes in through `primaryAction`, rarer ones (reset,
	delete) through `menuActions`, shown in a "…" menu.
-->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { m } from '#lib/paraglide/messages';
	import { contentIssues, type DocumentContent, type DocumentKind } from '#lib/documents/schema';
	import { canonicalJson } from '#lib/documents/fingerprint';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import DocumentEditor from './editor/DocumentEditor.svelte';
	import DocumentSettingsForm from './DocumentSettingsForm.svelte';
	import DocumentPreview from './DocumentPreview.svelte';
	import { changedSettings, type DocumentSettings } from './documentSettings';
	import { contentIssueText } from './contentIssueText';
	import { conditionSummary, participationLabel } from './labels';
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
			[{ dirty: boolean; flush: () => Promise<boolean>; content: DocumentContent; title: string }]
		>;
		/** Menu entries (`<li><button>`) of the "…" menu. */
		menuActions?: Snippet;
		/** Shown under the heading, above the settings (what a fixed step is). */
		intro?: Snippet;
		/** The heading around the editable title (badges beside it); the bare title without it. */
		header?: Snippet<[title: Snippet, actions: Snippet]>;
	}

	let {
		kind,
		initial,
		referenceDocuments,
		save,
		primaryAction,
		menuActions,
		intro,
		header
	}: Props = $props();

	let tab = $state<'text' | 'preview'>('text');
	// replaced whole on each change, never mutated: no deep proxies needed
	let saved = $state.raw(untrack(() => initial));
	let content = $state.raw(untrack(() => initial.content));
	let settings = $state.raw(untrack(() => initial.settings));
	let saving = $state(false);

	const contentDirty = $derived(canonicalJson(content) !== canonicalJson(saved.content));
	const settingsChange = $derived(changedSettings({ before: saved.settings, after: settings }));
	const dirty = $derived(contentDirty || Object.keys(settingsChange).length > 0);
	const issues = $derived(contentIssues({ content, kind }));
	/** Who signs and whether guardians do, for the folded settings. */
	const settingsSummary = $derived(
		kind === 'SIGNED'
			? [
					settings.audience
						.map((participation) => participationLabel[participation]())
						.join(', ') || m.documentNoAudience(),
					...(settings.condition ? [conditionSummary(settings.condition)] : []),
					...(settings.needsGuardianSignature ? [m.documentGuardiansShort()] : [])
				].join(' · ')
			: undefined
	);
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

{#snippet settingsBox()}
	{#if kind === 'SIGNED'}
		<details class="collapse-arrow border-base-300 bg-base-100 rounded-box collapse border">
			<summary class="collapse-title flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<span class="flex items-center gap-2 font-semibold">
					<i aria-hidden="true" class="ph-duotone ph-sliders"></i>
					{m.documentSettingsSummaryTitle()}
				</span>
				{#if settingsSummary}<span class="text-sm opacity-70">{settingsSummary}</span>{/if}
			</summary>
			<div class="collapse-content">
				<DocumentSettingsForm {kind} {settings} onChange={(next) => (settings = next)} />
			</div>
		</details>
	{/if}
{/snippet}

{#snippet actionsBox()}
	<div class="flex flex-wrap items-center gap-2">
		{#if menuActions}
			<div class="dropdown dropdown-end">
				<button
					type="button"
					class="btn btn-ghost btn-sm btn-square"
					aria-label={m.documentMoreActions()}
					title={m.documentMoreActions()}
				>
					<i aria-hidden="true" class="ph-duotone ph-dots-three"></i>
				</button>
				<ul class="dropdown-content menu bg-base-100 rounded-box z-20 w-60 p-2 shadow">
					{@render menuActions()}
				</ul>
			</div>
		{/if}
		<span
			class="flex items-center gap-2 text-sm"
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
				<span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
				<span class="opacity-70">{m.saving()}</span>
			{:else}
				<i aria-hidden="true" class="ph-duotone ph-check-circle text-success"></i>
				<span class="opacity-70">{m.saved()}</span>
			{/if}
		</span>
		{@render primaryAction?.({ dirty, flush, content, title: settings.title })}
	</div>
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
		{@render header(titleEditor, actionsBox)}
	{:else}
		{@render titleEditor()}
		<div class="flex justify-end">{@render actionsBox()}</div>
	{/if}

	{@render intro?.()}
	{@render settingsBox()}

	<div>
		<Tabs tourAnchor="team.documents.tabs">
			<Tab
				title={m.documentTabText()}
				icon="text-aa"
				active={tab === 'text'}
				onclick={() => (tab = 'text')}
			/>
			<Tab
				title={m.documentTabPreview()}
				icon="eye"
				active={tab === 'preview'}
				onclick={() => (tab = 'preview')}
			/>
		</Tabs>
	</div>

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
	>
		{#snippet preview()}
			<DocumentPreview {content} />
		{/snippet}
	</DocumentEditor>
</div>
