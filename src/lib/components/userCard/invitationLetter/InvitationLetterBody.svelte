<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import type { Locale } from '#lib/paraglide/runtime';
	import {
		LETTER_PLACEHOLDERS,
		type LetterPlaceholder
	} from '#lib/helpers/invitationLetterPlaceholders';
	import type { LetterKind } from '#lib/helpers/letterKinds';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import type { LetterBodies } from './letterBodies.svelte';

	/**
	 * The text after the people table of the chosen kind and language: edited for this letter,
	 * saved as the conference's template, or put back to the generated text. The placeholders sit
	 * beside it on a wide screen.
	 */
	interface Props {
		conferenceId: string;
		kind: LetterKind;
		locale: Locale;
		bodies: LetterBodies;
	}

	let { conferenceId, kind, locale, bodies }: Props = $props();

	const id = $props.id();
	let saving = $state(false);

	const key = $derived({ kind, locale });
	const status = $derived(
		bodies.edited(key)
			? m.invitationLetterEdited()
			: bodies.template(key) !== null
				? m.invitationLetterUsesTemplate()
				: m.invitationLetterUsesGenerated()
	);

	const hints: Record<LetterPlaceholder, () => string> = {
		conference: m.invitationLetterPlaceholderConference,
		longTitle: m.invitationLetterPlaceholderLongTitle,
		place: m.invitationLetterPlaceholderPlace,
		start: m.invitationLetterPlaceholderStart,
		end: m.invitationLetterPlaceholderEnd,
		participants: m.invitationLetterPlaceholderParticipants,
		minAge: m.invitationLetterPlaceholderMinAge,
		maxAge: m.invitationLetterPlaceholderMaxAge,
		committees: m.invitationLetterPlaceholderCommittees,
		roles: m.invitationLetterPlaceholderRoles,
		website: m.invitationLetterPlaceholderWebsite,
		organisation: m.invitationLetterPlaceholderOrganisation
	};

	/** Stores `body` as the template of this kind in this language; `null` deletes it. */
	const storeTemplate = async (body: string | null) => {
		saving = true;
		const stored = { kind, locale };
		try {
			const promise = Promise.resolve(
				client.mutate.setInvitationLetterTemplate({ __args: { conferenceId, ...stored, body } })
			);
			toast.promise(promise, genericPromiseToastMessages);
			await promise;
			bodies.templateStored({ ...stored, body });
		} catch {
			// the toast told
		} finally {
			saving = false;
		}
	};
</script>

<fieldset class="fieldset">
	<legend class="fieldset-legend">{m.invitationLetterText()}</legend>
	<div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
		<div class="flex flex-col gap-2">
			<textarea
				class="textarea w-full font-normal"
				rows="14"
				aria-label={m.invitationLetterText()}
				aria-describedby="{id}-hint {id}-status"
				value={bodies.text(key)}
				oninput={(event) => bodies.write({ ...key, text: event.currentTarget.value })}></textarea>
			<p id="{id}-status" class="text-base-content/70 text-xs">{status}</p>
			<p id="{id}-hint" class="text-base-content/70 text-sm">{m.invitationLetterTextHint()}</p>
			<div class="flex flex-wrap gap-2">
				<button
					type="button"
					class="btn btn-sm"
					title={m.invitationLetterSaveTemplateHint()}
					disabled={saving || !bodies.text(key).trim()}
					onclick={() => storeTemplate(bodies.text(key))}
				>
					<i aria-hidden="true" class="ph-duotone ph-floppy-disk"></i>
					{m.invitationLetterSaveTemplate()}
				</button>
				<button type="button" class="btn btn-sm btn-ghost" onclick={() => bodies.useGenerated(key)}>
					<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
					{m.invitationLetterUseGenerated()}
				</button>
				{#if bodies.template(key) !== null}
					<button
						type="button"
						class="btn btn-sm btn-ghost text-error"
						disabled={saving}
						onclick={() => storeTemplate(null)}
					>
						<i aria-hidden="true" class="ph-duotone ph-trash"></i>
						{m.invitationLetterRemoveTemplate()}
					</button>
				{/if}
			</div>
		</div>

		<div class="text-sm">
			<h3 class="mb-1 font-semibold">{m.invitationLetterPlaceholders()}</h3>
			<ul class="flex flex-col gap-1.5">
				{#each LETTER_PLACEHOLDERS as placeholder (placeholder)}
					<li class="flex flex-col">
						<code class="bg-base-200 w-fit px-1">{`{${placeholder}}`}</code>
						<span class="text-base-content/70 text-xs">{hints[placeholder]()}</span>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</fieldset>
