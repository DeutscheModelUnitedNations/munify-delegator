<!--
	@component
	The info step's own part: a note that this flow replaced the paper forms, why there is something to sign, an overview of every step to come,
	then the deadline and, for minors, the note on the guardian sheet.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import DocumentsDeadline from './DocumentsDeadline.svelte';
	import type { StepOverview } from './stepOverview';

	interface Props {
		/** The steps after this one, in order. */
		overview: readonly StepOverview[];
		deadline: Date | null;
		timezone: string;
		/** Under age when the conference starts: the guardian sheet is mentioned. */
		minor: boolean;
		onContinue: () => void;
	}

	let { overview, deadline, timezone, minor, onContinue }: Props = $props();
</script>

<div class="flex flex-col gap-6">
	<!-- People who knew the paper forms are told this flow replaced them -->
	<div role="note" class="alert alert-info alert-soft items-start" data-testid="documents-new-flow">
		<i aria-hidden="true" class="ph-duotone ph-sparkle text-2xl"></i>
		<div class="flex flex-col gap-0.5">
			<span class="font-semibold">{m.documentsInfoNewFlowLabel()}</span>
			<span>{m.documentsInfoNewFlow()}</span>
		</div>
	</div>
	<p class="leading-relaxed">{m.documentsInfoBody()}</p>
	{#if minor}
		<div
			role="note"
			class="alert alert-warning alert-soft items-start"
			data-testid="documents-minor"
		>
			<i aria-hidden="true" class="ph-duotone ph-warning text-2xl"></i>
			<div class="flex flex-col gap-0.5">
				<span class="font-semibold">{m.documentsInfoMinorsLabel()}</span>
				<span>{m.documentsInfoMinors()}</span>
			</div>
		</div>
	{/if}
	<div class="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
		<div class="flex flex-col gap-2">
			<p class="text-base-content/70 text-sm font-semibold">{m.documentsInfoListLead()}</p>
			<ol class="flex flex-col" data-testid="documents-overview">
				{#each overview as item, index (item.step)}
					<li class="flex items-center gap-3 py-1.5">
						<span
							class="bg-base-200 text-base-content/70 grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold"
						>
							{index + 2}
						</span>
						<i
							aria-hidden="true"
							class={[
								'ph-duotone shrink-0 text-lg',
								`ph-${item.icon}`,
								item.step.startsWith('document:') ? 'text-primary' : 'text-secondary'
							]}
						></i>
						<span class="flex min-w-0 flex-wrap items-baseline gap-x-2">
							<span class="font-medium">{item.title}</span>
							<span class="text-base-content/60 text-sm">{item.hint}</span>
						</span>
					</li>
				{/each}
			</ol>
		</div>
		<div class="md:border-base-300 justify-self-center md:border-s md:ps-8">
			<DocumentsDeadline {deadline} {timezone} />
		</div>
	</div>

	<div class="flex justify-end">
		<button type="button" class="btn btn-primary" onclick={onContinue}>
			{m.documentsInfoContinue()}
			<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
		</button>
	</div>
</div>
