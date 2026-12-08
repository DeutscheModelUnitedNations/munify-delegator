import type { TooltipComponentFormatterCallbackParams } from 'echarts';

type TooltipPoint = Extract<TooltipComponentFormatterCallbackParams, unknown[]>[number];

const valueOf = (p: TooltipPoint) => (typeof p.value === 'number' ? p.value : 0);

/** One paper type's block of the tooltip: its total, then each status that has papers. */
function typeSection({ points, typeLabel }: { points: TooltipPoint[]; typeLabel: string }) {
	const ofType = points.filter((p) => p.seriesName?.startsWith(typeLabel));
	const typeTotal = ofType.reduce((sum, p) => sum + valueOf(p), 0);
	if (typeTotal <= 0) return '';
	const lines = ofType
		.filter((p) => valueOf(p) > 0)
		.map((p) => `${p.marker} ${p.seriesName?.split(' - ')[1]}: ${p.value}<br/>`);
	return `<br/><strong>${typeLabel}: ${typeTotal}</strong><br/>${lines.join('')}`;
}

/**
 * The committee chart's tooltip: the committee, then per paper type (series are named
 * `<type label> - <status label>`) its total and its non-empty statuses.
 */
export function committeeTooltip({
	params,
	typeLabels
}: {
	params: TooltipComponentFormatterCallbackParams;
	typeLabels: readonly string[];
}) {
	if (!Array.isArray(params) || params.length === 0) return '';
	// Axis-triggered tooltips carry the category on every point; echarts' types omit it.
	const first = params[0];
	const committee = 'axisValue' in first ? first.axisValue : undefined;
	const sections = typeLabels.map((label) => typeSection({ points: params, typeLabel: label }));
	return `<strong>${committee}</strong><br/>${sections.join('')}`;
}
