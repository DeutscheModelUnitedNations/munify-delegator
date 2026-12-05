<!--
	@component
	What a document is beside its text: title, who signs it, whether a minor's guardians sign it
	too (how many, and what they agree to), and its place in the order.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { PARTICIPATION_KINDS } from '#lib/documents/conditions';
	import type { DocumentKind } from '#lib/documents/schema';
	import type { DocumentSettings } from './documentSettings';
	import { participationLabel } from './labels';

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

<div class="flex max-w-2xl flex-col gap-4" data-tour="team.documents.settings">
	<label class="floating-label">
		<span>{m.documentTitle()}</span>
		<input
			class="input w-full"
			placeholder={m.documentTitle()}
			value={settings.title}
			oninput={(event) => set({ title: event.currentTarget.value })}
		/>
	</label>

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
			<p class="label">{m.documentAudienceHint()}</p>
		</fieldset>

		<fieldset class="fieldset">
			<legend class="fieldset-legend">{m.documentGuardians()}</legend>
			<label class="label">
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

	<label class="floating-label">
		<span>{m.documentSortOrder()}</span>
		<input
			type="number"
			class="input w-32"
			step="1"
			value={settings.sortOrder}
			oninput={(event) => set({ sortOrder: Math.trunc(Number(event.currentTarget.value) || 0) })}
		/>
	</label>
</div>
