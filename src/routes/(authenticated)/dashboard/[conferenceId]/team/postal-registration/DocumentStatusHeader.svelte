<!--
	@component
	A conference document's heading, kept in view. The first row is the document: an icon for its
	kind, the title with its state as badges below (kind, the published version and since when, how
	many signed), the actions on it at the end. The second row is the work on it (`tools`).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { DocumentKind } from '#lib/documents/schema';
	import { documentKindLabel } from '#lib/components/documents/labels';

	interface Props {
		/** The heading (`#document-heading`), editable or not. */
		title: Snippet;
		/** At the end of the first row (save state, publish, menu). */
		actions?: Snippet;
		/** The second row: text or preview, their tools, the document's settings. */
		tools?: Snippet;
		kind: DocumentKind;
		version: { number: number; createdAt: Date } | null | undefined;
		/** Valid signatures; null for readers who may not count them. */
		signatures: number | null | undefined;
		/** A fixed step of the flow, named so in place of the kind. */
		step?: boolean;
		/** A step the app sets: always live, never published by the team. */
		locked?: boolean;
	}

	let {
		title,
		kind,
		version,
		signatures,
		actions,
		tools,
		step = false,
		locked = false
	}: Props = $props();

	const icon = $derived(
		step ? 'ph-list-numbers' : kind === 'SIGNED' ? 'ph-signature' : 'ph-book-open-text'
	);
	const onDay = (date: Date) => new Date(date).toLocaleDateString(getLocale());
</script>

<header
	class="bg-base-200 border-base-300 rounded-box sticky top-16 z-10 flex flex-col border shadow-sm"
	data-tour="team.documents.status"
>
	<div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
		<div class="flex min-w-0 flex-1 items-center gap-3">
			<span
				class={[
					'rounded-field grid size-11 shrink-0 place-items-center text-2xl',
					kind === 'SIGNED' && !step
						? 'bg-primary/15 text-primary'
						: 'bg-secondary/15 text-secondary'
				]}
			>
				<i aria-hidden="true" class="ph-duotone {icon}"></i>
			</span>
			<div class="flex min-w-0 flex-col gap-1">
				{@render title()}
				<ul class="flex flex-wrap items-center gap-1.5" aria-label={m.documentStateLabel()}>
					<li class="badge badge-sm badge-ghost">
						{step ? m.documentStepBadge() : documentKindLabel[kind]()}
					</li>
					{#if locked}
						<li class="badge badge-sm badge-soft badge-success">
							<i aria-hidden="true" class="ph-duotone ph-lightning"></i>
							{m.documentStepAlwaysLive()}
						</li>
					{:else if version}
						<li
							class="badge badge-sm badge-soft badge-success"
							title={m.documentPublishedAt({ date: onDay(version.createdAt) })}
						>
							<i aria-hidden="true" class="ph-duotone ph-check-circle"></i>
							{m.documentVersionNumber({ number: version.number })} · {onDay(version.createdAt)}
						</li>
					{:else}
						<li class="badge badge-sm badge-soft badge-warning">
							<i aria-hidden="true" class="ph-duotone ph-circle-dashed"></i>
							{m.documentUnpublished()}
						</li>
					{/if}
					{#if kind === 'SIGNED' && typeof signatures === 'number'}
						<li class="badge badge-sm badge-ghost">
							<i aria-hidden="true" class="ph-duotone ph-users"></i>
							{m.documentSignedCount({ count: signatures })}
						</li>
					{/if}
				</ul>
			</div>
		</div>
		{#if actions}{@render actions()}{/if}
	</div>
	{@render tools?.()}
</header>
