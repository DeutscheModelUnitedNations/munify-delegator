<!--
	@component
	A menu that opens from a button: "⋮" by default, or whatever `trigger` shows. It closes on a
	choice (any button or link in it), a click elsewhere and Escape, which a `<details>` alone
	does not. Its entries render only while it is open. Use it for every such menu.

	```svelte
	<DropdownMenu label={m.moreActions()}>
		<li><button onclick={remove}>{m.delete()}</button></li>
	</DropdownMenu>
	```
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** The button's name; also its tooltip while it shows only the icon */
		label: string;
		/** The icon of the button without `trigger` */
		icon?: string;
		/** What the button shows instead of the icon */
		trigger?: Snippet;
		triggerClass?: string;
		/** Classes of the menu itself, beside its look (`w-64`, `z-30`) */
		menuClass?: string;
		/** Opens towards the start (left) instead of the end */
		alignStart?: boolean;
		/** A free panel (search field and list) in place of a `menu` list of `<li>` entries */
		panel?: boolean;
		class?: string;
		testId?: string;
		/** The tour's anchor (`data-tour`), named as docs-kit finds anchors handed to a component */
		tourAnchor?: string;
		open?: boolean;
		/** Shows the button disabled (a real `disabled` button) and keeps the menu closed */
		disabled?: boolean;
		children: Snippet;
	}

	let {
		label,
		icon = 'dots-three-vertical',
		trigger,
		triggerClass = 'btn btn-ghost btn-sm btn-square',
		menuClass = 'w-60',
		alignStart = false,
		panel = false,
		class: className,
		testId,
		tourAnchor,
		open = $bindable(false),
		disabled = false,
		children
	}: Props = $props();

	let details = $state<HTMLDetailsElement>();

	// a menu disabled while open opens closed again later
	$effect(() => {
		if (disabled) open = false;
	});

	function closeOutside(event: MouseEvent) {
		if (open && event.target instanceof Node && !details?.contains(event.target)) open = false;
	}

	/** Escape closes the menu alone, not the drawer or modal around it. */
	function closesOnEscape(node: HTMLElement) {
		const close = (event: KeyboardEvent) => {
			if (!open || event.key !== 'Escape') return;
			event.stopPropagation();
			open = false;
			node.querySelector('summary')?.focus();
		};
		node.addEventListener('keydown', close);
		return () => node.removeEventListener('keydown', close);
	}

	/** A choice closes the menu; it runs first, as the click reaches the menu after it. */
	function closesOnChoice(node: HTMLElement) {
		const close = (event: MouseEvent) => {
			if (event.target instanceof Element && event.target.closest('button, a')) open = false;
		};
		node.addEventListener('click', close);
		return () => node.removeEventListener('click', close);
	}
	/** An icon-only trigger is named by `label`; a trigger snippet names itself. */
	const faceLabel = $derived(trigger ? undefined : label);
	const contentClass = $derived([
		'dropdown-content bg-base-100 rounded-box border-base-300 z-20 mt-1 border p-2 shadow-lg',
		!panel && 'menu',
		menuClass
	]);
</script>

<svelte:window onclick={closeOutside} />

{#snippet face()}
	{#if trigger}
		{@render trigger()}
	{:else}
		<i aria-hidden="true" class="ph-duotone ph-{icon} text-lg"></i>
	{/if}
{/snippet}

{#if disabled}
	<!-- a summary cannot be disabled, so a disabled menu is a plain disabled button -->
	<div class={['dropdown', className]} data-tour={tourAnchor}>
		<button
			type="button"
			class={triggerClass}
			disabled
			aria-label={faceLabel}
			title={faceLabel}
			data-testid={testId}
		>
			{@render face()}
		</button>
	</div>
{:else}
	<!-- A <details> opens on click only, never because focus moved into it -->
	<details
		bind:this={details}
		bind:open
		class={['dropdown', !alignStart && 'dropdown-end', className]}
		{@attach closesOnEscape}
		data-tour={tourAnchor}
	>
		<summary
			class={['list-none', triggerClass]}
			aria-label={faceLabel}
			title={faceLabel}
			data-testid={testId}
		>
			{@render face()}
		</summary>
		{#if open}
			<svelte:element this={panel ? 'div' : 'ul'} class={contentClass} {@attach closesOnChoice}>
				{@render children()}
			</svelte:element>
		{/if}
	</details>
{/if}
