<!--
	@component
	Asks before skipping the mails owed of one kind, or of several (then listing them).
-->
<script lang="ts">
	import type { EmailkindEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import Modal from '#lib/components/Modal.svelte';
	import { emailKindTexts } from '#lib/helpers/emailKindTexts';

	interface Props {
		skipping: { kinds: EmailkindEnum[]; count: number } | undefined;
		openOf: (kind: EmailkindEnum) => number;
		onclose: () => void;
		onconfirm: () => void;
	}

	let { skipping, openOf, onclose, onconfirm }: Props = $props();

	const several = $derived((skipping?.kinds.length ?? 0) > 1);
</script>

<Modal
	open={!!skipping}
	title={skipping ? m.emailSkipOpenTitle({ count: skipping.count }) : ''}
	{onclose}
>
	{#if skipping && several}
		<p>{m.emailSkipAllOpenText()}</p>
		<ul class="mt-3 flex flex-col gap-1 text-sm">
			{#each skipping.kinds as kind (kind)}
				<li class="flex justify-between gap-3">
					<span>{emailKindTexts(kind).title}</span>
					<span class="text-base-content/70">{m.emailOpenCount({ count: openOf(kind) })}</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p>{m.emailSkipOpenText()}</p>
	{/if}
	{#snippet action()}
		<button class="btn" onclick={onclose}>{m.cancel()}</button>
		<button class="btn btn-warning" onclick={onconfirm}>
			{several ? m.emailSkipAllOpen() : m.emailSkipOpen()}
		</button>
	{/snippet}
</Modal>
