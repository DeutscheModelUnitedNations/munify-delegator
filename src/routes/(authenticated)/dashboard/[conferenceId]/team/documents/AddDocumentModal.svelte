<!--
	@component
	Adds documents to the conference: copies of global templates (the usual way), or an empty one.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import Modal from '#lib/components/Modal.svelte';
	import { m } from '#lib/paraglide/messages';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import { DOCUMENT_KINDS, type DocumentKind } from '#lib/documents/schema';
	import { documentKindLabel } from '#lib/components/documents/labels';

	interface Props {
		conferenceId: string;
		open: boolean;
		onCreated: (ids: string[]) => void;
	}

	let { conferenceId, open = $bindable(), onCreated }: Props = $props();

	const templates = $derived(
		open ? await client.liveQuery.documentTemplates({ title: true, kind: true }) : []
	);

	let mode = $state<'template' | 'empty'>('template');
	let picked = $state<string[]>([]);
	let title = $state('');
	let kind = $state<DocumentKind>('SIGNED');
	let busy = $state(false);

	const valid = $derived(mode === 'template' ? picked.length > 0 : title.trim().length > 0);

	async function add() {
		busy = true;
		try {
			const promise =
				mode === 'template'
					? client.mutate
							.addConferenceDocumentsFromTemplates({
								__args: { conferenceId, templateIds: picked },
								id: true
							})
							.then((added) => added.map((document) => document.id))
					: client.mutate
							.createConferenceDocument({
								__args: { conferenceId, title: title.trim(), kind },
								id: true
							})
							.then((created) => [created.id]);
			toast.promise(Promise.resolve(promise), genericPromiseToastMessages);
			const ids = await promise;
			open = false;
			picked = [];
			title = '';
			onCreated(ids);
		} catch {
			// the toast shows the failure
		} finally {
			busy = false;
		}
	}
</script>

<Modal bind:open title={m.documentAdd()}>
	<div class="flex flex-col gap-4">
		<div role="radiogroup" class="join" aria-label={m.documentAdd()}>
			<input
				type="radio"
				class="join-item btn btn-sm"
				name="document-add-mode"
				aria-label={m.documentAddFromTemplate()}
				bind:group={mode}
				value="template"
			/>
			<input
				type="radio"
				class="join-item btn btn-sm"
				name="document-add-mode"
				aria-label={m.documentAddEmpty()}
				bind:group={mode}
				value="empty"
			/>
		</div>

		{#if mode === 'template'}
			{#if templates.length === 0}
				<p class="opacity-70">{m.documentNoTemplates()}</p>
			{:else}
				<fieldset class="fieldset">
					<legend class="fieldset-legend">{m.documentAddFromTemplate()}</legend>
					{#each templates as template (template.id)}
						<label class="label">
							<input
								type="checkbox"
								class="checkbox checkbox-sm"
								bind:group={picked}
								value={template.id}
							/>
							{template.title}
							<span class="badge badge-ghost badge-sm">{documentKindLabel[template.kind]()}</span>
						</label>
					{/each}
					<p class="label whitespace-normal">{m.documentAddFromTemplateHint()}</p>
				</fieldset>
			{/if}
		{:else}
			<label class="floating-label">
				<span>{m.documentTitle()}</span>
				<input class="input w-full" placeholder={m.documentTitle()} bind:value={title} />
			</label>
			<label class="label">
				{m.documentKind()}
				<select class="select select-sm w-auto" bind:value={kind}>
					{#each DOCUMENT_KINDS as option (option)}
						<option value={option}>{documentKindLabel[option]()}</option>
					{/each}
				</select>
			</label>
		{/if}
	</div>
	{#snippet action()}
		<button class="btn" onclick={() => (open = false)}>{m.cancel()}</button>
		<button class="btn btn-primary" disabled={!valid || busy} onclick={add}>
			<i aria-hidden="true" class="ph-duotone ph-plus"></i>
			{m.add()}
		</button>
	{/snippet}
</Modal>
