<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { toast } from 'svelte-sonner';
	import Kbd from '#lib/components/Kbd.svelte';
	import ScanFlowPage from '#lib/components/scanner/ScanFlowPage.svelte';
	import {
		createScannedUserFlow,
		type StatusChange
	} from '#lib/components/scanner/scannedUserFlow.svelte.js';
	import type { PageProps } from './$types';
	import { confirmAllChange, scannedUserWithStatus } from './postalConfirm';
	import { ofAgeAtConference } from '#lib/helpers/ageChecker';
	import { untrack } from 'svelte';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';
	import PaperBatch from './PaperBatch.svelte';
	import LoadBoundary from '#lib/components/LoadBoundary.svelte';
	import PageScanner from './PageScanner.svelte';
	import PostalModeTabs from './PostalModeTabs.svelte';
	import PostalPersonCard from './PostalPersonCard.svelte';
	import { openingMode, type PostalMode } from './postalMode';
	import { fetchPostalStatus, postalStatusFields } from './postalStatus';
	import ShipmentsHint from './ShipmentsHint.svelte';

	let { params: routeParams }: PageProps = $props();

	const conference = $derived(
		await client.liveQuery.conference({
			__args: { id: routeParams.conferenceId },
			id: true,
			startConference: true
		})
	);

	/** Whether a person born on `dateOfBirth` still needs a guardian's consent at the conference. */
	const needsGuardian = (dateOfBirth: Date | string | undefined | null) =>
		!ofAgeAtConference({ startConference: conference?.startConference, dateOfBirth });

	/** The postal paperwork we are here to tick off. */
	const flow = createScannedUserFlow((userId) =>
		fetchPostalStatus({ conferenceId: routeParams.conferenceId, userId })
	);

	// --- Actions ---

	const changeAdministrativestatusEnum = ({
		statusId,
		userId,
		change
	}: {
		statusId: string | undefined;
		userId: string | undefined;
		change: StatusChange;
	}) =>
		flow.changeStatus({
			userId,
			write: (userId) =>
				client.mutate.upsertConferenceParticipant({
					__args: { ...change, id: statusId, conferenceId: routeParams.conferenceId, userId },
					...postalStatusFields
				})
		});

	// --- The page's three jobs, a tab each (`postalMode`) ---

	const storedMode = createPersistedState<unknown>({
		key: 'postalRegistrationMode',
		initial: 'person'
	});
	let mode = $state<PostalMode>(
		untrack(() => openingMode({ stored: storedMode.current, personInLink: !!flow.queryUserId }))
	);

	function open(next: PostalMode) {
		mode = next;
		storedMode.current = next;
	}

	// a person opened from elsewhere (the command palette, a link) is shown whatever tab was open
	$effect(() => {
		if (flow.queryUserId) untrack(() => (mode = 'person'));
	});

	const confirmAllStatuses = () =>
		flow.runExclusive(async () => {
			const scanned = scannedUserWithStatus(flow.data);
			if (!scanned) {
				toast.error(m.userNotFound());
				return;
			}

			await changeAdministrativestatusEnum({
				statusId: scanned.status.id,
				userId: scanned.user.id,
				change: confirmAllChange({
					startConference: conference?.startConference,
					birthday: scanned.user.birthday
				})
			});
		});
</script>

<div class="flex w-full min-w-0 flex-col md:p-10">
	<PostalModeTabs {mode} onopen={open} />

	<!-- what the mailbox should bring, whichever way the post is worked through -->
	<div class="mb-4 empty:hidden">
		<LoadBoundary pendingClass="hidden">
			<ShipmentsHint conferenceId={routeParams.conferenceId} />
		</LoadBoundary>
	</div>

	{#if mode === 'pages'}
		<PageScanner conferenceId={routeParams.conferenceId} />
	{:else if mode === 'files'}
		<PaperBatch conferenceId={routeParams.conferenceId} />
	{:else}
		<ScanFlowPage
			{flow}
			conferenceId={routeParams.conferenceId}
			barcodeFormats={['qr_code']}
			acceptance={{
				conferenceId: routeParams.conferenceId,
				kinds: ['print'],
				printedNametags: false
			}}
			persistKey="useCameraForPostalRegistration"
			notFoundMessage={m.userNotFoundForPostalRegistration()}
			drawerTitle={m.postalRegistration()}
			drawerIcon="ph-envelope-simple"
			confirmLabel={m.confirmAll()}
			onConfirm={confirmAllStatuses}
			onClose={() => flow.reset()}
		>
			{#snippet description()}
				{m.scanPostalRegistrationCode()}
				<Kbd hotkey="alt+a" size="xs" />
				{m.scanPostalRegistrationCodeHotkeyConfirmAll()}
				<Kbd hotkey="alt+1" size="xs" />, <Kbd hotkey="alt+2" size="xs" />, <Kbd
					hotkey="alt+3"
					size="xs"
				/>
				{m.scanPostalRegistrationCodeHotkeyMedia()}
			{/snippet}

			{#snippet children(user, status)}
				<PostalPersonCard
					conferenceId={routeParams.conferenceId}
					{user}
					{status}
					guardianNeeded={needsGuardian(user.birthday)}
					change={(change: StatusChange) =>
						changeAdministrativestatusEnum({ statusId: status?.id, userId: user.id, change })}
				/>
			{/snippet}
		</ScanFlowPage>
	{/if}
</div>
