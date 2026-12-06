<!--
	@component
	The guardian sheet for a minor: the guardians' names, which issue the sheet (sent in the steps
	after it: address, guide, `GuardianPostStep`). Reopened once issued, the names are edited there:
	issuing again replaces the old sheet, whose scan then completes nothing.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';
	import { isPersonName } from '#lib/helpers/personName';
	import { GUARDIAN_NAME_MAX } from '#lib/documents/guardianSheet';

	interface Props {
		conferenceId: string;
		/** The current sheet, if one was issued. */
		sheet:
			| {
					id: string;
					guardianNames: string[];
					received: boolean;
			  }
			| undefined;
		/** False while impersonating: nothing is issued. */
		recorded: boolean;
		/** The sheet was issued, or editing its names was given up. */
		onDone: () => void;
	}

	let { conferenceId, sheet, recorded, onDone }: Props = $props();

	const initial = untrack(() => sheet?.guardianNames ?? []);
	let first = $state(initial[0] ?? '');
	let second = $state(initial[1] ?? '');
	let issuing = $state(false);

	const names = $derived([first, second].map((name) => name.trim()).filter(Boolean));
	const valid = $derived(names.length > 0 && names.every((name) => isPersonName(name)));
	/** A typed name that is no name (digits, signs): marked under its field. */
	const wrong = (name: string) => name.trim() !== '' && !isPersonName(name);
	const errorId = $props.id();

	async function issue() {
		if (!valid || issuing) return;
		issuing = true;
		try {
			await client.mutate.issueGuardianSheet({
				__args: { conferenceId, guardianNames: names },
				guardianNames: true
			});
			onDone();
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		} finally {
			issuing = false;
		}
	}
</script>

<div class="flex flex-col gap-4" data-testid="guardian-sheet">
	<p>{m.guardianSheetStepIntro()}</p>
	<form
		class="flex flex-col gap-3"
		onsubmit={(event) => {
			event.preventDefault();
			void issue();
		}}
	>
		<label class="floating-label">
			<span>{m.guardianSheetGuardian({ number: 1 })}</span>
			<input
				class={['input w-full', wrong(first) && 'input-error']}
				placeholder={m.guardianSheetGuardian({ number: 1 })}
				bind:value={first}
				maxlength={GUARDIAN_NAME_MAX}
				required
				disabled={!recorded}
				aria-invalid={wrong(first)}
				aria-describedby={wrong(first) ? `${errorId}-1` : undefined}
			/>
		</label>
		{#if wrong(first)}
			<p id="{errorId}-1" class="text-error -mt-2 text-sm">{m.invalidPersonName()}</p>
		{/if}
		<label class="floating-label">
			<span>{m.guardianSheetSecondOptional()}</span>
			<input
				class={['input w-full', wrong(second) && 'input-error']}
				placeholder={m.guardianSheetSecondOptional()}
				bind:value={second}
				maxlength={GUARDIAN_NAME_MAX}
				disabled={!recorded}
				aria-invalid={wrong(second)}
				aria-describedby={wrong(second) ? `${errorId}-2` : undefined}
			/>
		</label>
		{#if wrong(second)}
			<p id="{errorId}-2" class="text-error -mt-2 text-sm">{m.invalidPersonName()}</p>
		{/if}
		<p class="text-base-content/70 text-sm">{m.guardianSheetNamesHint()}</p>
		<div class="flex justify-end gap-2">
			{#if sheet}
				<button type="button" class="btn btn-ghost" onclick={onDone}>
					{m.cancel()}
				</button>
			{/if}
			<button type="submit" class="btn btn-primary" disabled={!valid || issuing || !recorded}>
				{#if issuing}
					<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
				{:else}
					<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
				{/if}
				{m.guardianSheetIssue()}
			</button>
		</div>
	</form>
	{#if !recorded}
		<p role="status" class="alert alert-info alert-soft">{m.documentImpersonatingNoSign()}</p>
	{/if}
</div>
