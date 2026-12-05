<!--
	@component
	The side panel for the section around the cursor: its title, renaming, unwrapping, and when it
	shows.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { Condition } from '#lib/documents/conditions';
	import type { DocumentField, DocumentSectionAttrs } from '#lib/documents/schema';
	import ConditionBuilder from './ConditionBuilder.svelte';

	interface Props {
		section: DocumentSectionAttrs;
		/** The fields before the section, which its condition may read. */
		fieldsBefore: readonly DocumentField[];
		onRename: () => void;
		onUnwrap: () => void;
		onCondition: (condition: Condition | undefined) => void;
	}

	let { section, fieldsBefore, onRename, onUnwrap, onCondition }: Props = $props();
</script>

<div class="flex flex-col gap-3">
	<div class="flex items-center justify-between gap-2">
		<h3 class="font-semibold">{section.title || m.documentSectionUntitled()}</h3>
		<div class="flex gap-1">
			<button
				type="button"
				class="btn btn-ghost btn-sm btn-square"
				aria-label={m.documentSectionRename()}
				title={m.documentSectionRename()}
				onclick={onRename}
			>
				<i aria-hidden="true" class="ph-duotone ph-pencil-simple"></i>
			</button>
			<button
				type="button"
				class="btn btn-ghost btn-sm btn-square"
				aria-label={m.documentSectionUnwrap()}
				title={m.documentSectionUnwrap()}
				onclick={onUnwrap}
			>
				<i aria-hidden="true" class="ph-duotone ph-arrow-square-out"></i>
			</button>
		</div>
	</div>
	<ConditionBuilder condition={section.condition} fields={fieldsBefore} onChange={onCondition} />
</div>
