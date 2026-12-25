<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { localeLanguageName } from '#lib/helpers/localeLanguageName';
	import { getLocale } from '#lib/paraglide/runtime';
	import Fact from '../Fact.svelte';
	import { fetchReadableAccount } from './readableColumns';

	/**
	 * What the account says beyond the person's details: the language their mails are written in,
	 * since when it exists (which helps judging a possible duplicate) and the newsletters it opted
	 * into. Read-only: only the person changes these. Nothing for a reader who may not see all of it.
	 */
	interface Props {
		userId: string;
	}

	let { userId }: Props = $props();

	const accounts = $derived(await fetchReadableAccount(userId));
	const account = $derived(accounts.at(0));
</script>

{#snippet optIn(label: string, value: boolean)}
	<li class="flex items-start gap-2 text-sm {value ? '' : 'text-base-content/60'}">
		<i
			aria-hidden="true"
			class="ph-duotone mt-0.5 {value
				? 'ph-check-circle text-success'
				: 'ph-x-circle text-base-content/40'}"
		></i>
		{label}
	</li>
{/snippet}

{#if account}
	<dl class="border-base-content/10 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t pt-3">
		<Fact
			label={m.loginName()}
			icon="at"
			value={account.preferredUsername}
			mono
			class="col-span-2"
		/>
		<Fact
			label={m.userCardMailLanguage()}
			icon="translate"
			value={localeLanguageName({ locale: account.locale, inLocale: getLocale() })}
		/>
		<Fact
			label={m.userCardAccountCreated()}
			icon="calendar-plus"
			value={account.createdAt.toLocaleDateString(getLocale(), { dateStyle: 'medium' })}
		/>
		<Fact label={m.newsletters()} icon="envelope-open" class="col-span-2">
			<ul class="flex flex-col">
				{@render optIn(m.receiveGeneralInformation(), account.wantsToReceiveGeneralInformation)}
				{@render optIn(m.receiveJoinTeamInformation(), account.wantsJoinTeamInformation)}
			</ul>
		</Fact>
	</dl>
{/if}
