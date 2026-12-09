<!--
	@component
	One student in their supervisor's matrix: picked to be printed and sent, a status per document,
	their guardian sheet (printed here, one by one) and where its post is.
-->
<script lang="ts">
	import formatNames from '#lib/helpers/formatNames';
	import { documentStatusLabel } from '#lib/components/documents/labels';
	import { DOCUMENT_STATUS_LOOK } from '#lib/components/userCard/sections/documentRowOptions';
	import ToneIcon from '#lib/components/userCard/ui/ToneIcon.svelte';
	import SheetCell from './SheetCell.svelte';
	import ShipmentCell from './ShipmentCell.svelte';
	import { printable, type StudentProgressRow } from './studentProgress';

	interface Props {
		row: StudentProgressRow;
		columns: readonly { id: string }[];
		conferenceId: string;
		picked: boolean;
		busy: boolean;
		onPick: (picked: boolean) => void;
		onUndo: () => void;
	}

	let { row, columns, conferenceId, picked, busy, onPick, onUndo }: Props = $props();

	const name = $derived(
		formatNames({ givenName: row.givenName ?? undefined, familyName: row.familyName ?? undefined })
	);
	const cells = $derived(
		columns.map((column) => {
			const status = row.documents.get(column.id) ?? 'NOT_REQUIRED';
			return {
				id: column.id,
				label: documentStatusLabel[status](),
				...DOCUMENT_STATUS_LOOK[status]
			};
		})
	);
</script>

<tr data-testid="student-row">
	<td>
		{#if printable(row)}
			<input
				type="checkbox"
				class="checkbox checkbox-sm"
				aria-label={name}
				checked={picked}
				onchange={(event) => onPick(event.currentTarget.checked)}
			/>
		{/if}
	</td>
	<th scope="row" class="font-normal">
		<span class="font-semibold">{name}</span>
		{#if row.role}
			<span class="text-base-content/70 block text-xs">{row.role}</span>
		{/if}
	</th>
	{#each cells as cell (cell.id)}
		<td class="text-center" title={cell.label}>
			<ToneIcon icon={cell.icon} tone={cell.tone} />
			<span class="sr-only">{cell.label}</span>
		</td>
	{/each}
	<td><SheetCell {row} {conferenceId} /></td>
	<td><ShipmentCell {row} {busy} {onUndo} /></td>
</tr>
