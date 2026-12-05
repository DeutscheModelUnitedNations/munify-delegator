<!--
	@component
	Until when the documents are to be done (the conference's postal deadline, which a minor's
	guardian sheet must arrive by); nothing for no deadline.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import DeadlineFigure from '#lib/components/DeadlineFigure.svelte';

	interface Props {
		deadline: Date | null;
		/** The conference's time zone, which the deadline's day is read in. */
		timezone: string;
	}

	let { deadline, timezone }: Props = $props();
</script>

{#if deadline}
	<dl class="grid gap-3 sm:grid-cols-3">
		<DeadlineFigure label={m.postalInfoDeadline()} {deadline} {timezone} testId="postal-deadline" />
	</dl>
{/if}
