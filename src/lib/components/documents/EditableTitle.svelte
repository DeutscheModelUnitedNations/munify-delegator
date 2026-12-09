<!--
	@component
	A document's title as its heading, with a pen beside it that turns it into an input. Enter or
	leaving the input keeps the title (an empty one is dropped), Escape restores it.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { m } from '#lib/paraglide/messages';

	interface Props {
		title: string;
		onChange: (title: string) => void;
		/** The heading's id, for the region it names. */
		id?: string;
	}

	let { title, onChange, id }: Props = $props();

	let editing = $state(false);
	let draft = $state('');
	let input = $state<HTMLInputElement>();
	let pen = $state<HTMLButtonElement>();

	async function start() {
		draft = title;
		editing = true;
		await tick();
		input?.select();
	}

	async function finish(keep: boolean) {
		if (!editing) return;
		editing = false;
		const next = draft.trim();
		if (keep && next && next !== title) onChange(next);
		await tick();
		pen?.focus();
	}
</script>

{#if editing}
	<input
		bind:this={input}
		bind:value={draft}
		class="input input-sm w-full max-w-md text-lg font-bold"
		aria-label={m.documentTitle()}
		onkeydown={(event) => {
			if (event.key === 'Enter') {
				event.preventDefault();
				finish(true);
			} else if (event.key === 'Escape') {
				event.preventDefault();
				finish(false);
			}
		}}
		onblur={() => finish(true)}
	/>
{:else}
	<span class="flex min-w-0 items-center gap-1">
		<h2 {id} class="text-lg leading-tight font-bold break-words">{title}</h2>
		<button
			bind:this={pen}
			type="button"
			class="btn btn-ghost btn-xs btn-square"
			aria-label={m.documentTitleEdit()}
			title={m.documentTitleEdit()}
			onclick={start}
		>
			<i aria-hidden="true" class="ph-duotone ph-pencil-simple"></i>
		</button>
	</span>
{/if}
