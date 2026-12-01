<script lang="ts">
	import { fly } from 'svelte/transition';
	import { m } from '#lib/paraglide/messages';
	import { cycleTheme, themeChoice } from '#lib/state/theme.svelte.js';
	import type { ThemeChoice } from '#lib/helpers/theme';

	const names: Record<ThemeChoice, () => string> = {
		system: m.a11yThemeSystem,
		light: m.a11yThemeLight,
		dark: m.a11yThemeDark
	};
	const icons: Record<ThemeChoice, string> = {
		system: 'ph-desktop',
		light: 'ph-sun',
		dark: 'ph-moon'
	};
</script>

<!-- Says what is set now; a press moves on to the next of system, light and dark -->
<button
	type="button"
	class="btn btn-sm btn-square relative overflow-hidden"
	aria-label="{m.a11yTheme()}: {names[themeChoice()]()}"
	title="{m.a11yTheme()}: {names[themeChoice()]()}"
	onclick={cycleTheme}
>
	{#key themeChoice()}
		<span
			class="absolute inset-0 flex items-center justify-center"
			in:fly={{ x: -20 }}
			out:fly={{ x: 20 }}
		>
			<i aria-hidden="true" class="ph-duotone {icons[themeChoice()]}"></i>
		</span>
	{/key}
</button>
