<script lang="ts">
	import { locales, type Locale } from '#lib/paraglide/runtime';

	/** A pick of the app's languages, each in its own name, for documents written in one. */
	interface Props {
		value: Locale;
		label: string;
	}

	let { value = $bindable(), label }: Props = $props();

	const LANGUAGE_NAMES: Record<Locale, string> = { de: 'Deutsch', en: 'English' };
</script>

<label class="flex flex-col gap-1">
	<span class="text-sm font-medium">{label}</span>
	<select class="select select-bordered w-full max-w-xs" bind:value>
		{#each locales as option (option)}
			<option value={option}>{LANGUAGE_NAMES[option]}</option>
		{/each}
	</select>
</label>
