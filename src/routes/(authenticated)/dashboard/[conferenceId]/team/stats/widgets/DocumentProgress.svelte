<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { MultiSeriesBarChart, StackedBarChart } from '#lib/components/charts/echarts/index';
	import { documentStatusLabel } from '#lib/components/documents/labels';
	import { dayLabel } from './shipmentLabels';

	/**
	 * How far the people asked are with each published application document: a bar per document
	 * split by status, and the signatures per day. Hidden while nothing is published.
	 */
	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			documentProgress: {
				documentId: true,
				title: true,
				asked: true,
				open: true,
				inProgress: true,
				resign: true,
				awaitingGuardian: true,
				inReview: true,
				problem: true,
				complete: true,
				timeline: { date: true, signed: true }
			}
		})
	);
	const documents = $derived(stats.documentProgress);

	type Progress = (typeof documents)[number];
	const split = (document: Progress) => [
		{ name: documentStatusLabel.COMPLETE(), value: document.complete, color: '#22c55e' },
		{
			name: documentStatusLabel.AWAITING_GUARDIAN(),
			value: document.awaitingGuardian,
			color: '#3b82f6'
		},
		{ name: documentStatusLabel.IN_REVIEW(), value: document.inReview, color: '#a855f7' },
		{ name: documentStatusLabel.PROBLEM(), value: document.problem, color: '#ef4444' },
		{ name: documentStatusLabel.RESIGN(), value: document.resign, color: '#f59e0b' },
		{ name: documentStatusLabel.IN_PROGRESS(), value: document.inProgress, color: '#eab308' },
		{ name: documentStatusLabel.OPEN(), value: document.open, color: '#9ca3af' }
	];
	const timelineLabels = $derived(
		(documents[0]?.timeline ?? []).map((day) => dayLabel(day.date, getLocale()))
	);
	const timelineSeries = $derived(
		documents.map((document) => ({
			name: document.title,
			data: document.timeline.map((day) => day.signed)
		}))
	);
</script>

{#if documents.length > 0}
	<section
		class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-6"
		id="document-progress"
		data-tour="team.stats.document-progress"
	>
		<div class="card-body p-4">
			<h2 class="card-title text-base font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-signature text-base-content/70"></i>
				{m.userCardSignedDocuments()}
			</h2>
			<p class="text-sm text-base-content/70">{m.statsDocumentProgressDescription()}</p>

			{#each documents as document (document.documentId)}
				<div class="flex flex-col gap-1">
					<div class="flex items-baseline justify-between gap-2 text-sm">
						<span class="font-medium">{document.title}</span>
						<span class="text-base-content/70">
							{m.statsDocumentComplete({ complete: document.complete, asked: document.asked })}
						</span>
					</div>
					<StackedBarChart
						data={split(document)}
						height="24px"
						showLabels={false}
						showPercentage={true}
					/>
				</div>
			{/each}

			<div>
				<h3 class="mb-2 text-sm font-medium">
					<i aria-hidden="true" class="ph-duotone ph-calendar-dots mr-1"></i>
					{m.statsDocumentTimeline()}
				</h3>
				<MultiSeriesBarChart
					labels={timelineLabels}
					series={timelineSeries}
					stacked={true}
					height="200px"
				/>
			</div>
		</div>
	</section>
{/if}
