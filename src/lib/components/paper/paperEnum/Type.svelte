<script lang="ts">
	import type { PapertypeEnum } from '#lib/api/rumbleClient/client';
	import { paperTypeLook } from '#lib/helpers/paperLooks';
	import Common from './Common.svelte';

	interface Props {
		type: PapertypeEnum;
		size?: 'xs' | 'sm' | 'md' | 'lg';
	}

	let { type, size = 'sm' }: Props = $props();

	const look = $derived(paperTypeLook(type));
</script>

<Common icon={look.icon} {size} text={look.label} color="{look.badge} badge-soft" />
