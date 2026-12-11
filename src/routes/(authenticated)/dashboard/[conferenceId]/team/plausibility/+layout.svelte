<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { Snippet } from 'svelte';
	import { dev } from '$app/env';
	import { pageTitle } from '#lib/seo/seo';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<svelte:head>
	<title>{pageTitle({ title: m.adminPlausibility(), dev })}</title>
</svelte:head>

{@render children()}
