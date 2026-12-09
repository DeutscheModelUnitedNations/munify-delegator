<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import Row from '../ui/Row.svelte';
	import type { Tone } from '../ui/ToneIcon.svelte';

	/**
	 * A number or code as a row of a `Section`: text with a pencil, which a field takes the place of
	 * while it is edited.
	 */
	interface Props {
		icon: string;
		title: string;
		value?: string;
		/** Reads instead of the value where there is none */
		empty?: string;
		/** What the value is for, on hover */
		hint?: string;
		tone?: Tone;
		/** Only read out, where the section's heading already names the value */
		titleHidden?: boolean;
		/** A whole number */
		numeric?: boolean;
		/** Never empty: neither number can be taken away again */
		onSave: (value: string) => Promise<void>;
		/** In the row's action column, lined up with the other rows' actions */
		actions?: Snippet;
		/** Right after the value and its pencil, while it is not edited: what fills the value in */
		besideValue?: Snippet;
	}

	let {
		icon,
		title,
		value,
		empty = '–',
		hint,
		tone,
		titleHidden = false,
		numeric = false,
		onSave,
		actions,
		besideValue
	}: Props = $props();

	let editing = $state(false);
	/** Not the first time the value shows, so the focus goes back to its pencil */
	let edited = false;
	let draft = $state('');
	let saving = $state(false);

	function edit() {
		draft = value ?? '';
		edited = true;
		editing = true;
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			await onSave(draft.trim());
			editing = false;
		} catch {
			// Said by whoever saves; the field stays open to try again
		} finally {
			saving = false;
		}
	}

	/** Focuses the field; Escape leaves it alone, not the card around it. */
	function field(node: HTMLInputElement) {
		function onKeydown(event: KeyboardEvent) {
			if (event.key !== 'Escape') return;
			event.stopPropagation();
			editing = false;
		}
		node.select();
		node.addEventListener('keydown', onKeydown);
		return () => node.removeEventListener('keydown', onKeydown);
	}
</script>

<!-- A field with its save and cancel beside it, on the value's line (pulled into it a little, so
     the row hardly grows) -->
{#snippet editor()}
	<form class="-my-1 flex items-center gap-1" onsubmit={save}>
		<input
			class="input input-sm w-44 font-mono tracking-wider"
			type="text"
			inputmode={numeric ? 'numeric' : undefined}
			pattern={numeric ? '[1-9][0-9]*' : undefined}
			placeholder={empty === '–' ? undefined : empty}
			required
			value={draft}
			oninput={(event) => (draft = event.currentTarget.value)}
			aria-label={title}
			{@attach field}
		/>
		<button
			class="btn btn-primary btn-sm btn-square"
			type="submit"
			disabled={saving || draft.trim() === ''}
			aria-label={m.save()}
			title={m.save()}
		>
			<i aria-hidden="true" class={saving ? 'ph-fill ph-spinner-gap animate-spin' : 'ph ph-check'}
			></i>
		</button>
		<button
			class="btn btn-ghost btn-sm btn-square"
			type="button"
			onclick={() => (editing = false)}
			aria-label={m.a11yExitEditing()}
			title={m.a11yExitEditing()}
		>
			<i aria-hidden="true" class="ph ph-x"></i>
		</button>
	</form>
{/snippet}

<!-- The value with its pencil, and what fills it in beside them -->
{#snippet display()}
	<span class="flex items-center gap-1">
		<span class={value ? 'font-mono tracking-wider' : 'text-base-content/60'} title={hint}>
			{value ?? empty}
		</span>
		<button
			class="btn btn-ghost btn-xs btn-square -my-2 text-base"
			onclick={edit}
			aria-label="{title}: {m.edit()}"
			title={m.edit()}
			{@attach (node) => {
				if (edited) node.focus();
			}}
		>
			<i aria-hidden="true" class="ph-duotone ph-pencil-simple"></i>
		</button>
		{#if besideValue}
			<span class="-my-2 ml-1 flex items-center">{@render besideValue()}</span>
		{/if}
	</span>
{/snippet}

<Row {icon} {title} {tone} {titleHidden} {actions}>
	{#if editing}
		{@render editor()}
	{:else}
		{@render display()}
	{/if}
</Row>
