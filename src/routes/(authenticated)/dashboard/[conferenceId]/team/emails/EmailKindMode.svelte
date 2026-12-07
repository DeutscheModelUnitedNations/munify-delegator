<!--
	@component
	Whether a mail goes out by itself: its switch, or a badge for the kinds without one.
-->
<script lang="ts">
	import type { EmailkindEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import {
		hasNoSwitch,
		isAlwaysAutomatic,
		isSentOnNewFunction,
		isSentOnSubmission
	} from '#lib/helpers/emailKinds';

	interface Props {
		kind: EmailkindEnum;
		title: string;
		enabled: boolean;
		/** The switch is on its way to the server. */
		saving: boolean;
		ontoggle: (on: boolean) => void;
	}

	let { kind, title, enabled, saving, ontoggle }: Props = $props();

	/**
	 * Why a kind has no switch: decided per announcement, sent on submission, on a new function and by
	 * hand, or by hand.
	 */
	const noSwitchBadge = $derived.by(() => {
		if (!hasNoSwitch(kind)) return undefined;
		if (isAlwaysAutomatic(kind)) return m.emailKindAlwaysAutomaticBadge();
		if (isSentOnSubmission(kind)) return m.emailKindSentOnSubmissionBadge();
		if (isSentOnNewFunction(kind)) return m.emailKindSentOnNewFunctionBadge();
		return m.emailKindAlwaysSentBadge();
	});
</script>

{#if noSwitchBadge}
	<span class="badge badge-neutral badge-soft badge-sm h-auto py-0.5 text-left">
		{noSwitchBadge}
	</span>
{:else}
	<label class="flex cursor-pointer items-center gap-2 text-sm">
		<input
			type="checkbox"
			class="toggle toggle-success toggle-sm"
			checked={enabled}
			disabled={saving}
			aria-label={m.emailSendAutomaticallyOf({ title })}
			onchange={(event) => {
				// The switch shows what the page holds: a question left unanswered leaves it as it was.
				const on = event.currentTarget.checked;
				event.currentTarget.checked = enabled;
				ontoggle(on);
			}}
		/>
		<span class={enabled ? 'text-success font-medium' : 'text-base-content/60'}>
			{enabled ? m.emailModeAutomatic() : m.emailModeManual()}
		</span>
	</label>
{/if}
