<!--
	@component
	Publishing a document's draft as its next version: what changed against the published version,
	and whether everyone who signed must sign again (with how many that affects).
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import Modal from '#lib/components/Modal.svelte';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import { documentChanges, type DocumentChange } from '#lib/documents/diff';
	import {
		contentIssues,
		draftContentSchema,
		EMPTY_DOCUMENT_CONTENT,
		type DocumentContent,
		type DocumentKind
	} from '#lib/documents/schema';
	import { contentIssueText } from '#lib/components/documents/contentIssueText';

	interface Props {
		open: boolean;
		id: string;
		conferenceId: string;
		kind: DocumentKind;
		draft: DocumentContent;
		/** Valid signatures of the document today. */
		signatures: number;
		published: boolean;
	}

	let {
		open = $bindable(),
		id,
		conferenceId,
		kind,
		draft,
		signatures,
		published
	}: Props = $props();

	const lastVersion = await client.query.conferenceDocuments({
		__args: { conferenceId: untrack(() => conferenceId) },
		currentVersion: { content: true }
	});
	const before =
		draftContentSchema.safeParse(
			lastVersion.find((d) => d.id === untrack(() => id))?.currentVersion?.content
		).data ?? EMPTY_DOCUMENT_CONTENT;

	const changes = $derived(published ? documentChanges({ before, after: draft }) : []);
	const issues = $derived(contentIssues({ content: draft, kind }));
	/** Changed fields usually change what people agreed to. */
	let requiresResign = $state(false);
	let publishing = $state(false);

	const CHANGE_TEXT: Record<DocumentChange['kind'], (name: string) => string> = {
		sectionAdded: (name) => m.documentChangeSectionAdded({ name }),
		sectionRemoved: (name) => m.documentChangeSectionRemoved({ name }),
		sectionText: (name) => m.documentChangeSectionText({ name }),
		sectionCondition: (name) => m.documentChangeSectionCondition({ name }),
		fieldAdded: (name) => m.documentChangeFieldAdded({ name }),
		fieldRemoved: (name) => m.documentChangeFieldRemoved({ name }),
		fieldChanged: (name) => m.documentChangeFieldChanged({ name })
	};
	const changeText = (change: DocumentChange) =>
		CHANGE_TEXT[change.kind](
			('title' in change ? change.title : change.label) || m.documentSectionUntitled()
		);

	async function publish() {
		publishing = true;
		const promise = client.mutate.publishConferenceDocument({
			__args: { id, requiresResign: published && requiresResign },
			currentVersionId: true
		});
		toast.promise(promise, {
			loading: m.documentPublishing(),
			success: m.documentPublished(),
			error: errorToastMessage
		});
		try {
			await promise;
			open = false;
		} catch {
			// the toast shows the failure
		} finally {
			publishing = false;
		}
	}
</script>

<Modal bind:open title={m.documentPublish()} wide>
	<div class="flex flex-col gap-4">
		{#if issues.length > 0}
			<div class="alert alert-error" role="alert">
				<div>
					<p class="font-semibold">{m.documentNotPublishableYet()}</p>
					<ul class="list-disc ps-5 text-sm">
						{#each issues as issue, index (index)}
							<li>{contentIssueText({ issue, content: draft })}</li>
						{/each}
					</ul>
				</div>
			</div>
		{/if}

		{#if !published}
			<p>{m.documentPublishFirst()}</p>
		{:else if changes.length === 0}
			<p>{m.documentPublishNoChanges()}</p>
		{:else}
			<div>
				<h3 class="font-semibold">{m.documentPublishChanges()}</h3>
				<ul class="list-disc ps-5">
					{#each changes as change, index (index)}
						<li>{changeText(change)}</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if published && kind === 'SIGNED'}
			<fieldset class="fieldset bg-base-200 rounded-box p-4">
				<legend class="fieldset-legend">{m.documentResignTitle()}</legend>
				<label class="label whitespace-normal">
					<input type="radio" class="radio" bind:group={requiresResign} value={false} />
					{m.documentResignNo()}
				</label>
				<label class="label whitespace-normal">
					<input type="radio" class="radio" bind:group={requiresResign} value={true} />
					{m.documentResignYes({ count: signatures })}
				</label>
				{#if requiresResign && signatures > 0}
					<p class="text-warning text-sm">{m.documentResignWarning({ count: signatures })}</p>
				{/if}
			</fieldset>
		{/if}
	</div>

	{#snippet action()}
		<button class="btn" onclick={() => (open = false)}>{m.cancel()}</button>
		<button class="btn btn-success" disabled={issues.length > 0 || publishing} onclick={publish}>
			<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
			{m.documentPublish()}
		</button>
	{/snippet}
</Modal>
