<script lang="ts" generics="S">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import Kbd from '#lib/components/Kbd.svelte';
	import { openUserCard } from '#lib/components/userCard/userCardState.svelte.js';
	import type { ScannedUserData, ScannedUserFlow } from './scannedUserFlow.svelte';

	interface Props {
		flow: ScannedUserFlow<S>;
		/** Shown when the scanned code matches nobody */
		notFoundMessage: string;
		drawerTitle: string;
		drawerIcon: string;
		/** Label of the primary button, also bound to alt+a */
		confirmLabel: string;
		onConfirm: () => void;
		/** Closes the result; bound to Esc */
		onClose: () => void;
		/** Body for the scanned person */
		children: Snippet<[user: NonNullable<ScannedUserData<S>['user']>, status: S | null]>;
		/** Whether to say where the person will appear before anybody was scanned */
		placeholder?: boolean;
		/** Keeps the buttons at the bottom of what scrolls (a sheet on a phone) */
		stickyActions?: boolean;
	}

	let {
		flow,
		notFoundMessage,
		drawerTitle,
		drawerIcon,
		confirmLabel,
		onConfirm,
		onClose,
		children,
		placeholder = true,
		stickyActions = false
	}: Props = $props();

	const current = $derived(flow.drawerOpen ? flow.current : undefined);
</script>

{#if current?.user}
	<section
		class="flow-root min-w-0 rounded-box bg-base-200/60 p-2 md:p-6 [&>:not(header)]:mb-2 md:[&>:not(header)]:mb-4"
		aria-label={drawerTitle}
	>
		<header class="float-right mb-2 ml-3 flex gap-2">
			<div class="contents">
				<button
					class="btn btn-soft btn-sm"
					onclick={() => {
						if (flow.queryUserId) openUserCard(flow.queryUserId);
					}}
					aria-label={m.details()}
				>
					<i aria-hidden="true" class="ph-duotone ph-identification-card"></i>
				</button>
				<button
					type="button"
					class="btn btn-square btn-ghost btn-sm"
					onclick={() => onClose()}
					aria-label={m.close()}
				>
					<i aria-hidden="true" class="ph-duotone ph-x text-lg"></i>
				</button>
			</div>
		</header>

		{@render children(current.user, current.status)}

		<footer
			class="mb-0! flex flex-wrap gap-2 pt-2 {stickyActions
				? 'bg-base-100 sticky bottom-0 -mx-2 px-2 pb-2'
				: ''}"
		>
			<button class="btn flex-1 btn-primary" onclick={onConfirm} disabled={flow.busy}>
				<i aria-hidden="true" class="ph-duotone ph-check"></i>
				{confirmLabel}
				<Kbd hotkey="alt+a" />
			</button>
			<button class="btn btn-error" onclick={onClose}>
				<i aria-hidden="true" class="ph-duotone ph-x"></i>
				{m.close()}
				<Kbd hotkey="Esc" />
			</button>
		</footer>
	</section>
{:else if (flow.queryUserId && (flow.loading || !flow.data?.user)) || placeholder}
	<!-- Nothing to show yet: loading, not found, or waiting for the first scan -->
	<div
		class="flex flex-col items-center justify-center gap-3 p-6 text-center {placeholder
			? 'min-h-64'
			: ''}"
	>
		{#if flow.queryUserId && flow.loading}
			<span class="loading loading-md loading-spinner"></span>
			<span class="font-mono text-sm text-base-content/70">{flow.queryUserId}</span>
		{:else if flow.queryUserId && !flow.data?.user}
			<i aria-hidden="true" class="ph-duotone ph-warning text-3xl text-warning"></i>
			<p class="text-base-content/80">{notFoundMessage}</p>
			<button class="btn btn-ghost btn-sm" onclick={onClose}>{m.close()}</button>
		{:else}
			<i aria-hidden="true" class="ph-duotone {drawerIcon} text-4xl text-base-content/30"></i>
			<p class="text-sm text-base-content/60">{m.scanResultPlaceholder()}</p>
		{/if}
	</div>
{/if}
