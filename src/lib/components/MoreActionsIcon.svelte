<script lang="ts">
	/**
	 * The icon of a "more actions" menu button: three round dots, drawn here instead of a Phosphor
	 * glyph (the regular dots are too thin, the duotone one sits in a grey box). Sized by the font
	 * size like an icon (`1em`) and coloured by `currentColor`; the button carries the name.
	 */
	let { class: className }: { class?: string } = $props();
</script>

<svg
	class={['inline-block size-[1em] shrink-0', className]}
	viewBox="0 0 256 256"
	fill="currentColor"
	aria-hidden="true"
	focusable="false"
>
	<circle cx="128" cy="56" r="20" />
	<circle cx="128" cy="128" r="20" />
	<circle cx="128" cy="200" r="20" />
</svg>
