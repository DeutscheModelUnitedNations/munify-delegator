<!--
	@component
	A button of a widget card: a link (or an action) for the participant the card is for; for the
	team, which sees the card as the participant does, the same button shown without working, since
	it leads to the participant's own pages.
-->
<script lang="ts">
	interface Props {
		label: string;
		icon: string;
		/** Where it leads, for the participant */
		href?: string;
		/** What it does instead of leading somewhere */
		onclick?: () => void;
		/** The card's main button */
		primary?: boolean;
		/** Whether it works: only for the participant the card is for */
		live: boolean;
		busy?: boolean;
	}

	let { label, icon, href, onclick, primary = false, live, busy = false }: Props = $props();

	const look = $derived(['btn btn-sm', primary ? 'btn-primary' : 'btn-ghost text-primary']);
</script>

{#if !live}
	<span class={[look, 'btn-disabled pointer-events-none']} aria-disabled="true">
		<i aria-hidden="true" class="ph-duotone ph-{icon}"></i>
		{label}
	</span>
{:else if href}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass resolve()d paths or external links -->
	<a class={look} {href}>
		<i aria-hidden="true" class="ph-duotone ph-{icon}"></i>
		{label}
	</a>
{:else}
	<button type="button" class={look} {onclick} disabled={busy}>
		<i aria-hidden="true" class="ph-duotone ph-{icon}"></i>
		{label}
	</button>
{/if}
