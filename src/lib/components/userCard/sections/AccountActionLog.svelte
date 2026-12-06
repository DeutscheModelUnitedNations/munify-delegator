<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { accountActionKindLabel } from '../tabs/managedAccount';

	/**
	 * In the history tab, for whoever may manage the person's login: what the team changed on it
	 * from this conference, by whom and why.
	 */
	interface Props {
		userId: string;
		conferenceId: string;
	}

	let { userId, conferenceId }: Props = $props();

	const actions = $derived(
		await client.liveQuery.accountActions({
			__args: {
				where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } },
				orderBy: { createdAt: 'desc' }
			},
			kind: true,
			detail: true,
			complete: true,
			reason: true,
			createdAt: true,
			actor: { givenName: true, familyName: true }
		})
	);
</script>

<section class="flex min-w-0 flex-col gap-2">
	<h3 class="text-lg font-bold">{m.accountChanges()}</h3>
	{#if actions.length === 0}
		<p class="text-base-content/60 text-sm">{m.accountNoChanges()}</p>
	{:else}
		<ul class="divide-base-200 divide-y text-sm">
			{#each actions as action (action.id)}
				<li class="flex flex-col gap-0.5 py-2">
					<div class="flex flex-wrap items-baseline gap-x-2">
						<span class="font-semibold">{accountActionKindLabel(action)}</span>
						{#if action.detail && action.kind !== 'SIGNED_OUT'}
							<span class="text-base-content/70">{action.detail}</span>
						{/if}
						{#if !action.complete}
							<span class="badge badge-warning badge-sm">{m.accountActionIncomplete()}</span>
						{/if}
					</div>
					<div class="text-base-content/60 text-xs">
						{action.createdAt.toLocaleString(getLocale(), {
							dateStyle: 'medium',
							timeStyle: 'short'
						})}
						· {action.actor
							? `${action.actor.givenName} ${action.actor.familyName}`
							: m.accountChangeActorGone()}
					</div>
					<div class="text-base-content/80 whitespace-pre-line">{action.reason}</div>
				</li>
			{/each}
		</ul>
	{/if}
</section>
