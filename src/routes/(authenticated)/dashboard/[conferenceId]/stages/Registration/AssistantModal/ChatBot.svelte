<script lang="ts">
	import type { Snippet } from 'svelte';
	import { revealAfter } from './revealAfter';
	import { fly } from 'svelte/transition';

	interface Props {
		children: Snippet;
		duration?: number;
		delay?: number;
	}

	let { children, duration = 300, delay = 0 }: Props = $props();
</script>

<div class="chat chat-start w-full rounded-field" in:fly={{ x: -30, duration, delay }}>
	<div
		{@attach revealAfter(delay)}
		class="chat-bubble bg-base-300 text-base-content flex flex-col gap-2"
	>
		{@render children()}
	</div>
</div>
