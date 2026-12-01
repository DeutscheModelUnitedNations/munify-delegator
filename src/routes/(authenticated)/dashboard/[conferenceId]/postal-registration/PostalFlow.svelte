<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import ShownFlowStep from '#lib/components/flowSteps/ShownFlowStep.svelte';
	import type { StepLook } from '#lib/components/flowSteps/shownSteps';
	import { setFlowInteraction } from '#lib/components/flowSteps/flowInteraction';
	import { postalRegistrationTexts } from '#lib/helpers/postalRegistrationTexts';
	import { postalShipmentOf } from '#lib/helpers/postalShipment';
	import { errorToastMessage } from '#lib/utils/toast';
	import { logger } from '#lib/logger';
	import AddressBox from './AddressBox.svelte';
	import AgeQuestion from './AgeQuestion.svelte';
	import DetailsCheck from './DetailsCheck.svelte';
	import DownloadBox from './DownloadBox.svelte';
	import PostalArrival from './PostalArrival.svelte';
	import PostalInfo from './PostalInfo.svelte';
	import SendingHints from './SendingHints.svelte';
	import { detailsFingerprint, detailsSummary } from './postalDetails';
	import {
		fetchPostalProgress,
		savePostalProgress,
		type PostalProgressUpdate
	} from './postalProgress';
	import { postalSteps, type PostalStep } from './postalSteps';

	/**
	 * The postal registration, step by step as the application is: what it is about, checking one's
	 * details and age, how to send the documents, the download and the address, and then waiting for
	 * them to arrive.
	 */
	interface Props {
		userId: string;
		conferenceId: string;
		/** Supervisors take no part in the chats. */
		canMessage: boolean;
	}

	let { userId, conferenceId, canMessage }: Props = $props();

	// Set by the first click or key press, after which opened steps scroll to view. Before
	// the first `await`, after which no context can be set.
	let started = $state(false);
	setFlowInteraction({
		get started() {
			return started;
		}
	});

	// Where they left off, once: reopening a step does not undo what is kept.
	const keptProgress = fetchPostalProgress(untrack(() => ({ userId, conferenceId })));

	const [conference, user, [participant]] = $derived(
		await Promise.all([
			client.liveQuery.conference({
				__args: { id: conferenceId },
				startConference: true,
				postalLostAfterDays: true,
				postalDeadline: true,
				timezone: true
			}),
			client.liveQuery.user({
				__args: { id: userId },
				givenName: true,
				familyName: true,
				street: true,
				apartment: true,
				zip: true,
				city: true,
				country: true,
				birthday: true
			}),
			client.liveQuery.conferenceParticipants({
				__args: { where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } } },
				postalSentAt: true,
				postalSentById: true,
				postalArrivedAt: true
			})
		])
	);
	const sentAt = $derived(participant?.postalSentAt ?? null);
	const arrivedAt = $derived(participant?.postalArrivedAt ?? null);
	const sentByOther = $derived(
		!!participant?.postalSentById && participant.postalSentById !== userId
	);
	const shipment = $derived(
		postalShipmentOf({ sentAt, arrivedAt, lostAfterDays: conference.postalLostAfterDays })
	);

	const onDate = (date: Date | null | undefined) =>
		date ? new Date(date).toLocaleDateString(getLocale()) : '';

	const texts = $derived(
		postalRegistrationTexts({
			birthday: user.birthday,
			startConference: conference.startConference,
			conferenceStart: onDate(conference.startConference)
		})
	);
	const details = $derived(detailsFingerprint(user));

	const kept = await keptProgress;
	let read = $state(kept.read);
	let confirmedDetails = $state(kept.confirmedDetails);
	let confirmedOfAge = $state(kept.confirmedOfAge);
	let hintsSeen = $state(kept.hintsSeen);

	function keep(progress: PostalProgressUpdate) {
		if (kept.recorded) void savePostalProgress({ conferenceId, progress });
	}

	function confirmRead() {
		read = true;
		keep({ infoRead: true });
	}

	function confirmDetails() {
		confirmedDetails = details;
		keep({ confirmedDetails: details });
	}

	async function reportSent(sent: boolean) {
		try {
			await client.mutate.reportPostalSent({ __args: { conferenceId, sent } });
		} catch (error) {
			logger.warn('Reporting the postal documents as sent failed', error);
			toast.error(errorToastMessage(error));
		}
	}

	function confirmAge() {
		confirmedOfAge = texts.age?.ofAge;
		keep({ confirmedOfAge: texts.age?.ofAge });
	}

	const steps = $derived(
		postalSteps({
			read,
			details,
			confirmedDetails,
			ofAge: texts.age?.ofAge,
			confirmedOfAge,
			hintsSeen,
			sent: !!sentAt,
			arrived: !!arrivedAt
		})
	);

	/** Coming back, the open step may be far down the page. */
	function showOpenStep(list: HTMLElement) {
		if (untrack(() => steps.shown.length) > 1) {
			list.lastElementChild?.scrollIntoView({ block: 'nearest' });
		}
	}

	/** Every step's heading, what it says once it is done, and how it is opened again. */
	const lookAgain = { editLabel: m.postalRegistrationLookAgain(), editIcon: 'eye' };
	const looks: Record<PostalStep, StepLook> = $derived({
		info: {
			title: m.postalRegistrationInfoTitle(),
			summary: m.postalRegistrationInfoRead(),
			reopen: () => (read = false),
			...lookAgain
		},
		details: {
			title: m.postalRegistrationDetailsTitle(),
			summary: detailsSummary(user),
			reopen: () => (confirmedDetails = undefined)
		},
		age: {
			title: m.postalRegistrationAgeTitle(),
			summary: texts.age?.summary ?? '',
			reopen: () => (confirmedOfAge = undefined)
		},
		hints: {
			title: m.postalRegistrationHintsTitle(),
			summary: m.postalRegistrationHintsSeen(),
			reopen: () => (hintsSeen = false),
			...lookAgain
		},
		send: {
			title: m.postalRegistrationSendTitle(),
			summary: sentAt
				? sentByOther
					? m.postalSentReportedBySupervisor({ date: onDate(sentAt) })
					: m.postalSentReported({ date: onDate(sentAt) })
				: m.postalShipmentArrived(),
			reopen: arrivedAt ? undefined : () => void reportSent(false),
			editLabel: m.postalSentUndo(),
			editIcon: 'arrow-u-up-left'
		},
		arrival: { title: m.postalArrivalTitle(), summary: '' }
	});
