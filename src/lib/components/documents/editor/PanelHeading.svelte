<!--
	@component
	What the panel beside the documents editor is editing: the kind (section, field) above its name.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		what: string;
		/** Phosphor icon name, without `ph-`. */
		icon: string;
		name: string;
		/** Buttons on the right (removing a field). */
		children?: Snippet;
	}

	let { what, icon, name, children }: Props = $props();
</script>

<div class="flex items-start justify-between gap-2">
	<div class="min-w-0">
		<p
			class="text-base-content/70 flex items-center gap-1 text-xs font-semibold tracking-wide uppercase"
		>
			<i aria-hidden="true" class="ph-duotone ph-{icon}"></i>
			{what}
		</p>
		<h3 class="font-semibold break-words">{name}</h3>
	</div>
	{@render children?.()}
</div>
