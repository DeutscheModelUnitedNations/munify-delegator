<!--
	@component
	Editing one document or template: its text (`DocumentEditor`), its settings and a preview as a
	participant, with one save for all of it. Seeded once from `initial`: re-reading while typing
	would discard edits, so a change elsewhere comes back as CONFLICT on save. Further actions
	(publish, reset, delete) come in through `actions`.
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

	interface Props {
		kind: DocumentKind;
		initial: { content: DocumentContent; settings: DocumentSettings };
		referenceDocuments: readonly { id: string; title: string }[];
		/** Saves what changed; whether it worked (a failure is toasted by the caller). */
		save: (change: {
			content?: DocumentContent;
			settings: Partial<DocumentSettings>;
		}) => Promise<boolean>;
		/** Buttons beside save; `flush` saves first and answers whether everything is saved. */
		actions?: Snippet<
			[{ dirty: boolean; flush: () => Promise<boolean>; content: DocumentContent }]
		>;
	}

	let { kind, initial, referenceDocuments, save, actions }: Props = $props();

	let tab = $state<'text' | 'settings' | 'preview'>('text');
	// replaced whole on each change, never mutated: no deep proxies needed
	let saved = $state.raw(untrack(() => initial));
	let content = $state.raw(untrack(() => initial.content));
	let settings = $state.raw(untrack(() => initial.settings));
	let saving = $state(false);

	const contentDirty = $derived(canonicalJson(content) !== canonicalJson(saved.content));
	const settingsChange = $derived(changedSettings({ before: saved.settings, after: settings }));
	const dirty = $derived(contentDirty || Object.keys(settingsChange).length > 0);
	const issues = $derived(contentIssues({ content, kind }));
	/** What `save` gets: the content only when it changed, the changed settings. */
	const change = $derived({
		content: contentDirty ? content : undefined,
		settings: settingsChange
	});

	async function flush() {
		if (!dirty) return true;
		if (saving) return false;
		saving = true;
		const snapshot = { content, settings };
		try {
			const ok = await save(change);
			if (ok) saved = snapshot;
			return ok;
		} finally {
			saving = false;
		}
	}

	beforeNavigate((navigation) => {
		if (dirty && !confirm(m.documentUnsavedLeave())) navigation.cancel();
	});
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-wrap items-end justify-between gap-2">
		<Tabs tourAnchor="team.documents.tabs">
			<Tab
				title={m.documentTabText()}
				icon="text-aa"
				active={tab === 'text'}
				onclick={() => (tab = 'text')}
			/>
			<Tab
				title={m.documentTabSettings()}
				icon="sliders"
				active={tab === 'settings'}
				onclick={() => (tab = 'settings')}
			/>
			<Tab
				title={m.documentTabPreview()}
				icon="eye"
				active={tab === 'preview'}
				onclick={() => (tab = 'preview')}
			/>
		</Tabs>
		<div class="mb-6 flex flex-wrap items-center gap-2">
			{@render actions?.({ dirty, flush, content })}
			<button
				type="button"
				class="btn btn-primary btn-sm"
				disabled={!dirty || saving}
				onclick={flush}
				data-tour="team.documents.save"
			>
				<i aria-hidden="true" class="ph-duotone ph-floppy-disk"></i>
				{m.save()}
			</button>
		</div>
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

	<div hidden={tab !== 'text'}>
		<DocumentEditor
			content={initial.content}
			{kind}
			{referenceDocuments}
			onChange={(next) => (content = next)}
		/>
	</div>
	{#if tab === 'settings'}
		<DocumentSettingsForm {kind} {settings} onChange={(next) => (settings = next)} />
	{:else if tab === 'preview'}
		<DocumentPreview {content} />
	{/if}
</div>
