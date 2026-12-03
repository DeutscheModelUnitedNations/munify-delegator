<!--
	@component
	A team member's functions in one committee, in the team table: a switch for chairing it and one
	for advising its delegates, each saving on its own.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import FunctionToggle from './FunctionToggle.svelte';
	import { heldFunctionId } from './heldFunction';
	import type { HeldFunction } from './teamMemberRows';

	interface Props {
		teamMemberId: string;
		committee: { id: string; abbreviation: string };
		functions: readonly HeldFunction[];
	}

	let { teamMemberId, committee, functions }: Props = $props();

	const kinds = $derived([
		{ kind: 'CHAIR' as const, text: m.teamFunctionChair(), long: m.chatInboxChairs() },
		{
			kind: 'CONSULTANT' as const,
			text: m.teamFunctionConsultant(),
			long: m.chatInboxConsultants()
		}
	]);
</script>

<div class="flex items-center gap-3" data-testid="committee-functions-{committee.abbreviation}">
	{#each kinds as { kind, text, long } (kind)}
		<label class="flex cursor-pointer items-center gap-1.5 text-xs">
			<FunctionToggle
				compact
				{teamMemberId}
				{kind}
				committeeId={committee.id}
				heldId={heldFunctionId({ functions, kind, committeeId: committee.id })}
				label={`${long} · ${committee.abbreviation}`}
			/>
			<span aria-hidden="true">{text}</span>
		</label>
	{/each}
</div>
