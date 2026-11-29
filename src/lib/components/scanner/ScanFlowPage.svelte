<script lang="ts" generics="S">
	import type { BarcodeFormat } from 'barcode-detector';
	import hotkeys from 'hotkeys-js';
	import { onDestroy, onMount, untrack, type Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import BarcodeScanner from '#lib/components/scanner/BarcodeScanner.svelte';
	import ScanPageHeader from '#lib/components/scanner/ScanPageHeader.svelte';
	import ScanResultPanel from '#lib/components/scanner/ScanResultPanel.svelte';
	import ScanHistory, { type ScanHistoryEntry } from '#lib/components/scanner/ScanHistory.svelte';
	import type { ScannedUserData, ScannedUserFlow } from './scannedUserFlow.svelte';
	import { userIdOfCode, type ScanAcceptance } from './scanAcceptance';
	import type { CameraPage } from './pageCamera.svelte';

	interface Props {
		flow: ScannedUserFlow<S>;
		conferenceId: string;
		/** Explanation at the top of the page */
		description: Snippet;
		/** Controls laid over the camera's top left corner, e.g. what it reads */
		cameraOverlay?: Snippet;
		/** Below the scanner, at the end of the page */
		footer?: Snippet;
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
		/** What the camera's picture asks for, when not a code */
		scanPrompt?: string;
		/** Takes whole pages the camera read (`BarcodeScanner`'s `takePage`). */
		takePage?: (page: CameraPage) => Promise<string | undefined>;
		/** A photo the camera took that came to no page (`BarcodeScanner`'s `onPageProblem`). */
		onPageProblem?: (message: string) => void;
	}

	let {
		flow,
		conferenceId,
		description,
		cameraOverlay,
		footer,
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
		scanPrompt,
		takePage,
		onPageProblem
	}: Props = $props();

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

<div class="flex w-full min-w-0 flex-col gap-4 md:gap-6 md:p-10">
	<ScanPageHeader {description} />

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
		{takePage}
		{onPageProblem}
		{cameraOverlay}
		manualPlaceholder={m.enterPostalRegistrationCode()}
		scanPromptText={scanPrompt ?? m.scanPostalRegistrationCodePrompt()}
	>
		{#snippet belowCamera()}
			<ScanHistory
				entries={history}
				activeId={flow.queryUserId}
				onSelect={(id) => (flow.queryUserId = id)}
			/>
		{/snippet}
		{#snippet result()}
			<ScanResultPanel
				{flow}
				{notFoundMessage}
				{drawerTitle}
				{drawerIcon}
				{confirmLabel}
				{onConfirm}
				{onClose}
				{children}
			/>
		{/snippet}
	</BarcodeScanner>

	{@render footer?.()}
</div>
