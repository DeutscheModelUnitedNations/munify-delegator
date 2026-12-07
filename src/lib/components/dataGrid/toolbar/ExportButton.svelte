<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { downloadCSV, downloadJSON } from '#lib/utils/downloadHelpers';
	import { printPage } from '#lib/helpers/printPage';
	import { toast } from 'svelte-sonner';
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

<div class="no-print dropdown dropdown-end">
	<button tabindex="0" class="btn btn-square btn-ghost max-sm:btn-sm" aria-label={m.exportData()}>
		<i aria-hidden="true" class="ph-duotone ph-file-arrow-down text-xl"></i>
	</button>
	<ul class="dropdown-content menu z-10 w-48 rounded-box bg-base-200 p-2 shadow">
		<li>
			<button onclick={exportCsv}
				><i aria-hidden="true" class="ph-duotone ph-file-csv"></i> CSV</button
			>
		</li>
		<li>
			<button onclick={exportJson}
				><i aria-hidden="true" class="ph-duotone ph-file-code"></i> JSON</button
			>
		</li>
		<li>
			<button onclick={print}>
				<i aria-hidden="true" class="ph-duotone ph-printer"></i>
				{m.printTable()}
			</button>
		</li>
	</ul>
</div>
