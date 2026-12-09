<!--
	@component
	The person's documents on a device in kiosk mode (`docs/architecture/documents.md`, "Kiosk
	mode"): the documents flow where they left off, without downloads, posting or links into their
	account, and at its end the device handed back. Locks once the session ends, whoever ends it:
	the person, the team (from the user card) or nobody touching the device for a while.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import formatNames from '#lib/helpers/formatNames';
	import Modal from '#lib/components/Modal.svelte';
	import DocumentsFlow from '../(authenticated)/dashboard/[conferenceId]/documents/DocumentsFlow.svelte';
	import KioskExit from './KioskExit.svelte';
	import KioskLock from './KioskLock.svelte';
	import { createKioskActivity } from './kioskActivity.svelte.js';

	interface Props {
		sessionId: string;
		userId: string;
		conferenceId: string;
		hasPin: boolean;
	}

	let { sessionId, userId, conferenceId, hasPin }: Props = $props();

	const [session, user, conference] = $derived(
		await Promise.all([
			client.liveQuery.kioskSession({
				__args: { id: sessionId },
				endedAt: true,
				endedReason: true
			}),
			client.liveQuery.user({ __args: { id: userId }, givenName: true, familyName: true }),
			client.liveQuery.conference({ __args: { id: conferenceId }, title: true })
		])
	);

	const activity = createKioskActivity();
	$effect(() => activity.start());

	let finished = $state(false);
	let exitOpen = $state(false);
	let handingBack = $state(false);

	const ended = $derived(finished || activity.idle || !!session.endedAt);

	// Once nobody used the device for a while, asking the server lets it end the session too.
	$effect(() => {
		if (!activity.idle) return;
		void Promise.resolve(client.query.kioskDevice({ state: true })).catch((error: unknown) =>
			logger.warn('Ending the idle kiosk session failed', error)
		);
	});

	async function handBack() {
		handingBack = true;
		try {
			await client.mutate.finishKioskSession();
			finished = true;
		} catch (error) {
			logger.warn('Handing the kiosk device back failed', error);
			finished = true;
		} finally {
			handingBack = false;
		}
	}

	function fullscreen() {
		document.documentElement.requestFullscreen?.().catch((error: unknown) => {
			logger.info('The browser refused fullscreen', error);
		});
	}

	const name = $derived(
		formatNames({
			givenName: user.givenName ?? undefined,
			familyName: user.familyName ?? undefined
		})
	);
</script>

{#if ended}
	<main id="main-content" class="mx-auto flex w-full max-w-3xl flex-col justify-center p-6">
		<KioskLock {hasPin} finished={finished || session.endedReason === 'DONE'} />
	</main>
{:else}
	<div class="flex w-full flex-col">
		<header class="bg-base-200 flex flex-wrap items-center gap-3 px-4 py-3">
			<i aria-hidden="true" class="ph-duotone ph-device-tablet text-primary text-2xl"></i>
			<div class="flex min-w-0 flex-col">
				<span class="truncate font-semibold" data-testid="kiosk-name">{name}</span>
				<span class="truncate text-sm opacity-70">{conference.title}</span>
			</div>
			<div class="ml-auto flex gap-2">
				<button type="button" class="btn btn-ghost btn-sm" onclick={fullscreen}>
					<i aria-hidden="true" class="ph-duotone ph-arrows-out"></i>
					<span class="max-sm:sr-only">{m.kioskFullscreen()}</span>
				</button>
				<button
					type="button"
					class="btn btn-ghost btn-sm"
					onclick={() => (exitOpen = true)}
					data-testid="kiosk-end"
				>
					<i aria-hidden="true" class="ph-duotone ph-lock-key"></i>
					<span class="max-sm:sr-only">{m.kioskForTeam()}</span>
				</button>
			</div>
		</header>
		<main id="main-content" class="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
			<div role="note" class="alert alert-info alert-soft">
				<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
				<span>{m.kioskIntro({ name })}</span>
			</div>
			<DocumentsFlow {userId} {conferenceId} canMessage={false} onReset={() => {}} kiosk={done} />
		</main>
	</div>
{/if}

<Modal bind:open={exitOpen} title={m.kioskForTeam()} closeButton>
	<p class="mb-4">{hasPin ? m.kioskExitWithPin() : m.kioskExitWithoutPin()}</p>
	<KioskExit {hasPin} />
</Modal>

{#snippet done()}
	<div class="flex flex-col gap-4" data-testid="kiosk-done">
		<p>{m.kioskDoneBody()}</p>
		<button
			type="button"
			class="btn btn-primary btn-lg self-start"
			disabled={handingBack}
			onclick={handBack}
			data-testid="kiosk-hand-back"
		>
			<i aria-hidden="true" class="ph-duotone ph-hand-arrow-up"></i>
			{m.kioskHandBackButton()}
		</button>
	</div>
{/snippet}