</script>

<ol
	class="flex flex-col"
	{@attach showOpenStep}
	onclickcapture={() => (started = true)}
	onkeydowncapture={() => (started = true)}
>
	<!-- One by one rather than in an `each`, whose removed steps stay in the page -->
	{@render frame({ step: 'info', content: info })}
	{@render frame({ step: 'details', content: check })}
	{@render frame({ step: 'age', content: age })}
	{@render frame({ step: 'hints', content: hints })}
	{@render frame({ step: 'send', content: send })}
	{@render frame({ step: 'arrival', content: arrival })}
</ol>

{#snippet frame({ step, content }: { step: PostalStep; content: Snippet })}
	<ShownFlowStep entry={steps.shown.find((shown) => shown.step === step)} look={looks[step]}>
		{@render content()}
	</ShownFlowStep>
{/snippet}

{#snippet info()}
	<PostalInfo
		documents={texts.documents}
		deadline={conference.postalDeadline ?? null}
		timezone={conference.timezone}
		onRead={confirmRead}
	/>
{/snippet}

{#snippet check()}
	<DetailsCheck details={user} complete={details !== undefined} onConfirm={confirmDetails} />
{/snippet}

{#snippet age()}
	{#if texts.age}
		<AgeQuestion age={texts.age} birthday={onDate(user.birthday)} onConfirm={confirmAge} />
	{/if}
{/snippet}

{#snippet hints()}
	<SendingHints onDone={() => (hintsSeen = true)} />
{/snippet}

{#snippet sending()}
	<div class="grid items-start gap-8 lg:grid-cols-2">
		<DownloadBox {userId} {conferenceId} details={user} warning={texts.warning} />
		<AddressBox {conferenceId} whereTo={texts.whereTo} />
	</div>
{/snippet}

{#snippet send()}
	{@render sending()}
	<div class="border-base-300 mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
		<p class="text-base-content/70 text-sm">{m.postalReportSentHint()}</p>
		<button type="button" class="btn btn-primary" onclick={() => reportSent(true)}>
			<i aria-hidden="true" class="ph-bold ph-check"></i>
			{m.postalReportSent()}
		</button>
	</div>
{/snippet}

{#snippet arrival()}
	<PostalArrival
		{conferenceId}
		{shipment}
		{sentAt}
		{arrivedAt}
		lostAfterDays={conference.postalLostAfterDays}
		{canMessage}
		{sending}
	/>
{/snippet}
