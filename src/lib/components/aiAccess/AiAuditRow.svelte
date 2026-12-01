<script lang="ts">
	import { auditOutcomeBadge, formatAuditArguments } from './auditEntry';
	import type { McpcalloutcomeEnum } from '#lib/api/rumbleClient/client';

	/** One logged assistant call: when, who or where (`who`), which tool, how it ended, with what. */
	interface Props {
		time: string;
		who: string;
		tool: string;
		outcome: McpcalloutcomeEnum;
		message: string | null | undefined;
		args: unknown;
	}

	let { time, who, tool, outcome, message, args }: Props = $props();

	const badge = $derived(auditOutcomeBadge(outcome));
	const details = $derived(formatAuditArguments(args));
</script>

<tr>
	<td class="whitespace-nowrap">{time}</td>
	<td class="whitespace-nowrap">{who}</td>
	<td class="font-mono text-xs">{tool}</td>
	<td><span class="badge badge-sm {badge.class}">{badge.label()}</span></td>
	<td class="max-w-md">
		{#if message}
			<p class="text-xs">{message}</p>
		{/if}
		<p class="truncate font-mono text-xs opacity-60" title={details}>{details}</p>
	</td>
</tr>
