<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		icon: string;
		children: Snippet;
	}

	let { title, icon, children }: Props = $props();
</script>

<li>
	<!-- On the folded rail (`SideNavigationDrawer`) the heading is a thin line in the same height,
	so the entries below keep their places -->
	<span class="menu-title relative flex items-center gap-2 pt-3">
		<i aria-hidden="true" class="ph-duotone {icon} nav-folded:opacity-0 w-5 text-center"></i>
		<span>{title}</span>
		<span
			aria-hidden="true"
			class="nav-rail-keep border-base-content/15 nav-folded:opacity-100 pointer-events-none absolute right-0 bottom-[calc(0.5lh+0.375rem)] left-3 w-10 border-t opacity-0"
		></span>
	</span>
	<ul>
		{@render children()}
	</ul>
</li>
