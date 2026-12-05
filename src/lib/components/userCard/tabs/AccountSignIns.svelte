<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { formatAccountDate, signInEventLabel, type ManagedAccountSignIn } from './managedAccount';

	/** The login's recent sign-in attempts: time, kind, result, browser and system. */
	interface Props {
		signIns: readonly ManagedAccountSignIn[];
	}

	let { signIns }: Props = $props();
</script>

<section class="flex min-w-0 flex-col gap-2" data-tour="team.userCard.account.signIns">
	<h3 class="text-lg font-bold">{m.accountSignIns()}</h3>
	{#if signIns.length === 0}
		<p class="text-base-content/60 text-sm">{m.accountNoSignIns()}</p>
	{:else}
		<div class="overflow-x-auto">
			<table class="table-sm table">
				<thead>
					<tr>
						<th>{m.accountSignInTime()}</th>
						<th>{m.accountSignInEvent()}</th>
						<th>{m.accountSignInResult()}</th>
						<th>{m.accountSignInDevice()}</th>
					</tr>
				</thead>
				<tbody>
					{#each signIns as signIn (signIn.id)}
						<tr>
							<td class="whitespace-nowrap">{formatAccountDate(signIn.at)}</td>
							<td>{signInEventLabel(signIn.key)}</td>
							<td>
								<span class="badge badge-sm {signIn.success ? 'badge-success' : 'badge-error'}">
									{signIn.success ? m.accountSignInSucceeded() : m.accountSignInFailed()}
								</span>
							</td>
							<td>{signIn.device ?? '–'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
