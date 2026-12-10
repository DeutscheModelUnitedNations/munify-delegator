import type { EChartsOption } from 'echarts';

/**
 * The chart options of the messages section's charts, kept out of the components so they are
 * tested. Labels come translated from the components.
 */

const TEAM_COLOR = '#3b82f6';
const DIRECT_COLOR = '#10b981';
const GROUPS_COLOR = '#f59e0b';

/** Participants' messages per day, stacked into team, direct and groups. */
export function messageTimelineOptions({
	days,
	labels
}: {
	days: { label: string; team: number; direct: number; groups: number }[];
	labels: { team: string; direct: string; groups: string };
}): EChartsOption {
	const series = (
		[
			['team', TEAM_COLOR],
			['direct', DIRECT_COLOR],
			['groups', GROUPS_COLOR]
		] as const
	).map(([key, color]) => ({
		name: labels[key],
		type: 'bar' as const,
		stack: 'messages',
		data: days.map((day) => day[key]),
		itemStyle: { color },
		emphasis: { focus: 'series' as const }
	}));
	return {
		tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
		legend: { bottom: 0, data: series.map((s) => s.name) },
		grid: { left: '3%', right: '4%', bottom: 40, top: 20, containLabel: true },
		xAxis: { type: 'category', data: days.map((day) => day.label) },
		yAxis: { type: 'value', minInterval: 1 },
		series
	};
}

/**
 * Participants' messages per weekday (rows, Monday on top) and hour (columns). `weekdays` are the
 * seven names, Monday first.
 */
export function messageHeatmapOptions({
	hours,
	weekdays,
	seriesName
}: {
	hours: { weekday: number; hour: number; messages: number }[];
	weekdays: string[];
	seriesName: string;
}): EChartsOption {
	const max = hours.reduce((most, slot) => Math.max(most, slot.messages), 0);
	return {
		tooltip: { position: 'top' },
		grid: { left: '3%', right: '4%', top: 10, bottom: 60, containLabel: true },
		xAxis: {
			type: 'category',
			data: Array.from({ length: 24 }, (_, hour) => String(hour)),
			splitArea: { show: true }
		},
		yAxis: {
			type: 'category',
			// ECharts draws the first category at the bottom
			data: weekdays.toReversed(),
			splitArea: { show: true }
		},
		visualMap: {
			min: 0,
			max: Math.max(max, 1),
			calculable: true,
			orient: 'horizontal',
			left: 'center',
			bottom: 0,
			inRange: { color: ['#eff6ff', '#1d4ed8'] }
		},
		series: [
			{
				name: seriesName,
				type: 'heatmap',
				data: hours.map((slot) => [slot.hour, 7 - slot.weekday, slot.messages]),
				emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(0, 0, 0, 0.3)' } }
			}
		]
	};
}

export interface NetworkNode {
	key: string;
	label: string;
	kind: 'COMMITTEE' | 'ROLE' | 'OTHER';
	sent: number;
	received: number;
}

const NODE_COLORS: Record<NetworkNode['kind'], string> = {
	COMMITTEE: TEAM_COLOR,
	ROLE: '#8b5cf6',
	OTHER: '#9ca3af'
};

/** A value's place between the smallest and the largest, as a size between `min` and `max`. */
export function scaled({
	value,
	largest,
	min,
	max
}: {
	value: number;
	largest: number;
	min: number;
	max: number;
}) {
	return largest > 0 ? min + (max - min) * Math.sqrt(value / largest) : min;
}

/** The radius of the circle the network's nodes sit on; ECharts scales it to the chart. */
const RING = 100;
/** How far outside the circle a loop reaches beyond its node's own size. */
const LOOP_REACH = 15;

/** Where the `index`th of `count` nodes sits on a circle of `radius`, the first on top. */
export function ringPosition({
	index,
	count,
	radius
}: {
	index: number;
	count: number;
	radius: number;
}) {
	const angle = (2 * Math.PI * index) / count - Math.PI / 2;
	return { x: Math.round(radius * Math.cos(angle)), y: Math.round(radius * Math.sin(angle)) };
}

/**
 * The direct messages between committees and custom roles as a directed graph in a circle: an
 * arrow per writers' and readers' place, as thick as its messages. ECharts draws no edge from a
 * node to itself, so a loop (messages within one place) is two curved edges through an invisible
 * point just outside the node, the second carrying the arrow.
 */
