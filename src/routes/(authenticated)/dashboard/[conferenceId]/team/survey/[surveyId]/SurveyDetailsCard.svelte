<script lang="ts">
	import { defaults } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import Form from '#lib/components/form/Form.svelte';
	import { mutationForm } from '#lib/components/form/mutationForm';
	import { dateToDatetimeLocal, formatInTimezone } from '#lib/helpers/conferenceTimezoneDate';
	import { surveyFields, surveyFormSchema } from '../surveyForm';
	import SurveyFields from '../SurveyFields.svelte';
	import ShowSelectionToggle from '../ShowSelectionToggle.svelte';

	interface Props {
		conferenceId: string;
		surveyId: string;
	}

	let { conferenceId, surveyId }: Props = $props();

	const survey = $derived(
		await client.liveQuery.surveyQuestion({
			__args: { id: surveyId },
			title: true,
			description: true,
			deadline: true,
			showSelectionOnDashboard: true
		})
	);

	// A derived of its own: see the survey overview for why `.timezone` is not read in the
	// derived that creates the live query.
	const conference = $derived(
		await client.liveQuery.conference({ __args: { id: conferenceId }, timezone: true })
	);
	const conferenceTimezone = $derived(conference?.timezone ?? 'UTC');

	let editingSurvey = $state(false);

	const form = mutationForm({
		initial: defaults({ title: '', description: '', deadline: '' }, zod4Client(surveyFormSchema)),
		validators: zod4Client(surveyFormSchema),
		save: async (values) => {
			await client.mutate.updateSurveyQuestion({
				__args: { id: surveyId, ...surveyFields({ values, timezone: conferenceTimezone }) },
				id: true
			});
			editingSurvey = false;
		}
	});
	const { submitting, allErrors } = form;

	const startEditSurvey = () => {
		// the stored values, read once: re-reading while typing would discard edits
		form.reset({
			newState: {
				title: survey.title,
				description: survey.description,
				deadline: dateToDatetimeLocal({ date: survey.deadline, timezone: conferenceTimezone })
			}
		});
		editingSurvey = true;
	};
</script>

<!-- Survey Details Card -->
<div class="card bg-base-100 border-base-200 border shadow-sm">
	<div class="card-body">
		<div class="flex items-center justify-between">
			<h3 class="card-title">{m.surveyDetails()}</h3>
			{#if !editingSurvey}
				<button class="btn btn-sm" onclick={startEditSurvey}>
					<i aria-hidden="true" class="ph-fill ph-pencil-simple"></i>
					{m.edit()}
				</button>
			{/if}
		</div>

		{#if editingSurvey}
			<Form {form} class="mt-4 gap-4" showSubmitButton={false}>
				<SurveyFields {form} />
				<div class="flex gap-2">
					<button type="button" class="btn" onclick={() => (editingSurvey = false)}>
						{m.cancel()}
					</button>
					<button
						type="submit"
						class="btn btn-primary"
						disabled={$submitting || $allErrors.length > 0}
					>
						{#if $submitting}
							<span class="loading loading-spinner loading-sm"></span>
						{/if}
						{m.save()}
					</button>
				</div>
			</Form>
		{:else}
			<div class="mt-4 flex flex-col gap-4">
				<div class="flex flex-col gap-1">
					<span class="text-sm font-medium opacity-60">{m.description()}</span>
					<p class="whitespace-pre-line text-base">{survey.description}</p>
				</div>
				<div class="flex flex-col gap-1">
					<span class="text-sm font-medium opacity-60">{m.deadline()}</span>
					<p class="text-base">
						{formatInTimezone({ date: survey.deadline, timezone: conferenceTimezone })}
					</p>
				</div>

				<div class="flex flex-col gap-3 pt-2">
					<ShowSelectionToggle {surveyId} checked={survey.showSelectionOnDashboard} />
				</div>
			</div>
		{/if}
	</div>
</div>
