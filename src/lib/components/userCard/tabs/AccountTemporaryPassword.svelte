<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import CopyValue from '../CopyValue.svelte';

	/** The temporary password of a reset just made, shown once; a warning where it was not mailed. */
	interface Props {
		password: string;
		mailed: boolean;
	}

	let { password, mailed }: Props = $props();
</script>

<div
	class={['alert flex-col items-start', mailed ? 'alert-success' : 'alert-warning']}
	role="status"
>
	<span class="font-bold">{m.accountTemporaryPasswordTitle()}</span>
	<span>
		{mailed ? m.accountTemporaryPasswordMailed() : m.accountTemporaryPasswordNotMailed()}
		{m.accountTemporaryPasswordText()}
	</span>
	<CopyValue value={password} mono label={m.accountTemporaryPasswordTitle()} />
</div>
