<!--
	@component
	A side list that keeps a narrow strip beside the page and widens while the pointer rests on it
	(or the keyboard focus is inside; a click's focus does not hold it), pushing the page aside, and
	narrows again when the pointer leaves. The snippet gets `collapsed` to show its narrow form.
	`pinned` (nothing picked yet) spreads it over the whole width. Desktop only: the team works there.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet<[collapsed: boolean]>;
		pinned?: boolean;
	}

	let { children, pinned = false }: Props = $props();

	/** Short delays, so passing over the rail or leaving it for a moment does not flap it. */
	const OPEN_DELAY_MS = 80;
	const CLOSE_DELAY_MS = 250;

	let hovered = $state(false);
	let focused = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	const open = $derived(pinned || hovered || focused);

	function hover(next: boolean) {
		clearTimeout(timer);
		timer = setTimeout(() => (hovered = next), next ? OPEN_DELAY_MS : CLOSE_DELAY_MS);
	}

	$effect(() => () => clearTimeout(timer));
</script>

<div
	class={[
		'shrink-0 self-stretch transition-[width] duration-300 ease-out motion-reduce:transition-none',
		pinned ? 'w-full' : open ? 'w-sm' : 'w-14'
	]}
>
	<div
		role="presentation"
		class="border-base-300 bg-base-100 rounded-box sticky top-20 overflow-hidden border"
		onmouseenter={() => hover(true)}
		onmouseleave={() => hover(false)}
		onfocusin={(event) =>
			(focused = event.target instanceof Element && event.target.matches(':focus-visible'))}
		onfocusout={(event) => {
			const next = event.relatedTarget;
			if (!(next instanceof Node) || !event.currentTarget.contains(next)) focused = false;
		}}
	>
		{@render children(!open)}
	</div>
</div>
