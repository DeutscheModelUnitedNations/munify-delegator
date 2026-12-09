<!--
	@component
	Draws a signature with mouse, pen or finger. Strokes are points in the pad's units
	(`SIGNATURE_WIDTH` × `SIGNATURE_HEIGHT`, `#lib/documents/signature`), whatever size it shows at;
	undo takes the last stroke back, clear all of them. One pointer draws at a time and a pen's
	resting hand is ignored (`#lib/documents/signatureInput`); a pen's in-between points
	(`getCoalescedEvents`) keep its lines smooth.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import {
		SIGNATURE_HEIGHT,
		SIGNATURE_WIDTH,
		strokePath,
		type SignaturePoint,
		type SignatureStrokes
	} from '#lib/documents/signature';
	import { createStrokeInput, minPointDistance } from '#lib/documents/signatureInput';

	interface Props {
		strokes: SignatureStrokes | undefined;
		disabled?: boolean;
		/** Names the pad for screen readers, with the hint that there is another way to sign. */
		label: string;
		/** Printed under the signature line, as on paper. */
		name?: string;
		/** The day of signing, written on a line of its own left of the signature, as on paper. */
		date?: string;
	}

	let { strokes = $bindable(), disabled = false, label, name, date }: Props = $props();

	/** Where the lines run: the date's on the left when there is one, the signature's beside it. */
	const lineY = SIGNATURE_HEIGHT - 45;
	const dateLine = { from: 30, to: 190 };
	const signatureLine = $derived({ from: date ? 220 : 30, to: SIGNATURE_WIDTH - 30 });

	let current: SignaturePoint[] | undefined = $state();
	let svg: SVGSVGElement | undefined = $state();

	const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

	const input = createStrokeInput();

	function pointOf(event: PointerEvent): SignaturePoint {
		const box = svg?.getBoundingClientRect();
		if (!box || box.width === 0 || box.height === 0) return [0, 0];
		return [
			clamp(((event.clientX - box.left) / box.width) * SIGNATURE_WIDTH, SIGNATURE_WIDTH),
			clamp(((event.clientY - box.top) / box.height) * SIGNATURE_HEIGHT, SIGNATURE_HEIGHT)
		];
	}

	function start(event: PointerEvent) {
		if (disabled || !input.start(event)) return;
		svg?.setPointerCapture(event.pointerId);
		current = [pointOf(event)];
	}

	function move(event: PointerEvent) {
		if (!input.moves(event) || !current) return;
		const minDistance = minPointDistance(event.pointerType);
		const points = [...current];
		// the points the browser merged into this event, which a fast pen draws many of
		for (const part of event.getCoalescedEvents?.() ?? [event]) {
			const [x, y] = pointOf(part);
			const last = points[points.length - 1];
			// a point every few units is plenty and keeps the signature small
			if (Math.hypot(x - last[0], y - last[1]) >= minDistance) points.push([x, y]);
		}
		if (points.length > current.length) current = points;
	}

	function end(event: PointerEvent) {
		if (!input.end(event) || !current) return;
		const stroke = current;
		current = undefined;
		const [first, ...rest] = [...(strokes ?? []), stroke];
		strokes = [first, ...rest];
	}

	function undo() {
		const kept = (strokes ?? []).slice(0, -1);
		const [first, ...rest] = kept;
		strokes = first ? [first, ...rest] : undefined;
	}
</script>

<div class="flex flex-col gap-2">
	<svg
		bind:this={svg}
		role="img"
		aria-label={label}
		viewBox="0 0 {SIGNATURE_WIDTH} {SIGNATURE_HEIGHT}"
		class={[
			'border-base-300 bg-base-100 rounded-box aspect-3/1 w-full touch-none border-2 border-dashed select-none [-webkit-touch-callout:none]',
			disabled ? 'opacity-50' : 'cursor-crosshair'
		]}
		onpointerdown={start}
		onpointermove={move}
		onpointerup={end}
		onpointercancel={end}
		data-testid="signature-pad"
	>
		{#if date}
			<text
				x={dateLine.from}
				y={lineY - 8}
				font-size="15"
				class="fill-base-content select-none"
				data-testid="signature-date"
			>
				{date}
			</text>
			<line
				x1={dateLine.from}
				x2={dateLine.to}
				y1={lineY}
				y2={lineY}
				class="stroke-base-content/30"
				stroke-width="1.5"
			/>
			<text
				x={dateLine.from}
				y={SIGNATURE_HEIGHT - 18}
				font-size="16"
				class="fill-base-content/70 select-none"
			>
				{m.date()}
			</text>
		{/if}
		<line
			x1={signatureLine.from}
			x2={signatureLine.to}
			y1={lineY}
			y2={lineY}
			class="stroke-base-content/30"
			stroke-width="1.5"
		/>
		{#if name}
			<text
				x={signatureLine.from}
				y={SIGNATURE_HEIGHT - 18}
				font-size="16"
				class="fill-base-content/70 select-none"
				data-testid="signature-name"
			>
				{name}
			</text>
		{/if}
		{#each [...(strokes ?? []), ...(current ? [current] : [])] as stroke, index (index)}
			<path
				d={strokePath(stroke)}
				fill="none"
				class="stroke-base-content"
				stroke-width="3"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		{/each}
	</svg>
	<div class="flex justify-end gap-2">
		<button
			type="button"
			class="btn btn-sm btn-ghost"
			onclick={undo}
			disabled={disabled || !strokes}
		>
			<i aria-hidden="true" class="ph-duotone ph-arrow-u-up-left"></i>
			{m.signaturePadUndo()}
		</button>
		<button
			type="button"
			class="btn btn-sm btn-ghost"
			onclick={() => (strokes = undefined)}
			disabled={disabled || !strokes}
		>
			<i aria-hidden="true" class="ph-duotone ph-eraser"></i>
			{m.signaturePadClear()}
		</button>
	</div>
</div>
