<!--
	@component
	A toolbar dropdown of things to insert at the cursor (fields, placeholders, links).
-->
<script lang="ts" generics="K extends string">
	interface Props {
		label: string;
		/** Phosphor icon name, without `ph-`. */
		icon: string;
		/** Show the label beside the icon, not just to screen readers. */
		showLabel?: boolean;
		items: readonly { key: K; label: string; icon?: string }[];
		onPick: (key: K) => void;
		tourAnchor?: string;
		widthClass?: string;
	}

	let {
		label,
		icon,
		showLabel = false,
		items,
		onPick,
		tourAnchor,
		widthClass = 'w-56'
	}: Props = $props();
</script>

<li>
	<details class="dropdown">
		<summary aria-label={label} data-tour={tourAnchor}>
			<i class="ph-duotone ph-{icon}" aria-hidden="true"></i>
			{#if showLabel}{label}{/if}
		</summary>
		<ul class={['dropdown-content menu bg-base-100 rounded-box z-20 p-2 shadow', widthClass]}>
			{#each items as item (item.key)}
				<li>
					<button type="button" onclick={() => onPick(item.key)}>
						{#if item.icon}<i class="ph-duotone ph-{item.icon}" aria-hidden="true"></i>{/if}
						{item.label}
					</button>
				</li>
			{/each}
		</ul>
	</details>
</li>
