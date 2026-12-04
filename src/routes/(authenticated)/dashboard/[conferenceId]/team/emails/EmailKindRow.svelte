<script lang="ts">
	import type { EmailkindEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { emailKindTexts } from '#lib/helpers/emailKindTexts';
	import EmailKindMode from './EmailKindMode.svelte';
	import EmailKindOpen from './EmailKindOpen.svelte';

	/**
	 * One mail in its topic's list on the e-mail page: on the left whether it goes out by itself
	 * (a switch, or a badge for the mails that always go out), then what it is and when it is due,
	 * then what is owed of it right now, to send or skip by hand. Who gets it and what it says
	 * fold out.
	 */
	interface Props {
		kind: EmailkindEnum;
		enabled: boolean;
		/** The switch is on its way to the server. */
		saving: boolean;
		/** The conference wrote its own text, in some language. */
		customized: boolean;
		counts?: { sent: number; failed: number; skipped: number };
		/** Mails of it the conference owes right now and has not sent. */
		open: number;
		sending: boolean;
		ontoggle: (on: boolean) => void;
		onedit: () => void;
		onsend: () => void;
		onskip: () => void;
	}

	let {
		kind,
		enabled,
		saving,
		customized,
		counts,
		open,
		sending,
		ontoggle,
		onedit,
		onsend,
		onskip
	}: Props = $props();

	const texts = $derived(emailKindTexts(kind));
	const details = $derived([
		{ icon: 'ph-users', label: m.emailSettingsRecipients(), text: texts.recipients },
		{ icon: 'ph-envelope-open', label: m.emailSettingsContent(), text: texts.content }
	]);
	const logged = $derived(counts ? counts.sent + counts.failed + counts.skipped : 0);

	let expanded = $state(false);
	const detailsId = $derived(`email-kind-details-${kind}`);
</script>

<li
	id="email-kind-{kind}"
	class="flex scroll-mt-24 flex-col gap-3 px-4 py-3"
	data-tour="team.emails.kind"
>
	<div class="flex flex-wrap items-start gap-x-4 gap-y-2">
		<!-- Whether it goes out by itself. -->
		<div class="w-32 shrink-0 pt-0.5">
			<EmailKindMode {kind} title={texts.title} {enabled} {saving} {ontoggle} />
		</div>

		<!-- What it is and when it is due. -->
		<div class="flex min-w-48 flex-1 flex-col gap-1">
			<div class="flex flex-wrap items-center gap-2">
				<span class="font-semibold">{texts.title}</span>
				{#if customized}
					<span class="badge badge-primary badge-soft badge-sm">{m.emailTextCustomized()}</span>
				{/if}
			</div>
			<p class="text-base-content/70 text-sm">
				<span class="sr-only">{m.emailSettingsTrigger()}:</span>
				{texts.trigger}
			</p>
			{#if counts && logged > 0}
				<p class="text-base-content/50 text-xs">
					{m.emailSettingsStats({
						sent: counts.sent,
						failed: counts.failed,
						skipped: counts.skipped
					})}
				</p>
			{/if}
		</div>

		<!-- What is owed now, and the text. -->
		<div class="flex flex-wrap items-center justify-end gap-1 max-sm:w-full">
			{#if open > 0}
				<EmailKindOpen {open} {sending} {onsend} {onskip} />
			{/if}
			<button class="btn btn-ghost btn-sm" onclick={onedit}>
				<i aria-hidden="true" class="ph-duotone ph-pen"></i>
				{m.emailTextEdit()}
			</button>
			<button
				class="btn btn-ghost btn-sm btn-square"
				aria-expanded={expanded}
				aria-controls={detailsId}
				aria-label={m.emailKindDetailsOf({ title: texts.title })}
				title={m.emailKindDetailsOf({ title: texts.title })}
				onclick={() => (expanded = !expanded)}
			>
				<i
					aria-hidden="true"
					class="ph-duotone ph-caret-down transition-transform {expanded ? 'rotate-180' : ''}"
				></i>
			</button>
		</div>
	</div>

	{#if expanded}
		<div id={detailsId} class="grid gap-x-6 gap-y-3 sm:ml-36 md:grid-cols-2">
			{#each details as detail (detail.label)}
				<div class="flex flex-col gap-1">
					<span
						class="text-base-content/60 flex items-center gap-2 text-xs font-semibold uppercase"
					>
						<i aria-hidden="true" class="ph-duotone {detail.icon} text-primary"></i>
						{detail.label}
					</span>
					<p class="text-sm">{detail.text}</p>
				</div>
			{/each}
		</div>
	{/if}
</li>
