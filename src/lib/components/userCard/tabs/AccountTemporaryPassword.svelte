<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import CopyValue from '../CopyValue.svelte';

	/**
	 * The temporary password of a reset just made, shown once; a warning where it was not mailed or
	 * the provider could not make it expire (then it stays valid until the reset is done again).
	 */
	interface Props {
		password: string;
		mailed: boolean;
		expires: boolean;
	}

	let { password, mailed, expires }: Props = $props();
</script>

<div
	class={['alert flex-col items-start', mailed && expires ? 'alert-success' : 'alert-warning']}
	role="status"
>
	<span class="font-bold">{m.accountTemporaryPasswordTitle()}</span>
	<span>
		{mailed ? m.accountTemporaryPasswordMailed() : m.accountTemporaryPasswordNotMailed()}
		{expires ? m.accountTemporaryPasswordText() : m.accountTemporaryPasswordNotExpired()}
	</span>
	<CopyValue value={password} mono label={m.accountTemporaryPasswordTitle()} />
</div>
