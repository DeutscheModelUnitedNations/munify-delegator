<!--
	@component
	Which papers delegates may start, per kind of role their delegation holds
	(`#lib/helpers/paperTypes`). The paperhub offers only these, the new paper forms only these, and
	`createPaper` refuses the others; papers already written keep working when a type is switched off.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { SuperForm } from 'sveltekit-superforms';
	import FormSection from '#lib/components/form/FormSection.svelte';
	import {
		PAPER_TYPE_SETTINGS,
		PAPER_TYPES,
		type PaperType,
		type PaperTypeSettings
	} from '#lib/helpers/paperTypes';
	import { translatePaperType } from '#lib/utils/enumTranslations';
	import { getPaperTypeIcon } from '#lib/utils/enumIcons';
	import type { ConferenceSettings } from '../form-schema';

	let { form }: { form: SuperForm<ConferenceSettings> } = $props();
	let formData = $derived(form.form);

	const groups = [
		{
			key: 'nsa',
			title: m.paperTypesForNonStateActors(),
			icon: 'hand-fist',
			settings: PAPER_TYPE_SETTINGS.nsa
		},
		{
			key: 'nation',
			title: m.paperTypesForNations(),
			icon: 'flag',
			settings: PAPER_TYPE_SETTINGS.nation
		}
	] as const;

	/** The group's types with their setting, in the order the paperhub shows them. */
	const rowsOf = (settings: Partial<Record<PaperType, keyof PaperTypeSettings>>) =>
		PAPER_TYPES.flatMap((type) => {
			const setting = settings[type];
			return setting ? [{ type, setting }] : [];
		});
</script>

<FormSection title={m.paperTypesSettings()} icon="files" description={m.paperTypesSettingsHint()}>
	<div class="grid grid-cols-1 gap-3 md:grid-cols-2" data-tour="team.configuration.paper-types">
		{#each groups as group (group.key)}
			<fieldset class="rounded-box border-base-300 bg-base-100 flex flex-col gap-1 border p-4">
				<legend class="flex items-center gap-2 px-1 font-semibold">
					<i aria-hidden="true" class="ph-duotone ph-{group.icon} text-primary"></i>
					{group.title}
				</legend>
				{#each rowsOf(group.settings) as row (row.type)}
					{@const checked = $formData[row.setting] === true}
					<label class="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2">
						<i
							aria-hidden="true"
							class="ph-duotone {getPaperTypeIcon(row.type)} text-xl {checked
								? 'text-primary'
								: 'text-base-content/40'}"
						></i>
						<span class="flex-1">{translatePaperType(row.type)}</span>
						<input
							type="checkbox"
							class="toggle toggle-primary toggle-sm"
							name={row.setting}
							bind:checked={$formData[row.setting]}
						/>
					</label>
				{/each}
				{#if rowsOf(group.settings).every((row) => !$formData[row.setting])}
					<p class="text-warning flex items-start gap-1.5 px-1 text-sm">
						<i aria-hidden="true" class="ph-duotone ph-warning mt-0.5 shrink-0"></i>
						<span>{m.paperTypesNoneOffered()}</span>
					</p>
				{/if}
			</fieldset>
		{/each}
	</div>
</FormSection>
