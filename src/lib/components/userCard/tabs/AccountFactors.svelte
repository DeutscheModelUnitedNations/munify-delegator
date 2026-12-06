<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import {
		factorText,
		formatAccountDate,
		type AccountActionRequest,
		type ManagedAccountFactor
	} from './managedAccount';

	/** The login's second factors and linked logins, each with its way to remove it. */
	interface Props {
		factors: readonly ManagedAccountFactor[];
		identities: readonly string[];
		ssoIdentities: readonly string[];
		ask: (request: AccountActionRequest) => void;
	}

	let { factors, identities, ssoIdentities, ask }: Props = $props();
</script>

<section class="flex min-w-0 flex-col gap-2" data-tour="team.userCard.account.factors">
	<h3 class="text-lg font-bold">{m.accountSecondFactors()}</h3>
	{#if factors.length === 0}
		<p class="text-base-content/60 text-sm">{m.accountNoSecondFactors()}</p>
	{:else}
		<ul class="divide-base-200 divide-y text-sm">
			{#each factors as factor (factor.id)}
				<li class="flex items-center gap-2 py-2">
					<div class="min-w-0 flex-1">
						<div class="truncate">{factorText(factor)}</div>
						<div class="text-base-content/60 text-xs">
							{m.accountFactorAdded({ date: formatAccountDate(factor.createdAt) })}
							{#if typeof factor.remainingCodes === 'number'}
								· {m.accountRemainingCodes({ count: factor.remainingCodes })}
							{/if}
						</div>
					</div>
					<button
						class="btn btn-ghost btn-sm btn-square"
						aria-label="{m.accountRemoveFactor()}: {factorText(factor)}"
						title={m.accountRemoveFactor()}
						onclick={() =>
							ask({ kind: 'removeFactor', factorId: factor.id, label: factorText(factor) })}
					>
						<i aria-hidden="true" class="ph-duotone ph-trash"></i>
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if identities.length || ssoIdentities.length}
		<h3 class="mt-4 text-lg font-bold">{m.ssoIdentities()}</h3>
		<ul class="divide-base-200 divide-y text-sm">
			{#each identities as target (target)}
				<li class="flex items-center gap-2 py-2">
					<span class="flex-1 capitalize">{target}</span>
					<button
						class="btn btn-ghost btn-sm btn-square"
						aria-label="{m.accountUnlinkIdentity()}: {target}"
						title={m.accountUnlinkIdentity()}
						onclick={() => ask({ kind: 'unlinkIdentity', target })}
					>
						<i aria-hidden="true" class="ph-duotone ph-link-break"></i>
					</button>
				</li>
			{/each}
			{#each ssoIdentities as issuer (issuer)}
				<li class="py-2">{issuer}</li>
			{/each}
		</ul>
	{/if}
</section>
