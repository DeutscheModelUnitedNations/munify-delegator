<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import CopyValue from '../CopyValue.svelte';
	import AccountActionDialog from './AccountActionDialog.svelte';
	import AccountFactors from './AccountFactors.svelte';
	import AccountLogin from './AccountLogin.svelte';
	import AccountSignIns from './AccountSignIns.svelte';
	import {
		fetchManagedAccount,
		formatAccountDate,
		type AccountActionRequest
	} from './managedAccount';

	/**
	 * The person's login at the identity provider, for participant care: password, second factors,
	 * linked logins, suspension and recent sign-ins, with the changes the team may make. Each change
	 * asks for a reason, is logged (history tab) and mailed to the person.
	 */
	interface Props {
		userId: string;
		conferenceId: string;
	}

	let { userId, conferenceId }: Props = $props();

	let revision = $state(0);
	const account = $derived(await fetchManagedAccount({ userId, conferenceId, revision }));

	let pending = $state<AccountActionRequest | null>(null);
	/** The temporary password of the reset just made, shown until the card moves on. */
	let temporaryPassword = $state<string | null>(null);

	const ask = (request: AccountActionRequest) => (pending = request);

	function done(password: string | null | undefined) {
		temporaryPassword = password ?? null;
		pending = null;
		revision++;
	}
</script>

{#if !account.configured}
	<div class="alert alert-info" role="status">
		<i aria-hidden="true" class="ph-duotone ph-info"></i>
		<span>{m.accountManagementNotConfigured()}</span>
	</div>
{:else}
	<div class="flex flex-col gap-6" data-tour="team.userCard.account">
		{#if temporaryPassword}
			<div class="alert alert-success flex-col items-start" role="status">
				<span class="font-bold">{m.accountTemporaryPasswordTitle()}</span>
				<span>{m.accountTemporaryPasswordText()}</span>
				<CopyValue value={temporaryPassword} mono label={m.accountTemporaryPasswordTitle()} />
			</div>
		{/if}

		{#if account.isSuspended}
			<div class="alert alert-warning" role="status">
				<i aria-hidden="true" class="ph-duotone ph-prohibit"></i>
				<span>{m.accountIsSuspended()}</span>
			</div>
		{/if}

		<div
			class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(24rem,(100%-3rem)/2)),1fr))] items-start gap-x-12 gap-y-6"
		>
			<AccountLogin {account} {ask} />

			<AccountFactors
				factors={account.factors ?? []}
				identities={account.identities ?? []}
				ssoIdentities={account.ssoIdentities ?? []}
				{ask}
			/>
		</div>

		<AccountSignIns signIns={account.signIns ?? []} />
	</div>
{/if}

{#if pending}
	<AccountActionDialog
		request={pending}
		{userId}
		{conferenceId}
		onDone={done}
		onClose={() => (pending = null)}
	/>
{/if}
