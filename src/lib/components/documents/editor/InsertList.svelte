<!--
	@component
	A box beside the documents editor listing things to insert (fields, placeholders, references),
	each as the chip it becomes in the text, with a line about it (side by side when none has one).
	A click inserts it at the cursor;
	dragged into the text it goes where it is dropped.
-->
<script lang="ts" generics="K extends string">
	import { startInsertDrag, type InsertDragKind } from './insertDrag';

	interface Props {
		title: string;
		/** Phosphor icon name, without `ph-`. */
		icon: string;
		hint: string;
		items: readonly {
			key: K;
			chip: string;
			description?: string;
			link?: boolean;
			/** Phosphor icon name in the chip, without `ph-`. */
			icon?: string;
		}[];
		/** What a drag of an item carries. */
		dragKind: InsertDragKind;
		onInsert: (key: K) => void;
		tourAnchor?: string;
	}

	let { title, icon, hint, items, dragKind, onInsert, tourAnchor }: Props = $props();

	const headingId = $props.id();
	/** Without descriptions the chips sit side by side, wrapping. */
	const compact = $derived(items.every((item) => !item.description));
</script>

<section class="flex flex-col gap-2" aria-labelledby={headingId} data-tour={tourAnchor}>
	<h3
		id={headingId}
		class="text-base-content/70 flex items-center gap-1 text-xs font-semibold tracking-wide uppercase"
	>
		<i aria-hidden="true" class="ph-duotone ph-{icon}"></i>
		{title}
	</h3>
	<p class="text-xs opacity-70">{hint}</p>
	<ul class={compact ? 'flex flex-wrap gap-1.5' : 'flex flex-col gap-1'}>
		{#each items as item (item.key)}
			<li>
				<button
					type="button"
					class={[
						'hover:bg-base-200 flex cursor-grab flex-wrap items-baseline gap-x-2 rounded-sm text-start',
						compact ? 'p-0.5 text-sm' : 'w-full px-1 py-0.5'
					]}
					draggable="true"
					ondragstart={(event) =>
						startInsertDrag({ dataTransfer: event.dataTransfer, kind: dragKind, key: item.key })}
					onclick={() => onInsert(item.key)}
				>
					<span class={['document-chip', item.link && 'document-chip-link']}>
						{#if item.icon}<i aria-hidden="true" class="ph-duotone ph-{item.icon}"></i>{/if}
						{item.chip}
					</span>
					{#if item.description}
						<span class="ms-auto text-end text-xs opacity-70">{item.description}</span>
					{/if}
				</button>
			</li>
		{/each}
	</ul>
</section>
