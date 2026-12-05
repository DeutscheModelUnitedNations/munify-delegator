<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import AccountActionDialog from './AccountActionDialog.svelte';
	import AccountFactors from './AccountFactors.svelte';
	import AccountLogin from './AccountLogin.svelte';
	import AccountSignIns from './AccountSignIns.svelte';
	import AccountTemporaryPassword from './AccountTemporaryPassword.svelte';
	import { fetchManagedAccount, type AccountActionRequest } from './managedAccount';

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
	let reset = $state<{ password: string; mailed: boolean; expires: boolean } | null>(null);

	const ask = (request: AccountActionRequest) => (pending = request);

	function done({
		request,
		temporaryPassword,
		mailSent,
		complete
	}: {
		request: AccountActionRequest;
		temporaryPassword: string | null | undefined;
		mailSent: boolean;
		complete: boolean;
	}) {
		reset = temporaryPassword
			? { password: temporaryPassword, mailed: mailSent, expires: complete }
			: null;
		// A change finished after its dialog was closed leaves a newer one open
		if (pending === request) pending = null;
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
		{#if reset}
			<AccountTemporaryPassword {...reset} />
		{/if}

		{#if account.isSuspended}
			<div class="alert alert-warning" role="status">
				<i aria-hidden="true" class="ph-duotone ph-prohibit"></i>
				<span>{m.accountIsSuspended()}</span>
			</div>
		{/if}

		<div class="grid grid-cols-1 items-start gap-x-12 gap-y-6 xl:grid-cols-2">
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
