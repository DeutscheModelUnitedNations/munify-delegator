<script lang="ts" generics="S">
	import type { BarcodeFormat } from './barcodeDetector';
	import hotkeys from 'hotkeys-js';
	import { onDestroy, onMount, untrack, type Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import BarcodeScanner from '#lib/components/scanner/BarcodeScanner.svelte';
	import ScanResultPanel from '#lib/components/scanner/ScanResultPanel.svelte';
	import ScanHistory, { type ScanHistoryEntry } from '#lib/components/scanner/ScanHistory.svelte';
	import type { ScannedUserData, ScannedUserFlow } from './scannedUserFlow.svelte';
	import { userIdOfCode, type ScanAcceptance } from './scanAcceptance';
	import { Dialog } from 'bits-ui';
	import { MediaQuery } from 'svelte/reactivity';
	import SlidePanel from '#lib/components/SlidePanel.svelte';

	interface Props {
		flow: ScannedUserFlow<S>;
		conferenceId: string;
		/** Explanation above the scanner, mostly keyboard shortcuts: shown on a computer only */
		description?: Snippet;
		barcodeFormats: BarcodeFormat[];
		/** Which codes the scanner takes (see `BarcodeScanner`) */
		acceptance: ScanAcceptance;
		/** Key the scanner persists its camera preference under */
		persistKey: string;
		/** Shown when the scanned code matches nobody */
		notFoundMessage: string;
		drawerTitle: string;
		drawerIcon: string;
		/** Label of the card's primary button, also bound to alt+a */
		confirmLabel: string;
		onConfirm: () => void;
		/** Closes the card; bound to Esc */
		onClose: () => void;
		/** Body of the scanned person's card */
		children: Snippet<[user: NonNullable<ScannedUserData<S>['user']>, status: S | null]>;
		/** What the camera's picture asks for */
		scanPrompt?: string;
	}

	let {
		flow,
		conferenceId,
		description,
		barcodeFormats,
		acceptance,
		persistKey,
		notFoundMessage,
		drawerTitle,
		drawerIcon,
		confirmLabel,
		onConfirm,
		onClose,
		children,
		scanPrompt
	}: Props = $props();

	/** On a phone the person opens as a sheet from below, over the scanner. */
	const wide = new MediaQuery('width >= 64rem');
	const sheetOpen = $derived(!wide.current && flow.drawerOpen && !!flow.current?.user);

	const HISTORY_LENGTH = 5;
	let history = $state<ScanHistoryEntry[]>([]);

	// Remember everyone whose data was shown, the latest first, each once
	$effect(() => {
		const user = flow.current?.user;
		if (!user) return;
		const entry = {
			id: user.id,
			name: [user.givenName, user.familyName].filter(Boolean).join(' ') || user.id
		};
		untrack(() => {
			history = [entry, ...history.filter((e) => e.id !== entry.id)].slice(0, HISTORY_LENGTH);
		});
	});

	onMount(() => {
		hotkeys('esc', () => {
			onClose();
		});

		hotkeys('alt+a', () => {
			if (flow.canConfirm) onConfirm();
		});
	});

	onDestroy(() => {
		hotkeys.unbind('esc');
		hotkeys.unbind('alt+a');
	});
</script>

{#snippet resultPanel({ placeholder, sheet }: { placeholder: boolean; sheet: boolean })}
	<ScanResultPanel
		{flow}
		{notFoundMessage}
		{drawerTitle}
		{drawerIcon}
		{confirmLabel}
		{onConfirm}
		{onClose}
		{placeholder}
		stickyActions={sheet}
		{children}
	/>
{/snippet}

<div class="flex w-full min-w-0 flex-col gap-4 md:gap-6">
	{#if description}
		<p class="text-base-content/70 hidden leading-relaxed md:block">{@render description()}</p>
	{/if}

	<!-- The URL holds the person, not the code: a signed code is checked once, as it is scanned -->
	<BarcodeScanner
		bind:this={flow.scanner}
		bind:scannedCode={
			() => flow.queryUserId, (code) => (flow.queryUserId = code ? userIdOfCode(code) : code)
		}
		{barcodeFormats}
		{acceptance}
		{persistKey}
		{conferenceId}
		compact
		manualPlaceholder={m.enterPostalRegistrationCode()}
		scanPromptText={scanPrompt ?? m.scanPostalRegistrationCodePrompt()}
	>
		{#snippet belowSearch()}
			{#if !wide.current}
				<ScanHistory
					entries={history}
					activeId={flow.queryUserId}
					onSelect={(id) => (flow.queryUserId = id)}
					chips
				/>
			{/if}
		{/snippet}
		{#snippet belowCamera()}
			{#if wide.current}
				<ScanHistory
					entries={history}
					activeId={flow.queryUserId}
					onSelect={(id) => (flow.queryUserId = id)}
				/>
			{/if}
		{/snippet}
		{#snippet result()}
			<!-- on a phone only what is on the way (loading, nobody found); the person opens in the sheet -->
			{#if wide.current || !flow.current?.user}
				{@render resultPanel({ placeholder: wide.current, sheet: false })}
			{/if}
		{/snippet}
	</BarcodeScanner>
</div>

<SlidePanel
	bind:open={() => sheetOpen, (open) => !open && onClose()}
	direction="bottom"
	class="rounded-t-box max-h-[88dvh] overflow-y-auto p-2"
>
	<Dialog.Title class="sr-only">{drawerTitle}</Dialog.Title>
	{@render resultPanel({ placeholder: false, sheet: true })}
</SlidePanel>
