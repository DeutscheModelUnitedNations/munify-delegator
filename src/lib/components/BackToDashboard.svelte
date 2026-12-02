<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';

	/**
	 * The way back from a participant page to the conference's dashboard; first thing on every one.
	 * Hidden beside the conference's side navigation, whose overview entry already is that way: by
	 * CSS (`ConferenceShell` marks the menu), since a page must not wait for whether the caller is
	 * on the team - see the note on `pageKey` there.
	 */
	let { conferenceId }: { conferenceId: string } = $props();
</script>

<a
	href={resolve(`dashboard/${conferenceId}`)}
	class="btn btn-ghost btn-sm gap-2 self-start group-has-[[data-conference-menu]]/conference:hidden"
>
	<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
	{m.backToDashboard()}
</a>
