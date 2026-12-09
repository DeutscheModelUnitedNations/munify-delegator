<script lang="ts">
	import { resolve } from '$app/paths';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { toast } from 'svelte-sonner';
	import { errorToastMessage } from '#lib/utils/toast';
	import Row from './ui/Row.svelte';
	import StateMenu from './ui/StateMenu.svelte';
	import { surveyAnswerOptions, NO_ANSWER } from './surveyAnswerOptions';

	interface Props {
		survey: {
			id: string;
			title: string;
			options: { id: string; title: string; countSurveyAnswers: number; upperLimit: number }[];
		};
		surveyAnswer?: { id: string; option: { id: string; title: string } };
		conferenceId: string;
		userId: string;
	}

	let { survey, surveyAnswer, conferenceId, userId }: Props = $props();

	let pending = $state(false);

	const active = $derived(surveyAnswer?.option.id ?? NO_ANSWER);
	const options = $derived(
		surveyAnswerOptions({ options: survey.options, noAnswer: m.noAnswer() })
	);

	async function run(write: () => Promise<unknown>) {
		pending = true;
		try {
			await write();
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			pending = false;
		}
	}

	const changeAnswer = (optionId: string) =>
		run(() =>
			client.mutate.upsertSurveyAnswer({
				__args: { userId, optionId },
				id: true,
				option: { id: true, title: true }
			})
		);

	/** Takes the person's answer back, so the question counts as unanswered for them again. */
	const clearAnswer = () =>
		run(() => client.mutate.deleteSurveyAnswer({ __args: { questionId: survey.id, userId } }));
</script>

<!-- The answer is the control, as a status is: it opens the options over the card, so nothing moves -->
<Row
	icon={surveyAnswer ? 'check-circle' : 'question'}
	title={survey.title}
	tone={surveyAnswer ? 'success' : 'warning'}
>
	{#snippet actions()}
		<span
			class="rounded-field border-base-content/15 inline-flex items-stretch overflow-hidden border"
		>
			<StateMenu
				name={survey.title}
				{active}
				{options}
				disabled={pending}
				onSelect={(optionId) => {
					if (optionId !== NO_ANSWER) changeAnswer(optionId);
				}}
				action={surveyAnswer
					? {
							label: m.withdrawSurveyAnswer(),
							icon: 'eraser',
							tone: 'error',
							onSelect: clearAnswer
						}
					: undefined}
			/>
		</span>
		{#if pending}
			<i aria-hidden="true" class="ph-fill ph-spinner-gap text-base-content/60 animate-spin"></i>
		{/if}
		<a
			class="btn btn-sm btn-ghost btn-square"
			href={resolve('/(authenticated)/dashboard/[conferenceId]/team/survey/[surveyId]', {
				conferenceId,
				surveyId: survey.id
			})}
			aria-label={m.a11yEditSurvey()}
			title={m.a11yEditSurvey()}
		>
			<i aria-hidden="true" class="ph-duotone ph-arrow-square-out"></i>
		</a>
	{/snippet}
</Row>
