<script lang="ts">
	import type { SuperForm } from 'sveltekit-superforms';
	import { m } from '#lib/paraglide/messages';
	import FormTextArea from '#lib/components/form/FormTextArea.svelte';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import type { SurveyFormValues } from './surveyForm';

	/** The editable fields of a survey, for creating one and for editing one. */
	interface Props {
		form: SuperForm<SurveyFormValues>;
	}

	let { form }: Props = $props();
</script>

<FormTextInput {form} name="title" label={m.title()} />
<FormTextArea {form} name="description" label={m.description()} />
<FormTextInput {form} name="deadline" type="datetime-local" label={m.deadline()} />
