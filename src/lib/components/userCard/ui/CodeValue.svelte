<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { copyText } from '#lib/utils/copyText';
	import { confirmDialog } from '#lib/state/dialogs.svelte.js';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import { toast } from 'svelte-sonner';

	/**
	 * A code people join or connect with, set apart, with small buttons right after it to copy it and,
	 * once confirmed, to replace it with a new one.
	 */
	interface Props {
		code: string;
		/** What the code is, for those who don't see it */
		name: string;
		/** Replaces the code; the toast says how it went */
		rotate: () => Promise<unknown>;
		/** An icon before the code */
		icon?: string;
	}

	let { code, name, rotate, icon }: Props = $props();

	const copy = () => copyText({ text: code, success: m.codeCopied() });

	async function renew() {
		if (!(await confirmDialog({ text: m.confirmRotateCode() }))) return;
		const promise = rotate();
		toast.promise(promise, genericPromiseToastMessages);
		try {
			await promise;
		} catch {
			// the toast shows the failure
		}
	}
</script>

<span class="inline-flex items-center gap-1">
	{#if icon}
		<i aria-hidden="true" class="ph-duotone ph-{icon} text-base-content/50 mr-0.5"></i>
	{/if}
	<span class="sr-only">{name}:</span>
	<span class="font-mono tracking-wider">{code}</span>
	<button
		type="button"
		class="btn btn-xs btn-ghost btn-square text-primary"
		onclick={copy}
		aria-label={`${name} · ${m.copy()}`}
		title={m.copy()}
	>
		<i aria-hidden="true" class="ph-duotone ph-copy"></i>
	</button>
	<button
		type="button"
		class="btn btn-xs btn-ghost btn-square text-primary"
		onclick={renew}
		aria-label={`${name} · ${m.rotateCode()}`}
		title={m.rotateCode()}
	>
		<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
	</button>
</span>
