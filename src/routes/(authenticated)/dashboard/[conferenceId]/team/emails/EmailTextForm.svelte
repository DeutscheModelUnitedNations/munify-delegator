<script lang="ts">
	import { untrack } from 'svelte';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { toast } from 'svelte-sonner';
	import { z } from 'zod';
	import { client } from '#lib/api/rumbleClient/client';
	import type { EmailKindEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import type { Locale } from '#lib/paraglide/runtime';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import FormTextArea from '#lib/components/form/FormTextArea.svelte';
	import EmailEditorLayout from './EmailEditorLayout.svelte';
	import { debounced, fetchEmailPreview } from './emailPreview.svelte';
	import { genericPromiseToastMessages, errorToastMessage } from '#lib/utils/toast';
	import {
		defaultEmailText,
		placeholdersOf,
		type EmailPlaceholder,
		type EmailText
	} from '#lib/helpers/emailTemplates';

	/**
	 * One kind's text in one language, with a preview of the mail as it would go out. Seeded once:
	 * the parent remounts it (`{#key}`) for another language.
	 */
	interface Props {
		conferenceId: string;
		kind: EmailKindEnum;
		locale: Locale;
	}

	let { conferenceId, kind, locale }: Props = $props();

	const fallback: EmailText = untrack(() => defaultEmailText({ kind, locale }));

	const stored = await client.query.conferenceEmailTexts({
		__args: {
			where: untrack(() => ({
				conferenceId: { eq: conferenceId },
				kind: { eq: kind },
				locale: { eq: locale }
			}))
		},
		subject: true,
		heading: true,
		body: true
	});
	const own = stored.at(0);

	const schema = z.object({
		subject: z.string().trim().min(1),
		heading: z.string().trim().min(1),
		body: z.string().trim().min(1)
	});
	const initial: EmailText = {
		subject: own?.subject ?? fallback.subject,
		heading: own?.heading ?? fallback.heading,
		body: own?.body ?? fallback.body
	};

	/** A field equal to the default is stored as none, so it follows when the default improves. */
	const ownOrNone = ({ value, standard }: { value: string; standard: string }) =>
		value.trim() === standard.trim() ? null : value;

	async function save({ subject, heading, body }: EmailText) {
		const promise = Promise.resolve(
			client.mutate.upsertConferenceEmailText({
				__args: {
					conferenceId,
					kind,
					locale,
					subject: ownOrNone({ value: subject, standard: fallback.subject }),
					heading: ownOrNone({ value: heading, standard: fallback.heading }),
					body: ownOrNone({ value: body, standard: fallback.body })
				}
			})
		);
		toast.promise(promise, genericPromiseToastMessages);
		await promise;
	}

	const adapter = zod4Client(schema);
	const form = superForm(defaults(initial, adapter), {
		SPA: true,
		validators: adapter,
		validationMethod: 'oninput',
		resetForm: false,
		onUpdate: ({ form: validated }) => (validated.valid ? save(validated.data) : undefined),
		onError: (e) => toast.error(errorToastMessage(e.result.error))
	});
	const formData = $derived(form.form);

	function restoreDefault() {
		form.form.set({ ...fallback }, { taint: true });
	}

	const draft = debounced<EmailText>({
		read: () => ({ subject: $formData.subject, heading: $formData.heading, body: $formData.body }),
		initial: { ...initial }
	});
	const preview = $derived(
		await fetchEmailPreview({ conferenceId, kind, locale, draft: true, ...draft.current })
	);

	const placeholderHint: Record<EmailPlaceholder, () => string> = $derived({
		name: m.emailPlaceholderName,
		conference: m.emailPlaceholderConference,
		seat: m.emailPlaceholderSeat,
		date: m.emailPlaceholderDate,
		student: m.emailPlaceholderStudent,
		item: m.emailPlaceholderItem,
		list: m.emailPlaceholderList,
		delegationHint: m.emailPlaceholderDelegationHint,
		paper: kind === 'PAPER_SUBMITTED' ? m.emailPlaceholderAgendaItem : m.emailPlaceholderPaper,
		reviewer: m.emailPlaceholderReviewer,
		status: m.emailPlaceholderStatus,
		role: m.emailPlaceholderRole,
		inviter: m.emailPlaceholderInviter,
		survey: m.emailPlaceholderSurvey,
		committee: m.emailPlaceholderCommittee,
		chaseLink: m.emailPlaceholderChaseLink,
		manualLink: m.emailPlaceholderManualLink,
		entryCode: m.emailPlaceholderEntryCode,
		joinLink: m.emailPlaceholderJoinLink,
		member: m.emailPlaceholderMember,
		supervisor: m.emailPlaceholderSupervisor,
		title: m.emailPlaceholderTitle,
		scanner: m.emailPlaceholderScanner,
		paperType: m.emailPlaceholderPaperType,
		delegation: m.emailPlaceholderDelegation,
		version: m.emailPlaceholderVersion,
		function: m.emailPlaceholderFunction,
		follows: m.emailPlaceholderFollows,
		timing: m.emailPlaceholderTiming,
		slack: m.emailPlaceholderSlack,
		settingsLink: m.emailPlaceholderSettingsLink,
		reason: m.emailPlaceholderReason
	});
</script>

<EmailEditorLayout {form} {preview}>
	<FormTextInput {form} name="subject" label={m.emailTextSubject()} />
	<FormTextInput {form} name="heading" label={m.emailTextHeading()} />
	<FormTextArea
		{form}
		name="body"
		rows={12}
		label={m.emailTextBody()}
		description={m.emailTextBodyHint()}
	/>

	<div class="flex flex-col gap-1 text-sm">
		<span class="text-base-content/60 font-semibold">{m.emailTextPlaceholders()}</span>
		<ul class="flex flex-col gap-1">
			{#each placeholdersOf(kind) as placeholder (placeholder)}
				<li>
					<code class="bg-base-200 px-1">{`{${placeholder}}`}</code>
					<span class="text-base-content/70">{placeholderHint[placeholder]()}</span>
				</li>
			{/each}
		</ul>
	</div>

	{#snippet actions()}
		<button type="button" class="btn btn-ghost" onclick={restoreDefault}>
			<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
			{m.emailTextRestoreDefault()}
		</button>
	{/snippet}
</EmailEditorLayout>
