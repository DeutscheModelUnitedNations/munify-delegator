<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import { m } from '#lib/paraglide/messages';
	import { verifyInvitationLetter } from './verifyInvitationLetter';
	import { letterKindLabel } from '#lib/helpers/letterKinds';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const letter = $derived(await verifyInvitationLetter(params.code));

	const day = (date: Date | undefined, timeZone?: string) =>
		date ? date.toLocaleDateString(getLocale(), { dateStyle: 'long', timeZone }) : m.unknownDate();
</script>

<main
	id="main-content"
	tabindex="-1"
	class="bg-base-200 flex min-h-screen w-full flex-col items-center justify-center p-6"
>
	<div class="card bg-base-100 w-full max-w-lg shadow-xl">
		<div class="flex flex-col items-center gap-5 p-8 text-center sm:p-10">
			{#if letter}
				<i aria-hidden="true" class="ph-fill ph-seal-check text-success text-5xl"></i>
				<h1 class="card-title text-2xl">{m.letterIsValid()}</h1>
				<span class="badge badge-ghost">{letterKindLabel(letter.kind)}</span>
				<p>
					{m.invitationLetterIsValidText({
						date: day(letter.issuedAt),
						recipient: letter.recipient,
						signer: letter.signer
					})}
				</p>
				<p>
					{m.invitationLetterValidConference({
						conference: letter.conference,
						start: day(letter.start),
						end: day(letter.end)
					})}
				</p>
				<div class="w-full text-left">
					<h2 class="mb-2 font-bold">{m.invitationLetterValidPeople()}</h2>
					<ul class="divide-base-300 bg-base-200 rounded-box divide-y">
						{#each letter.people as person, index (index)}
							<li class="flex flex-wrap justify-between gap-x-4 px-4 py-2">
								<span class="font-semibold">{person.name}</span>
								{#if person.birthday}
									<span class="text-base-content/70">
										{m.invitationLetterBorn({ date: day(person.birthday, 'UTC') })}
									</span>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{:else}
				<i aria-hidden="true" class="ph-fill ph-seal-warning text-error text-5xl"></i>
				<h1 class="card-title text-2xl">{m.letterIsNotValid()}</h1>
				<p>{m.invitationLetterIsNotValidText()}</p>
			{/if}
		</div>
	</div>
</main>
