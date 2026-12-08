<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { fly } from 'svelte/transition';
	import { revealAfter } from './revealAfter';

	interface Props {
		delay?: number;
	}

	let { delay = 0 }: Props = $props();
</script>

<div
	{@attach revealAfter(delay)}
	class="text-success flex items-center justify-center gap-3 pb-4"
	in:fly={{ y: 0, duration: 300, delay }}
>
	<i aria-hidden="true" class="ph-duotone ph-check-circle"></i>
	<p class="text-center tracking-wider uppercase">{m.chatEnded()}</p>
</div>
