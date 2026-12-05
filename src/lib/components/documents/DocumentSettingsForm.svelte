<!--
	@component
	What a signed document is beside its text (its title is edited at its heading): who signs it,
	when it is asked at all (by age and part), whether a minor's guardians sign it too (how many,
	and what they agree to). Its place in the order is set by dragging in the list.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { PARTICIPATION_KINDS } from '#lib/documents/conditions';
	import type { DocumentKind } from '#lib/documents/schema';
	import type { DocumentSettings } from './documentSettings';
	import { participationLabel } from './labels';
	import ConditionBuilder from './editor/ConditionBuilder.svelte';

	interface Props {
		kind: DocumentKind;
		settings: DocumentSettings;
		onChange: (settings: DocumentSettings) => void;
	}

	let { kind, settings, onChange }: Props = $props();

	const set = (change: Partial<DocumentSettings>) => onChange({ ...settings, ...change });

	function toggleAudience(participation: (typeof PARTICIPATION_KINDS)[number]) {
		const audience = settings.audience.includes(participation)
			? settings.audience.filter((candidate) => candidate !== participation)
			: [...settings.audience, participation];
		set({ audience });
	}
</script>

<div class="grid gap-x-10 gap-y-4 pt-2 xl:grid-cols-3" data-tour="team.documents.settings">
	{#if kind === 'SIGNED'}
		<fieldset class="fieldset">
			<legend class="fieldset-legend">{m.documentAudience()}</legend>
			<div class="flex flex-wrap gap-4">
				{#each PARTICIPATION_KINDS as participation (participation)}
					<label class="label">
						<input
							type="checkbox"
							class="checkbox checkbox-sm"
							checked={settings.audience.includes(participation)}
							onchange={() => toggleAudience(participation)}
						/>
						{participationLabel[participation]()}
					</label>
				{/each}
			</div>
			<p class="label whitespace-normal">{m.documentAudienceHint()}</p>
		</fieldset>

		<div>
			<ConditionBuilder
				condition={settings.condition ?? undefined}
				fields={[]}
				label={m.documentConditionDocumentLabel()}
				alwaysText={m.documentConditionDocumentAlways()}
				onChange={(condition) => set({ condition: condition ?? null })}
			/>
			<p class="label text-xs whitespace-normal">{m.documentConditionDocumentHint()}</p>
		</div>

		<fieldset class="fieldset">
			<legend class="fieldset-legend">{m.documentGuardians()}</legend>
			<label class="label whitespace-normal">
				<input
					type="checkbox"
					class="toggle toggle-sm"
					checked={settings.needsGuardianSignature}
					onchange={(event) => set({ needsGuardianSignature: event.currentTarget.checked })}
				/>
				{m.documentNeedsGuardianSignature()}
			</label>
			{#if settings.needsGuardianSignature}
				<label class="label">
					{m.documentGuardianCount()}
					<select
						class="select select-sm w-24"
						value={String(settings.guardianCount)}
						onchange={(event) => set({ guardianCount: event.currentTarget.value === '1' ? 1 : 2 })}
					>
						<option value="1">1</option>
						<option value="2">2</option>
					</select>
				</label>
				<label class="floating-label mt-2">
					<span>{m.documentGuardianText()}</span>
					<textarea
						class="textarea w-full"
						rows="4"
						placeholder={m.documentGuardianText()}
						value={settings.guardianText ?? ''}
						oninput={(event) => set({ guardianText: event.currentTarget.value || null })}
					></textarea>
				</label>
				<p class="label whitespace-normal">{m.documentGuardianTextHint()}</p>
			{/if}
		</fieldset>
	{/if}
</div>
