<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import { canOpenMode, type PostalMode } from './postalMode';

	/**
	 * The postal registration's tabs: the application documents, and the two ways of taking in
	 * scans for whoever may (`canScan`).
	 */
	interface Props {
		mode: PostalMode;
		canScan: boolean;
		onopen: (mode: PostalMode) => void;
	}

	let { mode, canScan, onopen }: Props = $props();

	const TABS: { mode: PostalMode; title: () => string; icon: string }[] = [
		{ mode: 'documents', title: m.documentsTitle, icon: 'ph-signature' },
		{ mode: 'pages', title: m.paperScanTabPages, icon: 'ph-camera' },
		{ mode: 'files', title: m.paperScanTabFiles, icon: 'ph-files' }
	];
	const shown = $derived(TABS.filter((tab) => canOpenMode({ mode: tab.mode, canScan })));
</script>

<Tabs tourAnchor="team.postalRegistration.modes">
	{#each shown as tab (tab.mode)}
		<Tab
			title={tab.title()}
			icon={tab.icon}
			active={mode === tab.mode}
			onclick={() => onopen(tab.mode)}
		/>
	{/each}
</Tabs>