export function messageNetworkOptions({
	nodes,
	edges,
	seriesName
}: {
	nodes: NetworkNode[];
	edges: { from: string; to: string; messages: number }[];
	seriesName: string;
}): EChartsOption {
	const largestNode = nodes.reduce((most, node) => Math.max(most, node.sent + node.received), 0);
	const largestEdge = edges.reduce((most, edge) => Math.max(most, edge.messages), 0);
	const indexOf = new Map(nodes.map((node, index) => [node.key, index]));
	const labelOf = new Map(nodes.map((node) => [node.key, node.label]));
	const colorOf = new Map(nodes.map((node) => [node.key, NODE_COLORS[node.kind]]));
	const widthOf = (messages: number) =>
		scaled({ value: messages, largest: largestEdge, min: 1, max: 10 });
	const loopPoint = (key: string) => `${key}#loop`;

	const sizeOf = new Map(
		nodes.map((node) => [
			node.key,
			scaled({ value: node.sent + node.received, largest: largestNode, min: 14, max: 48 })
		])
	);
	const placeNodes = nodes.map((node, index) => ({
		id: node.key,
		name: node.label,
		...ringPosition({ index, count: nodes.length, radius: RING }),
		symbolSize: sizeOf.get(node.key),
		itemStyle: { color: NODE_COLORS[node.kind] },
		value: node.sent + node.received
	}));
	const loops = edges.filter((edge) => edge.from === edge.to);
	const loopNodes = loops.map((edge) => ({
		id: loopPoint(edge.from),
		// the loop's edges read "GV > GV" in the tooltip
		name: labelOf.get(edge.from) ?? edge.from,
		...ringPosition({
			index: indexOf.get(edge.from) ?? 0,
			count: nodes.length,
			// clear of the node, however big it is drawn
			radius: RING + LOOP_REACH + (sizeOf.get(edge.from) ?? 0)
		}),
		symbolSize: 0,
		label: { show: false },
		tooltip: { show: false }
	}));
	const loopEdges = loops.flatMap((edge) => {
		// the point has no colour of its own to hand on
		const lineStyle = {
			width: widthOf(edge.messages),
			curveness: 0.6,
			color: colorOf.get(edge.from)
		};
		return [
			{
				source: edge.from,
				target: loopPoint(edge.from),
				value: edge.messages,
				symbol: ['none', 'none'],
				lineStyle
			},
			{ source: loopPoint(edge.from), target: edge.to, value: edge.messages, lineStyle }
		];
	});

	return {
		tooltip: {},
		series: [
			{
				name: seriesName,
				type: 'graph',
				layout: 'none',
				roam: true,
				label: { show: true, position: 'right' },
				edgeSymbol: ['none', 'arrow'],
				edgeSymbolSize: 8,
				autoCurveness: true,
				lineStyle: { opacity: 0.6, curveness: 0.2 },
				emphasis: { focus: 'adjacency', lineStyle: { width: 6 } },
				data: [...placeNodes, ...loopNodes],
				edges: [
					...edges
						.filter((edge) => edge.from !== edge.to)
						.map((edge) => ({
							source: edge.from,
							target: edge.to,
							value: edge.messages,
							lineStyle: { width: widthOf(edge.messages), color: 'source' }
						})),
					...loopEdges
				]
			}
		]
	};
}

/** A duration in minutes as days, hours and minutes, the largest two units that matter. */
export function durationParts(totalMinutes: number) {
	const days = Math.floor(totalMinutes / (24 * 60));
	const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
	const minutes = totalMinutes % 60;
	if (days > 0) return { unit: 'days' as const, days, hours };
	if (hours > 0) return { unit: 'hours' as const, hours, minutes };
	return { unit: 'minutes' as const, minutes };
}

/** A part as whole percent of the whole; 0 of nothing. */
export function shareOf({ part, whole }: { part: number; whole: number }) {
	return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** A duration in minutes in words, `–` without one; the texts come translated. */
export function durationText({
	minutes,
	texts
}: {
	minutes: number | null;
	texts: {
		days: (parts: { days: number; hours: number }) => string;
		hours: (parts: { hours: number; minutes: number }) => string;
		minutes: (parts: { minutes: number }) => string;
	};
}) {
	if (minutes === null) return '–';
	const parts = durationParts(minutes);
	if (parts.unit === 'days') return texts.days(parts);
	if (parts.unit === 'hours') return texts.hours(parts);
	return texts.minutes(parts);
}
