<!--
	@component
	The PIN that ends kiosk mode on a device: digits only, hidden, large enough for a tablet.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	let { value = $bindable(''), testId }: { value?: string; testId: string } = $props();
</script>

<label class="floating-label">
	<span>{m.kioskPin()}</span>
	<input
		class="input input-lg w-full tracking-widest"
		type="password"
		inputmode="numeric"
		autocomplete="off"
		maxlength="6"
		placeholder={m.kioskPin()}
		bind:value
		data-testid={testId}
	/>
</label>
