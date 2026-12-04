<script lang="ts">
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
		await client.liveQuery.conference({ __args: { id: conferenceId }, emailsPerSecond: true })
	);
	const stored = $derived(conference.emailsPerSecond ?? null);
	const storedText = $derived(stored === null ? '' : String(stored));

	/** What the team typed; follows the stored value until they type something of their own. */
	let typed = $state<string>();
	const shown = $derived(typed ?? storedText);
	const invalid = $derived(typed !== undefined && parseEmailsPerSecond(typed) === undefined);

	// a save (or another team member's) starts the field over from the stored value
	$effect(() => {
		void storedText;
		typed = undefined;
	});

	/** Leaving the field (or Enter) saves a valid entry that differs from what is stored. */
	async function save() {
		if (typed === undefined) return;
		const after = parseEmailsPerSecond(typed);
		if (after === undefined) return;
		if (after === stored) {
			typed = undefined;
			return;
		}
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
		/>
		<span class="label">{m.emailsPerSecondUnit()}</span>
	</label>
	{#if invalid}
		<p class="text-error text-sm" role="alert">
			{m.emailsPerSecondRange({ max: MAX_EMAILS_PER_SECOND })}
		</p>
	{/if}
</div>
