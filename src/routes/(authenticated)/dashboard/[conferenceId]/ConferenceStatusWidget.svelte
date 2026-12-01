<script lang="ts">
	import type { MyConferenceParticipation } from '#lib/api/myConferenceParticipation';
	import { client } from '#lib/api/rumbleClient/client';
	import DashboardSection from '#lib/components/dashboard/DashboardSection.svelte';
	import StatusChecklist, {
		type ChecklistStatus
	} from '#lib/components/dashboard/StatusChecklist.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import {
		participantFacingStatus,
		type AdministrativeStatus
	} from '#lib/helpers/administrativeStatus';

	interface Props {
		conferenceId: string;
		status?: MyConferenceParticipation['participantStatus'];
		ofAgeAtConference: boolean;
		/** The participant whose survey answers count as steps; supervisors answer no surveys. */
		surveyUserId?: string;
	}

	let { conferenceId, status, ofAgeAtConference, surveyUserId }: Props = $props();

	const [conference, surveys, answers] = $derived(
		await Promise.all([
			client.liveQuery.conference({
				__args: { id: conferenceId },
				unlockPayments: true,
				unlockPostals: true,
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
	const unlockPostals = $derived(conference.unlockPostals);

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
	const postalHint = $derived(unlockPostals ? until(conference.postalDeadline) : undefined);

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

	let steps = $derived([
		{ task: m.registration(), status: 'DONE' as const },
		{
			task: m.payment(),
			status: stepStatus({ unlocked: unlockPayment, value: status?.paymentStatus }),
			hint: paymentHint
		},
		{
			task: m.userAgreement(),
			status: stepStatus({ unlocked: unlockPostals, value: status?.termsAndConditions }),
			hint: postalHint
		},
		// Only minors need their guardian's consent
		...(ofAgeAtConference
			? []
			: [
					{
						task: m.guardianAgreement(),
						status: stepStatus({ unlocked: unlockPostals, value: status?.guardianConsent }),
						hint: postalHint
					}
				]),
		{
			task: m.mediaAgreement(),
			status: stepStatus({ unlocked: unlockPostals, value: status?.mediaConsent }),
			hint: postalHint
		},
		...surveySteps
	]);
</script>

<DashboardSection
	icon="clipboard-text"
	title={m.personalStatus()}
	description={m.personalStatusDescription()}
>
	<StatusChecklist {steps} />
</DashboardSection>
