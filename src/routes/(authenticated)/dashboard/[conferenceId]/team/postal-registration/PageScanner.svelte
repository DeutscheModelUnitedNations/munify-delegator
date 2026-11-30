<script lang="ts">
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { Dialog } from 'bits-ui';
	import { m } from '#lib/paraglide/messages';
	import BarcodeScanner from '#lib/components/scanner/BarcodeScanner.svelte';
	import type { CameraPage } from '#lib/components/scanner/pageCamera.svelte';
	import SlidePanel from '#lib/components/SlidePanel.svelte';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';
	import {
		logSummary,
		nameOfUser,
		storedLog,
		takeCameraPage,
		unreadPhotoEntry,
		type CameraLogEntry
	} from './cameraIntake';
	import CameraLog from './CameraLog.svelte';

	/**
	 * The phone as a scanner for a stack of pages (`pageCamera`): it lies over the stack, each page slid
	 * under it is photographed, read and kept as the person's scan. On a phone the camera takes the
	 * whole screen while it runs, with what was read so far above it; the pages to look at open from
	 * there. The list is kept in the browser, so a reload or a phone gone to sleep loses none, until a
	 * new stack is begun.
	 */
	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const LOG_LENGTH = 200;
	const kept = createPersistedState<unknown>({
		key: `postalRegistrationCameraLog:${untrack(() => conferenceId)}`,
		initial: []
	});
	const restored = storedLog(kept.current);
	/** The pages the camera read, the latest first. */
	let cameraLog = $state<CameraLogEntry[]>(restored);
	/** Lines listed so far, which number the next. */
	let logged = Math.max(0, ...restored.map(({ id }) => id));
	const summary = $derived(logSummary(cameraLog));

	function list(entry: CameraLogEntry) {
		cameraLog = [entry, ...cameraLog].slice(0, LOG_LENGTH);
		kept.current = cameraLog;
	}

	/** The camera's pages are kept one after the other, in the order they were read. */
	let keeping: Promise<unknown> = Promise.resolve();

	/** Keeps a page the camera read and lists it; answers what the camera has to say of it. */
	async function keepPage(page: CameraPage) {
		const taken = await takeCameraPage({ page, conferenceId });
		list({ ...taken, id: ++logged, name: await nameOfUser(taken.userId) });
		return taken.newProblem ? taken.problem : undefined;
	}

	function takePage(page: CameraPage) {
		const done = keeping.then(() => keepPage(page));
		keeping = done.catch(() => undefined);
		return done;
	}

	/** Lists a photo the camera took that came to no page. */
	const listUnreadPhoto = (problem: string) => list(unreadPhotoEntry({ id: ++logged, problem }));

	/** On a phone the running camera takes the whole screen. */
	const wide = new MediaQuery('width >= 48rem');
	let scanner = $state<BarcodeScanner>();
	/** Whether the stack was said to be done: the camera is off and what came of it is shown. */
	let finished = $state(false);
	let problemsOpen = $state(false);

	function finish() {
		scanner?.stopCamera();
		problemsOpen = false;
		finished = true;
	}

	function newStack() {
		cameraLog = [];
		kept.current = [];
		logged = 0;
		finished = false;
	}
</script>

