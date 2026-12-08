<script lang="ts">
	import { logger } from '#lib/logger';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';

	/**
	 * Switches whether a survey's chosen option stays pinned on the participants' dashboard, saving
	 * on its own.
	 */
	interface Props {
		surveyId: string;
		checked: boolean;
		/** One small line (the survey cards) instead of a label with the description below. */
		compact?: boolean;
	}

	let { surveyId, checked, compact = false }: Props = $props();
	let saving = $state(false);

	async function toggle() {
		saving = true;
		try {
			await client.mutate.updateSurveyQuestion({
				__args: { id: surveyId, showSelectionOnDashboard: !checked },
				id: true
			});
		} catch (error) {
			logger.error('Failed to toggle showSelectionOnDashboard', error);
		} finally {
			saving = false;
		}
	}
</script>

{#if compact}
	<label class="flex cursor-pointer flex-wrap items-center gap-2">
		<input
			type="checkbox"
			class="toggle toggle-sm toggle-success"
			{checked}
			disabled={saving}
			onchange={toggle}
		/>
		<span class="text-sm">{m.showSelectionOnDashboard()}</span>
		<span class="text-xs text-base-content/50">({m.showSelectionOnDashboardDescription()})</span>
	</label>
{:else}
	<label class="flex cursor-pointer items-center gap-3">
		<input
			type="checkbox"
			class="toggle toggle-success"
			{checked}
			disabled={saving}
			onchange={toggle}
		/>
		<div class="flex flex-col">
			<span class="font-medium">{m.showSelectionOnDashboard()}</span>
			<span class="text-base-content/50 text-xs">{m.showSelectionOnDashboardDescription()}</span>
		</div>
	</label>
{/if}
