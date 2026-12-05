<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import ShownFlowStep from '#lib/components/flowSteps/ShownFlowStep.svelte';
	import type { StepLook } from '#lib/components/flowSteps/shownSteps';
	import { trackFlowStart } from '#lib/components/flowSteps/flowStart.svelte.js';
	import { postalRegistrationTexts } from '#lib/helpers/postalRegistrationTexts';
	import { postalShipmentOf } from '#lib/helpers/postalShipment';
	import { logger } from '#lib/logger';
	import AddressBox from './AddressBox.svelte';
	import AgeQuestion from './AgeQuestion.svelte';
	import DetailsCheck from './DetailsCheck.svelte';
	import DownloadBox from './DownloadBox.svelte';
	import PostalArrival from './PostalArrival.svelte';
	import PostalInfo from './PostalInfo.svelte';
	import SendingHints from './SendingHints.svelte';
	import { DETAILS_FIELDS, detailsSummary } from './postalDetails';
	import { fetchPostalProgress } from './postalProgress';
	import { createKeptSteps } from './keptSteps.svelte.js';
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
	const flow = trackFlowStart();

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
			client.liveQuery.user({ __args: { id: userId }, ...DETAILS_FIELDS }),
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

	const kept = await keptProgress;
	const progress = createKeptSteps({
		kept,
		conferenceId: untrack(() => conferenceId),
		user: () => user,
		ofAge: () => texts.age?.ofAge
	});
	let hintsSeen = $state(kept.hintsSeen);

	async function reportSent(sent: boolean) {
		try {
			await client.mutate.reportPostalSent({ __args: { conferenceId, sent } });
		} catch (error) {
			logger.warn('Reporting the postal documents as sent failed', error);
		}
	}

	const steps = $derived(
		postalSteps({
			read: progress.read,
			details: progress.details,
			confirmedDetails: progress.confirmedDetails,
			ofAge: texts.age?.ofAge,
			confirmedOfAge: progress.confirmedOfAge,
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
			reopen: progress.reopenInfo,
			...lookAgain
		},
		details: {
			title: m.postalRegistrationDetailsTitle(),
			summary: detailsSummary(user),
			reopen: progress.reopenDetails
		},
		age: {
			title: m.postalRegistrationAgeTitle(),
			summary: texts.age?.summary ?? '',
			reopen: progress.reopenAge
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
	onclickcapture={() => flow.start()}
	onkeydowncapture={() => flow.start()}
>
	<!-- One by one rather than in an `each`, whose removed steps stay in the page -->
	<ShownFlowStep shown={steps.shown} step="info" look={looks.info} children={info} />
	<ShownFlowStep shown={steps.shown} step="details" look={looks.details} children={check} />
	<ShownFlowStep shown={steps.shown} step="age" look={looks.age} children={age} />
	<ShownFlowStep shown={steps.shown} step="hints" look={looks.hints} children={hints} />
	<ShownFlowStep shown={steps.shown} step="send" look={looks.send} children={send} />
	<ShownFlowStep shown={steps.shown} step="arrival" look={looks.arrival} children={arrival} />
</ol>

{#snippet info()}
	<PostalInfo
		documents={texts.documents}
		deadline={conference.postalDeadline ?? null}
		timezone={conference.timezone}
		onRead={progress.confirmRead}
	/>
{/snippet}

{#snippet check()}
	<DetailsCheck details={user} onConfirm={progress.confirmDetails} />
{/snippet}

{#snippet age()}
	<AgeQuestion age={texts.age} birthday={user.birthday} onConfirm={progress.confirmAge} />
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