{#snippet counts({ dark }: { dark: boolean })}
	<span class="badge badge-lg {dark ? 'border-none bg-white/15 text-white' : 'badge-ghost'}">
		{m.paperSessionPages({ count: summary.pages })}
	</span>
	<span
		class="badge badge-lg {dark
			? 'border-none bg-white/15 text-white'
			: 'badge-success badge-soft'}"
	>
		{m.paperSessionStored({ count: summary.stored })}
	</span>
	{#if summary.problems > 0}
		<button
			type="button"
			class="btn btn-sm btn-error rounded-full"
			onclick={() => (problemsOpen = true)}
		>
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			{m.paperSessionProblems({ count: summary.problems })}
		</button>
	{/if}
{/snippet}

{#snippet fillBar()}
	<!-- above the picture while it takes the whole screen: what was read, the way out -->
	<div class="flex items-center gap-2 px-3 py-2 text-white" role="status">
		<div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
			{@render counts({ dark: true })}
		</div>
		<button type="button" class="btn btn-sm btn-primary" onclick={finish}>
			<i aria-hidden="true" class="ph-duotone ph-check"></i>
			{m.paperSessionDone()}
		</button>
	</div>
{/snippet}

<div class="flex w-full min-w-0 flex-col gap-4">
	{#if finished}
		<section
			class="rounded-box bg-base-200 flex flex-col gap-3 p-4"
			aria-label={m.paperSessionSummaryTitle()}
		>
			<h2 class="text-lg font-bold">{m.paperSessionSummaryTitle()}</h2>
			<div class="flex flex-wrap gap-2">
				<span class="badge badge-lg badge-ghost"
					>{m.paperSessionPages({ count: summary.pages })}</span
				>
				<span class="badge badge-lg badge-success badge-soft">
					{m.paperSessionStored({ count: summary.stored })}
				</span>
				{#if summary.known > 0}
					<span class="badge badge-lg badge-ghost"
						>{m.paperBatchKnown({ count: summary.known })}</span
					>
				{/if}
				{#if summary.problems > 0}
					<span class="badge badge-lg badge-error badge-soft">
						{m.paperSessionProblems({ count: summary.problems })}
					</span>
				{/if}
			</div>
			{#if summary.problems > 0}
				<p class="text-base-content/70 text-sm">{m.paperSessionSummaryHint()}</p>
			{/if}
			<div class="flex flex-wrap gap-2">
				<button type="button" class="btn btn-primary" onclick={() => (finished = false)}>
					<i aria-hidden="true" class="ph-duotone ph-camera"></i>
					{m.paperSessionContinue()}
				</button>
				<button type="button" class="btn" onclick={newStack}>
					<i aria-hidden="true" class="ph-duotone ph-stack-plus"></i>
					{m.paperSessionNew()}
				</button>
			</div>
		</section>
	{:else}
		<p class="text-base-content/70 text-sm leading-relaxed">{m.paperScanIntro()}</p>
		{#if wide.current && summary.pages > 0}
			<div class="flex flex-wrap items-center gap-2" role="status">
				{@render counts({ dark: false })}
				<button type="button" class="btn btn-sm btn-primary ml-auto" onclick={finish}>
					<i aria-hidden="true" class="ph-duotone ph-check"></i>
					{m.paperSessionDone()}
				</button>
			</div>
		{/if}
		<div data-tour="team.postalRegistration.pages">
			<BarcodeScanner
				bind:this={scanner}
				scannedCode={null}
				barcodeFormats={['qr_code']}
				acceptance={{ conferenceId, kinds: ['print'], printedNametags: false }}
				persistKey="postalRegistrationPageCamera"
				{conferenceId}
				search={false}
				{takePage}
				onPageProblem={listUnreadPhoto}
				fill={!wide.current}
				{fillBar}
				scanPromptText={m.paperScanPrompt()}
			/>
		</div>
	{/if}

	<CameraLog entries={cameraLog} />
</div>

<SlidePanel
	bind:open={problemsOpen}
	direction="bottom"
	class="rounded-t-box max-h-[80dvh] overflow-y-auto p-4"
>
	<div class="mb-2 flex items-center justify-between gap-2">
		<Dialog.Title class="text-lg font-bold">{m.paperSessionProblemsTitle()}</Dialog.Title>
		<Dialog.Close class="btn btn-square btn-ghost btn-sm" aria-label={m.close()}>
			<i aria-hidden="true" class="ph-duotone ph-x text-lg"></i>
		</Dialog.Close>
	</div>
	<CameraLog entries={cameraLog.filter(({ problem }) => problem)} bare />
</SlidePanel>
