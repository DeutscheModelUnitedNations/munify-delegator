<script lang="ts">
	import type { PaperstatusEnum } from '#lib/api/rumbleClient/client';
	import { paperStatusLook } from '#lib/helpers/paperLooks';
	import Common from './Common.svelte';

	interface Props {
		status: PaperstatusEnum;
		size?: 'xs' | 'sm' | 'md' | 'lg';
	}

	let { status, size = 'sm' }: Props = $props();

	const look = $derived(paperStatusLook(status));
	/** Drafts keep the ghost badge; the others are soft. */
	const color = $derived(status === 'DRAFT' ? look.badge : `${look.badge} badge-soft`);
</script>

<Common icon={look.icon} {size} text={look.label} {color} />
