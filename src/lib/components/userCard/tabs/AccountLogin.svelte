<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import {
		formatAccountDate,
		type AccountActionRequest,
		type ManagedAccount
	} from './managedAccount';

	/** The login itself (name, address, password, last sign-in) and the changes to all of it. */
	interface Props {
		account: ManagedAccount;
		ask: (request: AccountActionRequest) => void;
	}

	let { account, ask }: Props = $props();
</script>

<section class="flex min-w-0 flex-col gap-2">
	<h3 class="text-lg font-bold">{m.loginInformation()}</h3>
	<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
		<dt class="text-base-content/60">{m.loginName()}</dt>
		<dd class="truncate">{account.username ?? '–'}</dd>
		<dt class="text-base-content/60">{m.email()}</dt>
		<dd class="truncate">{account.email ?? '–'}</dd>
		<dt class="text-base-content/60">{m.password()}</dt>
		<dd>{account.hasPassword === false ? m.accountNoPassword() : m.accountHasPassword()}</dd>
		<dt class="text-base-content/60">{m.accountLastSignIn()}</dt>
		<dd>{formatAccountDate(account.lastSignInAt)}</dd>
		<dt class="text-base-content/60">{m.accountCreated()}</dt>
		<dd>{formatAccountDate(account.createdAt)}</dd>
	</dl>
	<div class="mt-2 flex flex-wrap gap-2" data-tour="team.userCard.account.actions">
		<button
			class="btn btn-sm"
			onclick={() => ask({ kind: 'resetPassword', byLink: account.temporaryPasswords === false })}
		>
			<i aria-hidden="true" class="ph-duotone ph-password"></i>
			{m.accountResetPassword()}
		</button>
		<button class="btn btn-sm" onclick={() => ask({ kind: 'signOut' })}>
			<i aria-hidden="true" class="ph-duotone ph-sign-out"></i>
			{m.accountSignOutEverywhere()}
		</button>
		{#if account.isSuspended}
			<button class="btn btn-sm" onclick={() => ask({ kind: 'unsuspend' })}>
				<i aria-hidden="true" class="ph-duotone ph-lock-open"></i>
				{m.accountUnsuspend()}
			</button>
		{:else}
			<button class="btn btn-sm btn-error btn-soft" onclick={() => ask({ kind: 'suspend' })}>
				<i aria-hidden="true" class="ph-duotone ph-prohibit"></i>
				{m.accountSuspend()}
			</button>
		{/if}
	</div>
</section>
