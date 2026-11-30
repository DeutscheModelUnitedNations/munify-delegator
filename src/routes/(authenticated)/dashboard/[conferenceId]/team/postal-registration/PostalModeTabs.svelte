<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import type { PostalMode } from './postalMode';

	/** The postal registration's three ways of working, a tab each. */
	interface Props {
		mode: PostalMode;
		onopen: (mode: PostalMode) => void;
	}

	let { mode, onopen }: Props = $props();

	const TABS: { mode: PostalMode; title: () => string; icon: string }[] = [
		{ mode: 'person', title: m.paperScanTabPerson, icon: 'ph-user-focus' },
		{ mode: 'pages', title: m.paperScanTabPages, icon: 'ph-camera' },
		{ mode: 'files', title: m.paperScanTabFiles, icon: 'ph-files' }
	];
</script>

<Tabs tourAnchor="team.postalRegistration.modes">
	{#each TABS as tab (tab.mode)}
		<Tab
			title={tab.title()}
			icon={tab.icon}
			active={mode === tab.mode}
			onclick={() => onopen(tab.mode)}
		/>
	{/each}
</Tabs>
