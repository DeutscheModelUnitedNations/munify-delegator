<script lang="ts">
	import Drawer from './Drawer.svelte';

	/** A drawer with some content, for `Drawer.dom.svelte.test.ts` */
	let { open }: { open: boolean } = $props();
</script>

<Drawer {open} category="Probe" title="Probe drawer" loading={false}>
	<p data-content>Drawer content</p>
</Drawer>
