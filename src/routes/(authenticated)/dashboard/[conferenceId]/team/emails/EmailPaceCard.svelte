<script lang="ts">
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import { MAX_EMAILS_PER_SECOND, parseEmailsPerSecond } from '#lib/schemata/emailsPerSecond';

	/** How many mails per second the sweeps send at most; saved when the field is left. */
	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const conference = $derived(
		await client.subscribe.conference({ __args: { id: conferenceId }, emailsPerSecond: true })
	);
	const storedText = $derived(String(conference.emailsPerSecond ?? ''));

	/** What the team typed; follows the stored value until they type something of their own. */
	let typed = $state<string>();
	const shown = $derived(typed ?? storedText);
	const invalid = $derived(typed !== undefined && parseEmailsPerSecond(typed) === undefined);

	/** The field follows the stored value again once that has caught up with what was typed. */
	function followStored() {
		if (typed === storedText) typed = undefined;
	}

	// not while typing: a save arrives here a moment later, when the field may hold the next entry
	$effect(() => {
		void storedText;
		untrack(followStored);
	});

	/**
	 * Leaving the field (or Enter) saves a valid entry. Not compared with the stored value: that
	 * arrives a moment after a save, and until then an entry could look saved that is not.
	 */
	async function save() {
		if (typed === undefined) return;
		const after = parseEmailsPerSecond(typed);
		if (after === undefined) return;
		typed = after === null ? '' : String(after);
		const promise = Promise.resolve(
			client.mutate.setConferenceEmailsPerSecond({
				__args: { conferenceId, emailsPerSecond: after }
			})
		);
		toast.promise(promise, genericPromiseToastMessages);
		await promise.catch(() => undefined);
	}
</script>

<div
	class="flex flex-col gap-2 border-l-4 border-transparent py-1 pl-3"
	data-tour="team.emails.pace"
>
	<div class="flex items-center gap-2">
		<i aria-hidden="true" class="ph-duotone ph-gauge text-primary"></i>
		<span class="font-semibold">{m.emailsPerSecondTitle()}</span>
	</div>
	<p class="text-base-content/70 text-sm">{m.emailsPerSecondDescription()}</p>
	<label class="input input-sm w-full" class:input-error={invalid}>
		<input
			type="number"
			min="1"
			max={MAX_EMAILS_PER_SECOND}
			step="1"
			placeholder={m.emailsPerSecondUnlimited()}
			aria-label={m.emailsPerSecondLabel()}
			value={shown}
			aria-invalid={invalid}
			oninput={(event) => (typed = event.currentTarget.value)}
			onchange={save}
			onblur={followStored}
		/>
		<span class="label">{m.emailsPerSecondUnit()}</span>
	</label>
	{#if invalid}
		<p class="text-error text-sm" role="alert">
			{m.emailsPerSecondRange({ max: MAX_EMAILS_PER_SECOND })}
		</p>
	{/if}
</div>
