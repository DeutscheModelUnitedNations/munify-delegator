<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { client } from '#lib/api/rumbleClient/client';
	import { slide } from 'svelte/transition';
	import DashboardSection from './DashboardSection.svelte';
	import SurveyCard from '#lib/components/survey/SurveyCard.svelte';
	import { m } from '#lib/paraglide/messages';

	interface Props {
		conferenceId: string;
		userId: string;
		conferenceTimezone: string;
	}

	let { conferenceId, userId, conferenceTimezone }: Props = $props();

	/** The published questions plus this person's answers to them. */
	async function fetchSurveys() {
		const [questions, answers] = await Promise.all([
			client.subscribe.surveyQuestions({
				__args: {
					where: {
						conferenceId: { eq: conferenceId },
						draft: { eq: false },
						hidden: { eq: false }
					},
					orderBy: { createdAt: 'desc' }
				},
				id: true,
				title: true,
				description: true,
				deadline: true,
				showSelectionOnDashboard: true,
				options: {
					__args: { limit: LIST_LIMITS.surveyOptions },
					id: true,
					title: true,
					description: true,
					upperLimit: true,
					countSurveyAnswers: true
				}
			}),
			client.subscribe.surveyAnswers({
				__args: {
					where: {
						question: { conferenceId: { eq: conferenceId }, hidden: { eq: false } },
						user: { id: { eq: userId } }
					}
				},
				id: true,
				question: { id: true },
				option: { id: true, title: true }
			})
		]);

		return { questions, answers };
	}

	let surveys = $state<Awaited<ReturnType<typeof fetchSurveys>>>();

	$effect(() => {
		void fetchSurveys().then((result) => {
			surveys = result;
		});
	});

	let questions = $derived(surveys?.questions ?? []);
	let answers = $derived(surveys?.answers ?? []);

	let allAnswered = $derived(
		questions.length > 0 && questions.every((q) => answers.some((a) => a.question.id === q.id))
	);

	let sectionCollapsed = $derived(allAnswered);

	let pinnedSelections = $derived(
		questions
			.filter((q) => q.showSelectionOnDashboard)
			.map((q) => {
				const answer = answers.find((a) => a.question.id === q.id);
				return answer ? { title: q.title, selection: answer.option.title } : null;
			})
			.filter((x): x is { title: string; selection: string } => x !== null)
	);

	const getAnswerForQuestion = (questionId: string) => {
		return answers.find((a) => a.question.id === questionId);
	};

	/** 0: open and unanswered, 1: open and answered, 2: closed */
	const urgency = (question: (typeof questions)[number]) => {
		if (new Date(question.deadline) < new Date()) return 2;
		return getAnswerForQuestion(question.id) ? 1 : 0;
	};

	// What still needs an answer first, closed surveys last; the order within each stays newest first.
	let sortedQuestions = $derived(questions.toSorted((a, b) => urgency(a) - urgency(b)));
	let awaitingCount = $derived(questions.filter((q) => urgency(q) === 0).length);
</script>

{#if questions.length > 0}
	<DashboardSection
		icon="chart-bar-horizontal"
		title={m.survey()}
		description={m.surveyDescription()}
		collapsible
		defaultCollapsed={allAnswered}
		bind:collapsed={sectionCollapsed}
	>
		{#if awaitingCount > 0}
			<div class="alert alert-warning alert-soft">
				<i aria-hidden="true" class="ph-duotone ph-warning-circle"></i>
				{m.surveysAwaitingAnswer({ count: awaitingCount })}
			</div>
		{/if}
		<div class="flex flex-col gap-2">
			{#each sortedQuestions as question (question.id)}
				{@const answer = getAnswerForQuestion(question.id)}
				<SurveyCard
					{question}
					answer={answer ? { option: answer.option } : undefined}
					{userId}
					{conferenceTimezone}
				/>
			{/each}
		</div>
	</DashboardSection>

	{#if sectionCollapsed && pinnedSelections.length > 0}
		<div class="flex flex-wrap gap-3 -mt-4 ml-6" transition:slide={{ duration: 200 }}>
			{#each pinnedSelections as pinned (pinned.title)}
				<div
					class="bg-primary/10 border-primary/30 flex items-center gap-3 rounded-box border px-5 py-3.5 shadow-sm"
				>
					<i aria-hidden="true" class="ph-duotone ph-chart-bar-horizontal text-primary text-lg"></i>
					<div class="flex flex-col">
						<span class="text-base-content/60 text-xs">{pinned.title}</span>
						<span class="text-primary font-semibold">{pinned.selection}</span>
					</div>
				</div>
			{/each}
		</div>
	{/if}
{/if}
