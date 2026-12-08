<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { copyText } from '#lib/utils/copyText';

	/** A read-only transfer detail, selected on focus, with a button that copies it. */
	interface Props {
		value: string;
		/** What the value is, for the field and its copy button */
		label: string;
	}

	let { value, label }: Props = $props();
</script>

<div class="flex w-full gap-2">
	<input
		type="text"
		class="input input-bordered flex-1"
		{value}
		readonly
		aria-label={label}
		onfocus={(e) => e.currentTarget.select()}
		onclick={(e) => e.currentTarget.select()}
	/>
	<div class="tooltip tooltip-left" data-tip={m.copy()}>
		<button
			type="button"
			class="btn btn-ghost"
			onclick={() => copyText({ text: value, success: m.copiedToClipboard() })}
			aria-label="{m.copy()}: {label}"
		>
			<i aria-hidden="true" class="ph-duotone ph-copy text-xl"></i>
		</button>
	</div>
</div>
