<!--
	@component
	The note above the mails naming every kind with mails still owed, each linking to its row, and
	the button that skips all of them.
-->
<script lang="ts">
	import type { EmailkindEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { emailKindTexts } from '#lib/helpers/emailKindTexts';

	interface Props {
		owed: EmailkindEnum[];
		openOf: (kind: EmailkindEnum) => number;
		disabled: boolean;
		onskipall: () => void;
	}

	let { owed, openOf, disabled, onskipall }: Props = $props();
</script>

<div role="status" class="alert alert-warning alert-soft items-start">
	<i aria-hidden="true" class="ph-duotone ph-envelope-simple text-xl"></i>
	<div class="flex flex-1 flex-col gap-2">
		<span class="font-semibold">{m.emailOpenSummaryTitle()}</span>
		<span class="text-sm">{m.emailOpenSummaryText()}</span>
		<ul class="flex flex-wrap gap-2">
			{#each owed as kind (kind)}
				<li>
					<a class="badge badge-warning h-auto py-1" href="#email-kind-{kind}">
						{emailKindTexts(kind).title} · {m.emailOpenCount({ count: openOf(kind) })}
					</a>
				</li>
			{/each}
		</ul>
	</div>
	<button
		type="button"
		class="btn btn-warning btn-sm btn-outline shrink-0"
		{disabled}
		onclick={onskipall}
	>
		<i aria-hidden="true" class="ph-duotone ph-fast-forward"></i>
		{m.emailSkipAllOpen()}
	</button>
</div>
