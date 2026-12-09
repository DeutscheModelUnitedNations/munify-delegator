<script lang="ts">
	import { logger } from '#lib/logger';
	import { resolve } from '$app/paths';
	import { tick, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { arrowStep, snapRect, type SnapGuides } from '#lib/helpers/layoutSnap';
	import { scrollKeeping, zoomStep } from '#lib/helpers/layoutZoom';
	import Modal from '#lib/components/Modal.svelte';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import {
		defaultLayout,
		dragPlacement,
		elementsByShape,
		elementsOf,
		insertionsOf,
		minSquareSize,
		movePlacement,
		pageMargin,
		placementRect,
		POINTS_PER_MM,
		resizePlacement,
		resizeText,
		withHidden,
		withMinimumSizes,
		resolveDocumentLayout,
		type BoxPlacement,
		type LayoutDocument,
		type SquarePlacement,
		type TextPlacement
	} from '#lib/helpers/documentLayout';
	import { elementLabel, elementSample, type LayoutElement } from './layoutElements';
	import {
		renderTemplatePage,
		templatePictures,
		type TemplatePicture
	} from '#lib/helpers/pdfPages';
	import { checkLayout } from './layoutCheck';
	import LayoutBoxElement from './LayoutBoxElement.svelte';
	import LayoutGuides from './LayoutGuides.svelte';
	import LayoutHowTo from './LayoutHowTo.svelte';
	import LayoutInsertions from './LayoutInsertions.svelte';
	import LayoutProblems from './LayoutProblems.svelte';
	import LayoutZoom from './LayoutZoom.svelte';
	import LayoutFontSizes from './LayoutFontSizes.svelte';
	import LayoutSquareElement from './LayoutSquareElement.svelte';
	import LayoutTextElement from './LayoutTextElement.svelte';

	type Placement = TextPlacement | BoxPlacement | SquarePlacement;
	type Layout = Record<string, Placement>;

	/**
	 * Places the certificate's generated parts on the conference's own template: its first page is
	 * drawn, and every part is a box on it to drag - the list and the code also resize from their
	 * bottom right corner, the name changes size below. What there is comes from `DOCUMENT_ELEMENTS`.
	 * The session list shows the conference's sessions; while no session is kept on the certificates,
	 * it is left off and a hint links where they are chosen (its placement stays stored). The name
	 * and the sessions can be switched off.
	 */
	interface Props {
		conferenceId: string;
		document: LayoutDocument;
		title: string;
		/** The sessions the certificates list (`certificateSampleSessions`). */
		certificateSessions: string[];
		/** Prints a sample of the document as laid out here, before it is saved. */
		testPrint: (layout: Layout) => Promise<void>;
		onclose: () => void;
	}

	let { conferenceId, document, title, certificateSessions, testPrint, onclose }: Props = $props();

	// Seeded once: re-reading the conference while someone drags would throw their placement away.
	const stored = await client.query.conference({
		__args: { id: untrack(() => conferenceId) },
		certificateFile: { url: true },
		documentLayouts: true
	});
	const kind = untrack(() => document);
	const templateUrl = stored.certificateFile?.url;
	const elements = elementsOf(kind);
	/** A certificate without sessions to list has no list to place. */
	const withoutSessions = $derived(kind === 'certificate' && certificateSessions.length === 0);
	const shown = $derived(
		withoutSessions ? elements.filter((element) => element.id !== 'sessions') : elements
	);
	const isLayoutElement = (id: string): id is LayoutElement => Object.hasOwn(elementLabel, id);

	let layout = $state<Layout>(
		resolveDocumentLayout({ document: kind, stored: stored.documentLayouts })
	);
	let open = $state(true);
	let canvas = $state<HTMLCanvasElement>();
	let frame = $state<HTMLDivElement>();
	let frameWidth = $state(0);
	/** The page scrolls in this when zoomed in. */
	let viewport = $state<HTMLDivElement>();
	/** How far the page is zoomed in, the page fitted to the view at 1. */
	let zoom = $state(1);
	/** The template page's size in points, known once it is drawn. */
	let page = $state<{ width: number; height: number }>();
	let rendering = $state(false);
	/** The element picked last: highlighted, and moved by the arrow keys. */
	let selected = $state<string>();
	/** The template's page off screen, to tell where it prints. */
	let pictures = $state.raw<TemplatePicture[]>([]);

	const aspect = $derived(page ? page.width / page.height : 595 / 842);
	const pageWidth = $derived(page?.width ?? 595);
	/** The layout as it will print: codes at least their minimum size on this template. */
	const placed = $derived(withMinimumSizes({ document: kind, layout, pageWidth }));
	/** The smallest side of the document's code, in millimetres, for the hint. */
	const codeMinimum = $derived(
		elements.flatMap(({ spec }) => (spec.shape === 'square' ? [spec.minSide] : [])).at(0)
	);
	/** The room every element keeps along the page's edges, against printers cutting them off. */
	const margin = $derived(pageMargin(page ?? { width: 595, height: 842 }));
	/** Pixels per point, so texts show at the size they will print. */
	const scale = $derived(page ? frameWidth / page.width : 1);

	// The template read once, for the check of what prints over its own print
	$effect(() => {
		if (!templateUrl) return;
		templatePictures({ source: { url: templateUrl } })
			.then((rendered) => (pictures = rendered))
			.catch((error) => logger.warn('Could not read the template for the checks', error));
	});

	$effect(() => {
		const target = canvas;
		const width = frameWidth;
		if (!target || !templateUrl || width === 0) return;
		rendering = true;
		renderTemplatePage({ url: templateUrl, canvas: target, cssWidth: width, page: 0 })
			.then((drawn) => (page = { width: drawn.width, height: drawn.height }))
			.catch((error) => {
				logger.error('Could not draw the template', error);
				toast.error(m.certificateLayoutTemplateError());
			})
			.finally(() => (rendering = false));
	});

	/** The element being dragged or resized, where the pointer started and its placement then. */
	let drag: {
		id: string;
		shape: 'text' | 'box' | 'square';
		resize: boolean;
		x: number;
		y: number;
		start: Placement;
		/** A code's smallest size, as a fraction of the page's width. */
		minSize?: number;
	} | null = null;

	// fallow-ignore-next-line complexity
	function begin({
		event,
		id,
		resize = false
	}: {
		event: PointerEvent;
		id: string;
		resize?: boolean;
	}) {
		const spec = elements.find((element) => element.id === id)?.spec;
		if (!spec) return;
		event.preventDefault();
		event.stopPropagation();
		frame?.setPointerCapture(event.pointerId);
		const start = $state.snapshot(placed[id]);
		const minSize =
			spec.shape === 'square' ? minSquareSize({ minSide: spec.minSide, pageWidth }) : undefined;
		selected = id;
		drag = {
			id,
			shape: spec.shape,
			resize,
			x: event.clientX,
			y: event.clientY,
			start,
			minSize
		};
	}

	/** Moving and resizing, for the elements that can be resized. */
	function dragHandlers(id: string) {
		return {
			onmove: (event: PointerEvent) => begin({ event, id }),
			onresize: (event: PointerEvent) => begin({ event, id, resize: true })
		};
	}

	/** Where the dragged element lines up with another, drawn as guides while it is dragged. */
	let guides = $state<SnapGuides>({ vertical: [], horizontal: [] });

	/** How near an edge snaps (1.5 mm) and the grid it moves on otherwise (1 mm), as page fractions. */
	const snapSteps = $derived.by(() => {
		const size = page ?? { width: 595, height: 842 };
		const along = (millimetres: number) => ({
			x: (millimetres * POINTS_PER_MM) / size.width,
			y: (millimetres * POINTS_PER_MM) / size.height
		});
		return { threshold: along(1.5), grid: along(1) };
	});

	/**
	 * `next` lined up with the other elements on the page, or on the grid (`#lib/helpers/layoutSnap`);
	 * a code keeps the size it was dragged to.
	 */
	function snapped({ next, active }: { next: Placement; active: NonNullable<typeof drag> }) {
		const others = onPage
			.filter((element) => element.id !== active.id)
			.map((element) => placementRect({ ...element, aspect }));
		const { shape, resize } = active;
		if (resize && shape === 'square')
			return { placement: next, guides: { vertical: [], horizontal: [] } };
		const snap = snapRect({
			rect: placementRect({ shape, placement: next, aspect }),
			others,
			steps: snapSteps,
			resize
		});
		const shift = { shape, start: next, dx: snap.dx, dy: snap.dy, aspect, margin };
		const placement = resize ? resizePlacement(shift) : movePlacement(shift);
		return { placement, guides: snap.guides };
	}

	// fallow-ignore-next-line complexity
	function follow(event: PointerEvent) {
		if (!drag || !frame) return;
		const rect = frame.getBoundingClientRect();
		const dx = (event.clientX - drag.x) / rect.width;
		const dy = (event.clientY - drag.y) / rect.height;
		const dragged = dragPlacement({
			shape: drag.shape,
			start: drag.start,
			resize: drag.resize,
			dx,
			dy,
			aspect,
			minSize: drag.minSize,
			margin
		});
		// Alt places freely
		const lined = event.altKey
			? { placement: dragged, guides: { vertical: [], horizontal: [] } }
			: snapped({ next: dragged, active: drag });
		guides = lined.guides;
		layout[drag.id] = lined.placement;
	}

	function end(event: PointerEvent) {
		if (frame?.hasPointerCapture(event.pointerId)) frame.releasePointerCapture(event.pointerId);
		drag = null;
		guides = { vertical: [], horizontal: [] };
	}

	/**
	 * Moves the picked element by the arrow keys: half a millimetre, five with Shift, as far as the
	 * page lets it. Key handling only; the steps are `arrowStep`'s, tested there.
	 */
	// fallow-ignore-next-line complexity
	function nudge(event: KeyboardEvent) {
		const id = selected;
		const step = arrowStep(event);
		const spec = elements.find((element) => element.id === id)?.spec;
		// only while an element of the page has the focus, not a list or a field of the panel
		const onPage = event.target instanceof Node && !!frame?.contains(event.target);
		if (!id || !step || !spec || !onPage) return;
		event.preventDefault();
		const size = page ?? { width: 595, height: 842 };
		layout[id] = movePlacement({
			shape: spec.shape,
			start: placed[id],
			dx: (step.x * POINTS_PER_MM) / size.width,
			dy: (step.y * POINTS_PER_MM) / size.height,
			aspect,
			margin
		});
	}

	/** Picks an element from the list of problems. */
	async function selectElement(id: string) {
		selected = id;
		// zoomed in, the element may be out of view
		await tick();
		frame
			?.querySelector('[aria-pressed="true"]')
			?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
	}

	/**
	 * Zooms one step in or out, keeping the spot `anchor` (pixels into the view, its middle unless
	 * given) where it was.
	 */
	async function zoomBy({ step, anchor }: { step: 1 | -1; anchor?: { x: number; y: number } }) {
		const next = zoomStep({ zoom, step });
		if (next === zoom || !viewport) return;
		const view = viewport;
		const at = anchor ?? { x: view.clientWidth / 2, y: view.clientHeight / 2 };
		const factor = next / zoom;
		const scroll = { left: view.scrollLeft, top: view.scrollTop };
		zoom = next;
		await tick();
		view.scrollLeft = scrollKeeping({ scroll: scroll.left, anchor: at.x, factor });
		view.scrollTop = scrollKeeping({ scroll: scroll.top, anchor: at.y, factor });
	}

	/** Ctrl or ⌘ with the wheel zooms at the pointer, as in other editors. The maths: `layoutZoom`. */
	// fallow-ignore-next-line complexity
	function wheelZoom(event: WheelEvent) {
		if (!(event.ctrlKey || event.metaKey) || !viewport) return;
		event.preventDefault();
		const rect = viewport.getBoundingClientRect();
		void zoomBy({
			step: event.deltaY < 0 ? 1 : -1,
			anchor: { x: event.clientX - rect.left, y: event.clientY - rect.top }
		});
	}

	/** Switches what is put in for a person to read on or off; its place is kept. */
	function show(id: string, shown: boolean) {
		layout[id] = withHidden({ placement: layout[id], hidden: !shown });
		if (!shown && selected === id) selected = undefined;
	}

	function resizeFont(id: string, step: number) {
		const placement = layout[id];
		if ('size' in placement) layout[id] = resizeText({ start: placement, step });
	}

	let printing = $state(false);
	async function print() {
		printing = true;
		try {
			await testPrint($state.snapshot(placed));
		} catch (error) {
			logger.error('Test print failed', error);
		} finally {
			printing = false;
		}
	}

	async function save() {
		// Selecting the layouts puts the saved ones into the cache, where the test prints and the
		// next editor read them.
		const promise = Promise.resolve(
			client.mutate.setDocumentLayout({
				__args: { conferenceId, document: kind, layout: $state.snapshot(placed) },
				documentLayouts: true
			})
		);
		toast.promise(promise, genericPromiseToastMessages);
		await promise;
		open = false;
		onclose();
	}

	const label = (id: string) => (isLayoutElement(id) ? elementLabel[id]() : id);
	const sample = (id: string) =>
		id === 'sessions' ? certificateSessions : isLayoutElement(id) ? elementSample[id]() : [];

	// The elements by shape, each with its current placement in that shape.
	const byShape = $derived(elementsByShape({ elements: shown, layout: placed }));
	const texts = $derived(byShape.texts);
	const insertions = $derived(insertionsOf({ elements: shown, layout: placed }));
	const boxes = $derived(byShape.boxes);
	const squares = $derived(byShape.squares);
	/** What would print unreadably: parts over each other or over the template's print. */
	const problems = $derived(
		checkLayout({ document: kind, layout: placed, pictures, lines: sample })
	);
	/** The code could not be read any more: saving waits until it is fixed. */
	const unreadable = $derived(problems.some(({ breaks }) => breaks));
	/** Everything on the page, to line a dragged element up with. */
	const onPage = $derived([
		...texts.map(({ id, placement }) => ({ id, shape: 'text' as const, placement })),
		...boxes.map(({ id, placement }) => ({ id, shape: 'box' as const, placement })),
		...squares.map(({ id, placement }) => ({ id, shape: 'square' as const, placement }))
	]);
</script>

<svelte:window onkeydown={nudge} />

<Modal bind:open {title} fullWidth {onclose}>
	<div class="grid w-[min(94vw,92rem)] max-w-full gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
		<!-- The page and the parts placed on it; positions are fractions of the page. -->
		<div class="flex min-w-0 flex-col items-center gap-3">
			<div class="flex w-full justify-center">
				<LayoutZoom {zoom} onzoom={(step) => zoomBy({ step })} />
			</div>
			<!-- the page fitted to the view, larger zoomed in, scrolling in it -->
			<div
				bind:this={viewport}
				class="w-full overflow-auto"
				style="max-height: calc(100dvh - 15rem);"
				onwheel={wheelZoom}
			>
				<div
					bind:this={frame}
					bind:clientWidth={frameWidth}
					class="border-base-300 relative mx-auto touch-none border bg-white shadow-sm select-none"
					style="aspect-ratio: {aspect}; width: calc(min(100%, (100dvh - 15rem) * {aspect}) * {zoom});"
					role="application"
					aria-label={title}
					onpointermove={follow}
					onpointerup={end}
					onpointercancel={end}
				>
					<canvas bind:this={canvas} class="absolute inset-0 h-full w-full"></canvas>
					<!-- the margin nothing is placed in, kept clear of the printer's edge -->
					<div
						class="border-base-content/25 pointer-events-none absolute border border-dashed"
						style="inset: {margin.y * 100}% {margin.x * 100}%;"
						aria-hidden="true"
					></div>
					<LayoutGuides {guides} />
					{#if rendering}
						<div class="absolute inset-0 flex items-center justify-center">
							<span class="loading loading-spinner loading-lg text-primary"></span>
						</div>
					{/if}

					{#each texts as { id, align, placement } (id)}
						<LayoutTextElement
							label={label(id)}
							{placement}
							{align}
							lines={sample(id)}
							{scale}
							selected={selected === id}
							onselect={() => (selected = id)}
							onmove={(event) => begin({ event, id })}
						/>
					{/each}
					{#each boxes as { id, placement } (id)}
						<LayoutBoxElement
							label={label(id)}
							{placement}
							lines={sample(id)}
							{scale}
							selected={selected === id}
							onselect={() => (selected = id)}
							{...dragHandlers(id)}
						/>
					{/each}
					{#each squares as { id, placement } (id)}
						<LayoutSquareElement
							label={label(id)}
							{placement}
							captions={sample(id)}
							{scale}
							selected={selected === id}
							onselect={() => (selected = id)}
							{...dragHandlers(id)}
						/>
					{/each}
				</div>
			</div>
		</div>

		<!-- What can be set, and what the placement means for reading it -->
		<aside
			class="flex min-w-0 flex-col gap-5 lg:max-h-[calc(100dvh-12rem)] lg:overflow-y-auto lg:pr-1"
		>
			{#if withoutSessions}
				<div role="note" class="alert alert-info alert-soft text-sm">
					<i aria-hidden="true" class="ph-duotone ph-list-checks"></i>
					<span>{m.certificateLayoutNoSessions()}</span>
					<a
						class="btn btn-sm btn-ghost"
						href={resolve('/(authenticated)/dashboard/[conferenceId]/team/attendance', {
							conferenceId
						})}
					>
						{m.certificateLayoutNoSessionsLink()}
						<i aria-hidden="true" class="ph-duotone ph-arrow-right"></i>
					</a>
				</div>
			{/if}

			<LayoutProblems {problems} {label} onselect={selectElement} />

			<LayoutInsertions
				insertions={insertions.map((insertion) => ({ ...insertion, label: label(insertion.id) }))}
				onchange={show}
			/>

			{#if texts.length > 0}
				<LayoutFontSizes
					texts={texts.map(({ id, placement }) => ({ id, label: label(id), size: placement.size }))}
					onstep={resizeFont}
				/>
			{/if}

			<LayoutHowTo {withoutSessions} {codeMinimum} />
		</aside>
	</div>

	{#snippet action()}
		<button type="button" class="btn btn-ghost" onclick={() => (layout = defaultLayout(kind))}>
			<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
			{m.certificateLayoutReset()}
		</button>
		<button type="button" class="btn" disabled={printing || !templateUrl} onclick={print}>
			<i aria-hidden="true" class="ph-fill {printing ? 'ph-spinner-gap animate-spin' : 'ph-flask'}"
			></i>
			{m.postalTemplateTest()}
		</button>
		<span
			class={unreadable ? 'tooltip tooltip-left' : ''}
			data-tip={unreadable ? m.documentLayoutProblemsBlockSave() : undefined}
		>
			<button type="button" class="btn btn-primary" disabled={unreadable} onclick={save}>
				<i aria-hidden="true" class="ph-fill ph-floppy-disk"></i>
				{m.save()}
			</button>
		</span>
	{/snippet}
</Modal>
