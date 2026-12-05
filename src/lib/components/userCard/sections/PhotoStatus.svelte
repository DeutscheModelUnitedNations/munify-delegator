<script lang="ts">
	import type { MediaconsentstatusEnum } from '#lib/api/rumbleClient/client';
	import type { StatusChange } from '../tabs/participantStatus';
	import { m } from '#lib/paraglide/messages';
	import StateMenu from '../ui/StateMenu.svelte';
	import { mediaConsentOptions } from './formalityOptions';

	/** What the person's media consent allows: set by their signature, changed here by hand. */
	interface Props {
		status: { mediaConsentStatus: MediaconsentstatusEnum };
		change: (input: StatusChange) => Promise<void>;
	}

	let { status, change }: Props = $props();

	let pending = $state(false);

	async function select(mediaConsentStatus: MediaconsentstatusEnum) {
		pending = true;
		try {
			await change({ mediaConsentStatus });
		} finally {
			pending = false;
		}
	}
</script>

<StateMenu
	name={m.mediaConsentStatus()}
	active={status.mediaConsentStatus}
	options={mediaConsentOptions()}
	disabled={pending}
	onSelect={select}
/>
