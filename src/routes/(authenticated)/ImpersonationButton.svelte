<script lang="ts">
	import { logger } from '#lib/logger';
	import { m } from '#lib/paraglide/messages';
	import { stopImpersonation as stop } from '#lib/api/impersonation';

	/**
	 * Shown while impersonating someone: hovering tells whom, clicking stops the impersonation and
	 * returns to the page it was started from.
	 */
	interface Props {
		impersonatedEmail?: string | null;
		originalEmail?: string | null;
	}

	let { impersonatedEmail, originalEmail }: Props = $props();

	let isStoppingImpersonation = $state(false);
	let isHovered = $state(false);
	let buttonEl: HTMLButtonElement | null = $state(null);
	let tooltipPosition = $derived.by(() => {
		if (!buttonEl || !isHovered) return { top: 0, right: 0 };
		const rect = buttonEl.getBoundingClientRect();
		return {
			top: rect.bottom + 8,
			right: window.innerWidth - rect.right
		};
	});

	async function stopImpersonation() {
		if (isStoppingImpersonation) return;
		isStoppingImpersonation = true;
		try {
			await stop();
		} catch (error) {
			logger.error('Failed to stop impersonation', error);
		} finally {
			isStoppingImpersonation = false;
		}
	}
</script>

<!-- Unified impersonation button: shows info on hover, click to stop -->
<button
	bind:this={buttonEl}
	class="btn btn-square btn-warning"
	onclick={stopImpersonation}
	onmouseenter={() => (isHovered = true)}
	onmouseleave={() => (isHovered = false)}
	disabled={isStoppingImpersonation}
	aria-label={m.stopImpersonation()}
>
	{#if isStoppingImpersonation}
		<i aria-hidden="true" class="ph-duotone ph-spinner-gap animate-spin text-xl"></i>
	{:else if isHovered}
		<i aria-hidden="true" class="ph-duotone ph-x text-xl"></i>
	{:else}
		<i aria-hidden="true" class="ph-duotone ph-detective text-xl"></i>
	{/if}
</button>

<!-- Fixed tooltip -->
{#if isHovered}
	<div
		class="fixed z-50 rounded-box bg-neutral px-3 py-2 text-sm text-neutral-content shadow-lg"
		style="top: {tooltipPosition.top}px; right: {tooltipPosition.right}px;"
	>
		{m.youAreActingAs({
			impersonatedUser: impersonatedEmail || 'unknown',
			originalUser: originalEmail || 'unknown'
		})}
	</div>
{/if}
