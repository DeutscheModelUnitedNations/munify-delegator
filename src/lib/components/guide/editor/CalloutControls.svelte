<script lang="ts">
	import IconPicker from '#lib/components/IconPicker.svelte';
	import { m } from '#lib/paraglide/messages';
	import { CALLOUT_COLORS } from '#lib/guide/blocks';
	import DropdownMenu from '#lib/components/DropdownMenu.svelte';

	/** The toolbar's icon picker and colour menu for the callout around the cursor. */
	interface Props {
		icon: string;
		color: (typeof CALLOUT_COLORS)[number];
		onChange: (attrs: { icon?: string; color?: string }) => void;
	}

	let { icon, color, onChange }: Props = $props();

	const LABELS: Record<(typeof CALLOUT_COLORS)[number], () => string> = {
		info: m.guideCalloutColorInfo,
		success: m.guideCalloutColorSuccess,
		warning: m.guideCalloutColorWarning,
		error: m.guideCalloutColorError,
		neutral: m.guideCalloutColorNeutral
	};
</script>

<li class="md:tooltip" data-tip={m.guideEditorCalloutIcon()}>
	<IconPicker value={icon} triggerClass="" onchange={(picked) => onChange({ icon: picked })} />
</li>
<li>
	<DropdownMenu label={m.guideEditorCalloutColor()} triggerClass="" menuClass="w-48" alignStart>
		{#snippet trigger()}
			<i class="ph-duotone ph-palette" aria-hidden="true"></i>
			<span class="sr-only">{m.guideEditorCalloutColor()}</span>
		{/snippet}
		{#each CALLOUT_COLORS as option (option)}
			<li>
				<button
					type="button"
					aria-pressed={color === option}
					onclick={() => onChange({ color: option })}
				>
					<span
						class="guide-callout-swatch"
						style:background="var(--color-{option === 'neutral' ? 'base-300' : option})"
						aria-hidden="true"
					></span>
					{LABELS[option]()}
				</button>
			</li>
		{/each}
	</DropdownMenu>
</li>
