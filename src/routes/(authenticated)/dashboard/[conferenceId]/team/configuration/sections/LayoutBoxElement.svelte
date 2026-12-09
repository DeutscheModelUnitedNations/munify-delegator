<script lang="ts">
	import type { BoxPlacement } from '#lib/helpers/documentLayout';

	/**
	 * An area on the layout editor's page with its sample content inside, a checked list (the
	 * certificate's sessions). Moved, and resized from its corner.
	 */
	interface Props {
		label: string;
		placement: BoxPlacement;
		lines: string[];
		/** Pixels per point. */
		scale: number;
		onmove: (event: PointerEvent) => void;
		onresize: (event: PointerEvent) => void;
		/** Picked in the editor: arrow keys move it. */
		selected?: boolean;
		/** Picks it (it got the focus). */
		onselect?: () => void;
	}

	let {
		label,
		placement,
		lines,
		scale,
		onmove,
		onresize,
		selected = false,
		onselect
	}: Props = $props();
</script>

<div
	class="border-secondary bg-secondary/10 absolute cursor-move overflow-hidden border border-dashed p-1 text-black {selected
		? 'ring-primary ring-2'
		: ''}"
	style="left: {placement.x * 100}%; top: {placement.y * 100}%; width: {placement.width *
		100}%; height: {placement.height * 100}%; font-size: {9 * scale}px;"
	role="button"
	tabindex="0"
	aria-label={label}
	aria-pressed={selected}
	title={label}
	onpointerdown={onmove}
	onfocus={onselect}
>
	<p class="font-bold">{label}</p>
	<ul class="flex flex-col">
		{#each lines as line, index (index)}
			<li>✓ {line}</li>
		{/each}
	</ul>
	<span
		class="bg-secondary absolute right-0 bottom-0 h-3 w-3 cursor-nwse-resize"
		role="presentation"
		onpointerdown={onresize}
	></span>
</div>
