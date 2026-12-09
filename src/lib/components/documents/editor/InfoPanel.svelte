<!--
	@component
	The settings of the info block the cursor is in: when its text shows (the fields inside it go
	with it), and taking it out with or without its text.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { DocumentField, DocumentInfo } from '#lib/documents/schema';
	import ConditionBuilder from './ConditionBuilder.svelte';
	import PanelHeading from './PanelHeading.svelte';

	interface Props {
		info: DocumentInfo;
		/** The fields before it, which its condition may read. */
		fieldsBefore: readonly DocumentField[];
		onChange: (info: DocumentInfo) => void;
		/** Takes the block out, its text staying (`keepText`) or going with it. */
		onRemove: (keepText: boolean) => void;
	}

	let { info, fieldsBefore, onChange, onRemove }: Props = $props();

	function setCondition(condition: DocumentInfo['condition']) {
		onChange(condition ? { infoId: info.infoId, condition } : { infoId: info.infoId });
	}
</script>

<div class="flex flex-col gap-3" data-tour="team.documents.info">
	<PanelHeading what={m.documentInfoTitle()} icon="info" name={m.documentInfoPanelName()} />
	<ConditionBuilder
		condition={info.condition}
		fields={fieldsBefore}
		onChange={setCondition}
		label={m.documentInfoConditionLabel()}
		alwaysText={m.documentInfoAlways()}
	/>
	<div class="flex flex-wrap gap-2">
		<button type="button" class="btn btn-ghost btn-sm" onclick={() => onRemove(true)}>
			<i aria-hidden="true" class="ph-duotone ph-selection-slash"></i>
			{m.documentInfoUnwrap()}
		</button>
		<button type="button" class="btn btn-ghost btn-sm text-error" onclick={() => onRemove(false)}>
			<i aria-hidden="true" class="ph-duotone ph-trash"></i>
			{m.documentInfoRemove()}
		</button>
	</div>
</div>
