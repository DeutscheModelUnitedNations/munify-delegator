<script lang="ts" generics="A extends Record<string, unknown>, B">
	import type { Snippet } from 'svelte';
	import type { SuperForm } from 'sveltekit-superforms';
	import Form from '#lib/components/form/Form.svelte';
	import FormFieldset from '#lib/components/form/FormFieldset.svelte';
	import { m } from '#lib/paraglide/messages';

	/**
	 * The page an author writes a new paper on: its details beside the editor, with save and submit
	 * underneath them.
	 */
	interface Props {
		title: string;
		form: SuperForm<A, B>;
		/** The detail fields, inside the "Paper details" fieldset. */
		details: Snippet;
		editor: Snippet;
		onSave: (submit: boolean) => void;
		/**
		 * Whether the conference lets the delegate start this paper (`fetchWritablePaperTypes`);
		 * otherwise a notice stands in for the form, as the API would refuse it.
		 */
		offered?: boolean;
	}

	let { title, form, details, editor, onSave, offered = true }: Props = $props();
</script>

<div class="flex flex-col gap-2 w-full">
	<h2 class="text-2xl font-bold">{title}</h2>

	{#if !offered}
		<div class="alert alert-info" role="status">
			<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
			<span>{m.paperTypeNotOfferedHint()}</span>
		</div>
	{:else}
		<Form
			{form}
			class="w-full flex flex-col xl:flex-row-reverse xl:justify-center gap-4"
			showSubmitButton={false}
		>
			<!-- Below xl the column dissolves, so the buttons can follow the editor -->
			<div class="contents xl:flex xl:flex-col xl:gap-4 xl:w-1/3">
				<div class="w-full" data-tour="paperhub.new-paper.details">
					<FormFieldset title={m.paperDetails()}>
						{@render details()}
					</FormFieldset>
				</div>

				<div
					class="join join-vertical w-full max-xl:order-last"
					data-tour="paperhub.new-paper.save"
				>
					<button
						class="btn btn-primary btn-outline btn-lg join-item"
						onclick={() => onSave(false)}
					>
						<i aria-hidden="true" class="ph-duotone ph-pencil-simple mr-2"></i>
						{m.paperSaveDraft()}
					</button>
					<button class="btn btn-primary btn-lg join-item" onclick={() => onSave(true)}>
						<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt mr-2"></i>
						{m.paperSubmit()}
					</button>
				</div>
			</div>
			<!-- The paper's reading column, as on the paper page -->
			<div class="w-full max-w-3xl max-xl:mx-auto" data-tour="paperhub.new-paper.editor">
				{@render editor()}
			</div>
		</Form>
	{/if}
</div>
