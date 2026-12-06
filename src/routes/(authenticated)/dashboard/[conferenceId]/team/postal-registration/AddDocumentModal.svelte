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
	import { documentIconOf } from '#lib/components/documents/documentSettings';

	interface Props {
		conferenceId: string;
		open: boolean;
		onCreated: (ids: string[]) => void;
	}

	let { conferenceId, open = $bindable(), onCreated }: Props = $props();

	const templates = $derived(
		open ? await client.liveQuery.documentTemplates({ title: true, kind: true }) : []
	);

	type Mode = 'template' | 'empty';
	const modes: { mode: Mode; icon: string; title: () => string; hint: () => string }[] = [
		{
			mode: 'template',
			icon: 'ph-copy',
			title: () => m.documentAddFromTemplate(),
			hint: () => m.documentAddFromTemplateShort()
		},
		{
			mode: 'empty',
			icon: 'ph-file-plus',
			title: () => m.documentAddEmpty(),
			hint: () => m.documentAddEmptyShort()
		}
	];
	const kindHint: Record<DocumentKind, () => string> = {
		SIGNED: () => m.documentKindSignedHint(),
		REFERENCE: () => m.documentKindReferenceHint()
	};

	let mode = $state<Mode>('template');
	let picked = $state<string[]>([]);
	let title = $state('');
	let kind = $state<DocumentKind>('SIGNED');
	let busy = $state(false);

	const allPicked = $derived(templates.length > 0 && picked.length === templates.length);
	const valid = $derived(mode === 'template' ? picked.length > 0 : title.trim().length > 0);

	function toggleAll() {
		picked = allPicked ? [] : templates.map((template) => template.id);
	}

	async function add() {
		if (!valid || busy) return;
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

{#snippet choice({
	name,
	checked,
	icon,
	label,
	hint,
	onselect
}: {
	name: string;
	checked: boolean;
	icon: string;
	label: string;
	hint: string;
	onselect: () => void;
})}
	<label
		class={[
			'rounded-box flex cursor-pointer items-start gap-3 border p-3 transition-colors',
			'has-focus-visible:outline-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2',
			checked ? 'border-primary bg-primary/5' : 'border-base-300 hover:bg-base-200'
		]}
	>
		<input type="radio" class="sr-only" {name} {checked} onchange={onselect} />
		<i
			aria-hidden="true"
			class={['ph-duotone mt-0.5 text-2xl', icon, checked ? 'text-primary' : 'opacity-60']}
		></i>
		<span class="flex flex-col gap-0.5">
			<span class="font-semibold">{label}</span>
			<span class="text-sm opacity-70">{hint}</span>
		</span>
	</label>
{/snippet}

<Modal bind:open title={m.documentAdd()}>
	<div class="flex flex-col gap-5">
		<div role="radiogroup" aria-label={m.documentAdd()} class="grid gap-2 sm:grid-cols-2">
			{#each modes as option (option.mode)}
				{@render choice({
					name: 'document-add-mode',
					checked: mode === option.mode,
					icon: option.icon,
					label: option.title(),
					hint: option.hint(),
					onselect: () => (mode = option.mode)
				})}
			{/each}
		</div>

		{#if mode === 'template'}
			{#if templates.length === 0}
				<div
					class="border-base-300 rounded-box flex flex-col items-center gap-2 border-2 border-dashed p-6 text-center opacity-70"
				>
					<i aria-hidden="true" class="ph-duotone ph-files text-3xl"></i>
					<p>{m.documentNoTemplates()}</p>
				</div>
			{:else}
				<fieldset class="flex flex-col gap-2">
					<div class="flex items-center justify-between gap-2">
						<legend class="text-sm font-semibold">
							{m.documentAddPickTemplates()}
						</legend>
						<button type="button" class="btn btn-ghost btn-xs" onclick={toggleAll}>
							{allPicked ? m.documentAddPickNone() : m.documentAddPickAll()}
						</button>
					</div>
					<ul
						class="border-base-300 rounded-box divide-base-300 max-h-80 divide-y overflow-y-auto border"
					>
						{#each templates as template (template.id)}
							{@const checked = picked.includes(template.id)}
							<li>
								<label
									class={[
										'flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors',
										checked ? 'bg-primary/5' : 'hover:bg-base-200'
									]}
								>
									<input
										type="checkbox"
										class="checkbox checkbox-sm checkbox-primary"
										bind:group={picked}
										value={template.id}
									/>
									<i
										aria-hidden="true"
										class={['ph-duotone text-xl', documentIconOf({ kind: template.kind })]}
									></i>
									<span class="min-w-0 flex-1 truncate">{template.title}</span>
									<span class="badge badge-ghost badge-sm shrink-0">
										{documentKindLabel[template.kind]()}
									</span>
								</label>
							</li>
						{/each}
					</ul>
					<p class="text-sm opacity-70">{m.documentAddFromTemplateHint()}</p>
				</fieldset>
			{/if}
		{:else}
			<form
				class="flex flex-col gap-4"
				onsubmit={(event) => {
					event.preventDefault();
					void add();
				}}
			>
				<label class="floating-label">
					<span>{m.documentTitle()}</span>
					<!-- svelte-ignore a11y_autofocus -->
					<input
						class="input w-full"
						placeholder={m.documentTitle()}
						bind:value={title}
						autofocus
					/>
				</label>
				<div role="radiogroup" aria-label={m.documentKind()} class="flex flex-col gap-2">
					<span class="text-sm font-semibold">{m.documentKind()}</span>
					<div class="grid gap-2 sm:grid-cols-2">
						{#each DOCUMENT_KINDS as option (option)}
							{@render choice({
								name: 'document-add-kind',
								checked: kind === option,
								icon: documentIconOf({ kind: option }),
								label: documentKindLabel[option](),
								hint: kindHint[option](),
								onselect: () => (kind = option)
							})}
						{/each}
					</div>
				</div>
			</form>
		{/if}
	</div>
	{#snippet action()}
		<button class="btn" onclick={() => (open = false)}>{m.cancel()}</button>
		<button class="btn btn-primary" disabled={!valid || busy} onclick={add}>
			{#if busy}
				<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
			{:else}
				<i aria-hidden="true" class="ph-duotone ph-plus"></i>
			{/if}
			{mode === 'template' && picked.length > 1
				? m.documentAddCount({ count: picked.length })
				: m.add()}
		</button>
	{/snippet}
</Modal>
