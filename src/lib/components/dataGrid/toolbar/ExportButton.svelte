<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { downloadCSV, downloadJSON } from '#lib/utils/downloadHelpers';
	import { printPage } from '#lib/helpers/printPage';
	import { toast } from 'svelte-sonner';
	import DropdownMenu from '#lib/components/DropdownMenu.svelte';
	import type { TableExport } from '../exportRows';

	interface Props {
		/** Called when an export is chosen, so the text is only built then */
		getExport: () => TableExport | Promise<TableExport>;
		/** Base name of the downloaded file */
		filename: string;
	}

	let { getExport, filename }: Props = $props();

	const stamp = () => new Date().toISOString().slice(0, 10);

	async function exportCsv() {
		const { header, data } = await getExport();
		downloadCSV({ header, data, filename: `${filename}-${stamp()}.csv` });
	}

	async function exportJson() {
		const { header, data } = await getExport();
		downloadJSON({
			data: data.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i]]))),
			filename: `${filename}-${stamp()}.json`
		});
	}

	function print() {
		if (!printPage()) toast.error(m.printNotSupported());
	}
</script>

<DropdownMenu
	label={m.exportData()}
	icon="file-arrow-down"
	class="no-print"
	triggerClass="btn btn-square btn-ghost max-sm:btn-sm"
	menuClass="w-48"
>
	<li>
		<button onclick={exportCsv}>
			<i aria-hidden="true" class="ph-duotone ph-file-csv"></i> CSV
		</button>
	</li>
	<li>
		<button onclick={exportJson}>
			<i aria-hidden="true" class="ph-duotone ph-file-code"></i> JSON
		</button>
	</li>
	<li>
		<button onclick={print}>
			<i aria-hidden="true" class="ph-duotone ph-printer"></i>
			{m.printTable()}
		</button>
	</li>
</DropdownMenu>
