<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import StatusChecklist, { type ChecklistStatus } from './StatusChecklist.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { documentChecklist } from './documentChecklist';
	import {
		participantFacingStatus,
		type AdministrativeStatus
	} from '#lib/helpers/administrativeStatus';

	/**
	 * A person's formal steps as a checklist (registration, payment, documents, surveys), each open
	 * one leading to its page with `links`. Reads what the caller may read: the person themselves,
	 * their supervisor, the team (`ConferenceStatusWidget`, the status widget in the chat).
	 */
	interface Props {
		conferenceId: string;
		/** The person's participant row; without one only the conference's steps show */
		participantId?: string;
		paymentStatus?: AdministrativeStatus | null;
		/** The participant whose survey answers count as steps; supervisors answer no surveys. */
		surveyUserId?: string;
		/** Open steps lead to their pages */
		links?: boolean;
		legend?: boolean;
	}

	let {
		conferenceId,
		participantId,
		paymentStatus,
		surveyUserId,
		links = false,
		legend = true
	}: Props = $props();
	const [documentStatuses, documents] = $derived(
		participantId
			? await Promise.all([
					client.liveQuery.documentStatuses({
						__args: { conferenceId, participantIds: [participantId] },
						documentId: true,
						status: true
					}),
					client.liveQuery.conferenceDocuments({ __args: { conferenceId }, title: true })
				])
			: [[], []]
	);

	const [conference, surveys, answers] = $derived(
		await Promise.all([
			client.liveQuery.conference({
				__args: { id: conferenceId },
				unlockPayments: true,
				unlockDocuments: true,
				paymentDeadline: true,
				postalDeadline: true,
				timezone: true
			}),
			surveyUserId
				? client.liveQuery.surveyQuestions({
						__args: {
							where: {
								conferenceId: { eq: conferenceId },
								draft: { eq: false },
								hidden: { eq: false }
							},
							orderBy: { deadline: 'asc' }
						},
						id: true,
						title: true,
						deadline: true
					})
				: [],
			surveyUserId
				? client.liveQuery.surveyAnswers({
						__args: {
							where: {
								question: { conferenceId: { eq: conferenceId }, hidden: { eq: false } },
								user: { id: { eq: surveyUserId } }
							}
						},
						question: { id: true }
					})
				: []
		])
	);
	const unlockPayment = $derived(conference.unlockPayments);
	const unlockDocuments = $derived(conference.unlockDocuments);

	/**
	 * A step that cannot be taken before the conference unlocks it, and is pending until it is. A
	 * review flag of the team's reads as pending (`participantFacingStatus`).
	 */
	const stepStatus = ({
		unlocked,
		value
	}: {
		unlocked: boolean;
		value: AdministrativeStatus | undefined;
	}): ChecklistStatus =>
		unlocked ? participantFacingStatus(value ?? 'PENDING') : 'NOT_YET_POSSIBLE';

	/** "until 5 Dec" for a deadline, in the conference's time zone; nothing without one. */
	const until = (deadline: Date | string | null | undefined) =>
		deadline
			? m.untilDate({
					date: new Date(deadline).toLocaleDateString(getLocale(), {
						timeZone: conference.timezone,
						day: 'numeric',
						month: 'short'
					})
				})
			: undefined;
	/** The deadline of a step only shows once the step can be taken. */
	const paymentHint = $derived(unlockPayment ? until(conference.paymentDeadline) : undefined);
	const postalHint = $derived(unlockDocuments ? until(conference.postalDeadline) : undefined);

	const answeredIds = $derived(new Set(answers.map((answer) => answer.question.id)));
	const now = new Date();
	// A survey that closed unanswered drops out: there is nothing left to do about it, the team
	// assigns an option
	let surveySteps = $derived(
		surveys
			.filter((survey) => answeredIds.has(survey.id) || new Date(survey.deadline) > now)
			.map((survey) => ({
				task: m.surveyStep({ title: survey.title }),
				status: answeredIds.has(survey.id) ? ('DONE' as const) : ('PENDING' as const),
				hint: until(survey.deadline)
			}))
	);

	const page = (path: string) => (links ? resolve(`dashboard/${conferenceId}/${path}`) : undefined);
	let steps = $derived([
		{ task: m.registration(), status: 'DONE' as const },
		{
			href: page('payment'),
			task: m.payment(),
			status: stepStatus({ unlocked: unlockPayment, value: paymentStatus ?? undefined }),
			hint: paymentHint
		},
		...documentChecklist({
			unlocked: unlockDocuments,
			entries: documentStatuses,
			titleOf: (id) => documents.find((document) => document.id === id)?.title
		}).map((step) => ({ ...step, hint: postalHint, href: page('documents') })),
		...surveySteps
	]);
</script>

<StatusChecklist {steps} {legend} />
