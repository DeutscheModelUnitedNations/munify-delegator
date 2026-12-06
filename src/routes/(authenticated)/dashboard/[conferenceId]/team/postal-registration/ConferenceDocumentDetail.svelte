<!--
	@component
	One conference document on the team's documents page: its state (published version, signatures),
	the workspace to edit draft and settings, and publish, reset to template and delete. A fixed step
	of the flow (`step`) has a title and an intro text only, and stays.
-->
<script lang="ts">
	import DocumentStatusHeader from './DocumentStatusHeader.svelte';
	import PublishButton from './PublishButton.svelte';
	import { untrack, type Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import { errorToastMessage, genericPromiseToastMessages } from '#lib/utils/toast';
	import { draftContentSchema, EMPTY_DOCUMENT_CONTENT } from '#lib/documents/schema';
	import DocumentWorkspace from '#lib/components/documents/DocumentWorkspace.svelte';
	import { settingsOf } from '#lib/components/documents/documentSettings';
	import PublishDocumentModal from './PublishDocumentModal.svelte';
	import { stepDescription } from '#lib/components/documents/labels';
	import { isLockedStep } from '#lib/documents/steps';
	import LockedStepPreview from './LockedStepPreview.svelte';

	interface Props {
		id: string;
		conferenceId: string;
		canEdit: boolean;
		onDeleted: () => void;
	}

	let { id, conferenceId, canEdit, onDeleted }: Props = $props();

	const parseContent = (value: unknown) =>
		draftContentSchema.safeParse(value).data ?? EMPTY_DOCUMENT_CONTENT;

	/** The draft, seeded once: re-reading it while typing would discard the edits. */
	async function loadSeed() {
		const all = await client.query.conferenceDocuments({
			__args: { conferenceId },
			title: true,
			kind: true,
			guardiansSign: true,
			step: true,
			draftContent: true,
			draftUpdatedAt: true
		});
		const row = all.find((document) => document.id === id);
		if (!row) throw new Error('document not found');
		return row;
	}

	let seed = $state(await loadSeed());
	let savedAt = $state(untrack(() => new Date(seed.draftUpdatedAt)));
	let generation = $state(0);

	const documents = $derived(
		await client.liveQuery.conferenceDocuments({
			__args: { conferenceId },
			title: true,
			kind: true,
			step: true,
			templateId: true,
			validSignatureCount: true,
			currentVersion: { number: true, createdAt: true, hash: true, needsGuardianSignature: true }
		})
	);
	const live = $derived(documents.find((document) => document.id === id));
	/** The current version's hash of each published document, as a publish would pin it. */
	const referenceHashes = $derived(
		new Map(
			documents.flatMap((document) =>
				document.currentVersion ? [[document.id, document.currentVersion.hash] as const] : []
			)
		)
	);
	const referenceDocuments = $derived(
		documents
			.filter((document) => document.kind === 'REFERENCE' && !document.step && document.id !== id)
			.map((document) => ({ id: document.id, title: document.title }))
	);

	/** Reset to the template or delete, when either applies; no menu otherwise. */
	const hasMenu = $derived(!!live?.templateId || (!live?.currentVersion && !seed.step));
	/** Whether guardians sign is a setting of signed documents, not of the flow's steps. */
	const guardiansSetting = $derived(seed.kind === 'SIGNED' && !seed.step);

	let publishOpen = $state(false);
	let publishContent = $state(EMPTY_DOCUMENT_CONTENT);

	async function save({
		content,
		settings
	}: {
		content?: typeof EMPTY_DOCUMENT_CONTENT;
		settings: Partial<ReturnType<typeof settingsOf>>;
	}) {
		const promise = client.mutate.updateConferenceDocument({
			__args: { id, draftContent: content, expectedDraftUpdatedAt: savedAt, ...settings },
			draftUpdatedAt: true
		});
		try {
			savedAt = new Date((await promise).draftUpdatedAt);
			return true;
		} catch (error) {
			// saved automatically: only a failure is worth a toast
			toast.error(errorToastMessage(error));
			return false;
		}
	}

	async function openPublish({
		flush,
		content
	}: {
		flush: () => Promise<boolean>;
		content: typeof EMPTY_DOCUMENT_CONTENT;
	}) {
		if (!(await flush())) return;
		publishContent = content;
		publishOpen = true;
	}

	async function resetToTemplate() {
		if (!(await confirmDialog({ text: m.documentResetConfirm(), danger: true }))) return;
		const promise = client.mutate.resetConferenceDocumentToTemplate({
			__args: { id },
			draftUpdatedAt: true
		});
		toast.promise(promise, genericPromiseToastMessages);
		try {
			await promise;
		} catch {
			return;
		}
		seed = await loadSeed();
		savedAt = new Date(seed.draftUpdatedAt);
		generation += 1;
	}

	async function remove() {
		if (!(await confirmDialog({ text: m.documentDeleteConfirm(), danger: true }))) return;
		const promise = Promise.resolve(client.mutate.deleteConferenceDocument({ __args: { id } }));
		toast.promise(promise, { ...genericPromiseToastMessages, error: errorToastMessage });
		try {
			await promise;
			onDeleted();
		} catch {
			// the toast shows the failure
		}
	}
</script>

{#snippet statusHeader(title: Snippet, actions?: Snippet, tools?: Snippet)}
	<DocumentStatusHeader
		{title}
		{actions}
		{tools}
		kind={seed.kind}
		step={!!seed.step}
		locked={isLockedStep(seed.step)}
		version={live?.currentVersion}
		signatures={live?.validSignatureCount}
	/>
{/snippet}

{#snippet documentMenu()}
	{#if live?.templateId}
		<li>
			<button type="button" onclick={resetToTemplate}>
				<i aria-hidden="true" class="ph-duotone ph-arrow-u-up-left"></i>
				{m.documentResetToTemplate()}
			</button>
		</li>
	{/if}
	{#if !live?.currentVersion && !seed.step}
		<li>
			<button type="button" class="text-error" onclick={remove}>
				<i aria-hidden="true" class="ph-duotone ph-trash"></i>
				{m.delete()}
			</button>
		</li>
	{/if}
{/snippet}

<section class="flex flex-col gap-4" aria-labelledby="document-heading">
	{#if !canEdit || isLockedStep(seed.step)}
		{#snippet plainTitle()}
			<h2 id="document-heading" class="text-xl font-bold">{live?.title ?? seed.title}</h2>
		{/snippet}
		{@render statusHeader(plainTitle)}
		{#if seed.step && isLockedStep(seed.step)}
			<p role="note" class="text-base-content/70 flex items-start gap-2 text-sm">
				<i aria-hidden="true" class="ph-duotone ph-lock-simple mt-0.5 shrink-0 text-base"></i>
				<span>{stepDescription[seed.step]()} {m.documentStepLockedHint()}</span>
			</p>
			<LockedStepPreview {conferenceId} step={seed.step} />
		{:else}
			<p class="alert alert-info">{m.documentReadOnly()}</p>
		{/if}
	{:else}
		{#key generation}
			<DocumentWorkspace
				kind={seed.kind}
				initial={{ content: parseContent(seed.draftContent), settings: settingsOf(seed) }}
				{referenceDocuments}
				{save}
				menuActions={hasMenu ? documentMenu : undefined}
				header={statusHeader}
				{guardiansSetting}
			>
				{#snippet intro()}
					{#if seed.step}
						<div role="note" class="alert alert-soft alert-info items-start">
							<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
							<span>{stepDescription[seed.step]()}</span>
						</div>
					{/if}
				{/snippet}
				{#snippet primaryAction({ dirty, flush, content, settings })}
					<PublishButton
						kind={seed.kind}
						{settings}
						{content}
						{dirty}
						current={live?.currentVersion ?? undefined}
						{referenceHashes}
						onclick={() => openPublish({ flush, content })}
					/>
				{/snippet}
			</DocumentWorkspace>
		{/key}
	{/if}
</section>

{#if publishOpen}
	<PublishDocumentModal
		bind:open={publishOpen}
		{id}
		{conferenceId}
		kind={seed.kind}
		draft={publishContent}
		signatures={live?.validSignatureCount ?? 0}
		published={!!live?.currentVersion}
	/>
{/if}
