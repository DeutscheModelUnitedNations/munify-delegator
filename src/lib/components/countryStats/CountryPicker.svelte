<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import { countryOptions } from '#lib/countryStats/comparison';
	import OptionSelect from './OptionSelect.svelte';

	interface Props {
		label: string;
		value: string;
		onchange: (alpha3Code: string) => void;
		/** A country not to offer, usually the one compared with */
		exclude?: string;
	}

	let { label, value, onchange, exclude }: Props = $props();

	const options = $derived(
		countryOptions(getLocale())
			.filter(({ alpha3Code }) => alpha3Code !== exclude)
			.map(({ alpha3Code, name }) => ({ value: alpha3Code, label: name }))
	);
</script>

<OptionSelect {label} {value} {options} {onchange} />
