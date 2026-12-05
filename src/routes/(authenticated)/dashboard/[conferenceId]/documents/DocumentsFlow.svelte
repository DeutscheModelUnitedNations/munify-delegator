<!--
	@component
	The application documents, step by step: what follows, the printed details, the age, then every
	document the person signs in its order, for a minor the guardian sheet and posting it, then
	everything signed with the PDFs (and where the sheet is). Steps already done
	collapse; reopening one undoes nothing kept.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import ShownFlowStep from '#lib/components/flowSteps/ShownFlowStep.svelte';
	import type { StepLook } from '#lib/components/flowSteps/shownSteps';
	import { trackFlowStart } from '#lib/components/flowSteps/flowStart.svelte.js';
	import Drawer from '#lib/components/Drawer.svelte';
	import DocumentView from '#lib/components/documents/DocumentView.svelte';
	import { postalRegistrationTexts } from '#lib/helpers/postalRegistrationTexts';
	import { PARTICIPATION_KINDS } from '#lib/documents/conditions';
	import { parseDocumentContent } from '#lib/documents/schema';
	import { parsePlaceholderValues } from '#lib/documents/placeholders';
	import AgeQuestion from './AgeQuestion.svelte';
	import DetailsCheck from './DetailsCheck.svelte';
	import { DETAILS_FIELDS, detailsSummary } from './postalDetails';
	import { fetchPostalProgress } from './postalProgress';
	import { createKeptSteps } from './keptSteps.svelte.js';
	import { logger } from '#lib/logger';
	import { guardianPartComplete } from '#lib/documents/guardianSheet';
	import SignStep from './SignStep.svelte';
	import SignedList from './SignedList.svelte';
	import { documentsToSign } from './documentsToSign';
	import GuardianSheetStep from './GuardianSheetStep.svelte';
	import GuardianPostStep from './GuardianPostStep.svelte';
	import PostalArrival from './PostalArrival.svelte';
	import DocumentsDeadline from './DocumentsDeadline.svelte';
	import AddressBox from './AddressBox.svelte';
	import { postalShipmentOf } from '#lib/helpers/postalShipment';
	import { documentStep, documentSteps, type DocumentStep } from './documentSteps';

	interface Props {
		userId: string;
		conferenceId: string;
		/** Supervisors take no part in the chats. */
		canMessage: boolean;
	}

	let { userId, conferenceId, canMessage }: Props = $props();

	const flow = trackFlowStart();

	const keptProgress = fetchPostalProgress(untrack(() => ({ userId, conferenceId })));

	const [situation, documents, user, [participant]] = $derived(
		await Promise.all([
			client.liveQuery.myDocumentSituation({
				__args: { conferenceId },
				unlocked: true,
				participation: true,
				minor: true,
				birthdayKnown: true,
				placeholders: true
			}),
			client.liveQuery.conferenceDocuments({
				__args: { conferenceId },
				title: true,
				kind: true,
				audience: true,
				needsGuardianSignature: true,
				currentVersion: { number: true, title: true, content: true }
			}),
			client.liveQuery.user({ __args: { id: userId }, ...DETAILS_FIELDS }),
			client.liveQuery.conferenceParticipants({
				__args: { where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } } },
				documentSignatures: {
					documentId: true,
					versionId: true,
					signedAt: true,
					invalidatedAt: true,
					invalidatedReason: true,
					pdfFile: { url: true, fileName: true }
				},
				documentProgress: { documentId: true, versionId: true, answers: true, sectionIndex: true },
				conference: {
					startConference: true,
					postalLostAfterDays: true,
					postalDeadline: true,
					timezone: true
				},
				postalSentAt: true,
				postalSentById: true,
				postalArrivedAt: true,
				guardianSheets: {
					guardianNames: true,
					supersededAt: true,
					pdfFile: { url: true, fileName: true },
					readings: { documentId: true, guardianIndex: true, signed: true }
				}
			})
		])
	);

	const participation = $derived(
		PARTICIPATION_KINDS.find((kind) => kind === situation.participation)
	);
	const facts = $derived(
		participation ? { minor: situation.minor ?? false, participation } : undefined
	);
	const placeholders = $derived(parsePlaceholderValues(situation.placeholders));

	/** The documents the person signs, in order, with their state. */
	const toSign = $derived(
		documentsToSign({
			documents,
			participation,
			signatures: participant?.documentSignatures ?? [],
			progress: participant?.documentProgress ?? []
		})
	);

	/** A minor signs documents their guardians agree to on a sheet. */
	const needsGuardians = $derived(
		!!facts?.minor &&
			documents.some(
				(document) =>
					document.needsGuardianSignature && toSign.some((signed) => signed.id === document.id)
			)
	);
	const sheet = $derived.by(() => {
		const current = participant?.guardianSheets.find((candidate) => !candidate.supersededAt);
		if (!current) return undefined;
		return {
			guardianNames: current.guardianNames,
			pdfFile: current.pdfFile ?? null,
			received: guardianPartComplete({
				guardianCount: current.guardianNames.length,
				readings: current.readings
			})
		};
	});

	const sentAt = $derived(participant?.postalSentAt ?? null);
	const arrivedAt = $derived(participant?.postalArrivedAt ?? null);
	const sentByOther = $derived(
		!!participant?.postalSentById && participant.postalSentById !== userId
	);
	const lostAfterDays = $derived(participant?.conference.postalLostAfterDays ?? 0);
	const shipment = $derived(postalShipmentOf({ sentAt, arrivedAt, lostAfterDays }));

	async function takeBackSent() {
		try {
			await client.mutate.reportPostalSent({ __args: { conferenceId, sent: false } });
		} catch (error) {
			logger.warn('Taking back the guardian sheet as sent failed', error);
		}
	}

	const onDate = (date: Date | string | null | undefined) =>
		date ? new Date(date).toLocaleDateString(getLocale()) : '';

	const startConference = $derived(participant?.conference.startConference);
	const texts = $derived(
		postalRegistrationTexts({
			birthday: user.birthday,
			startConference,
			conferenceStart: onDate(startConference)
		})
	);

	const progress = createKeptSteps({
		kept: await keptProgress,
		conferenceId: untrack(() => conferenceId),
		user: () => user,
		ofAge: () => texts.age?.ofAge
	});

	const steps = $derived(
		documentSteps({
			read: progress.read,
			details: progress.details,
			confirmedDetails: progress.confirmedDetails,
			ofAge: texts.age?.ofAge,
			confirmedOfAge: progress.confirmedOfAge,
			documents: toSign.map((document) => ({ id: document.id, signed: !!document.signed })),
			guardians: needsGuardians
				? { issued: !!sheet, posted: !!sentAt || !!arrivedAt || !!sheet?.received }
				: undefined
		})
	);

	const looks: Record<DocumentStep, StepLook> = $derived({
		info: {
			title: m.documentsInfoTitle(),
			summary: m.documentsInfoRead(),
			reopen: progress.reopenInfo,
			editLabel: m.postalRegistrationLookAgain(),
			editIcon: 'eye'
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
		guardians: {
			title: m.guardianSheetStepTitle(),
			summary: sheet ? m.guardianSheetFor({ names: sheet.guardianNames.join(', ') }) : ''
		},
		post: {
			title: m.guardianSheetPostTitle(),
			summary: sentAt
				? sentByOther
					? m.postalSentReportedBySupervisor({ date: onDate(sentAt) })
					: m.postalSentReported({ date: onDate(sentAt) })
				: m.postalShipmentArrived(),
			reopen: arrivedAt || !progress.recorded ? undefined : () => void takeBackSent(),
			editLabel: m.postalSentUndo(),
			editIcon: 'arrow-u-up-left'
		},
		done: { title: m.documentsDoneTitle(), summary: '' },
		...Object.fromEntries(
			toSign.map((document) => [
				documentStep(document.id),
				{
					title: document.title,
					summary: document.signed
						? m.documentSignedOn({ date: onDate(document.signed.signedAt) })
						: ''
				}
			])
		)
	});

	let openReference: string | undefined = $state();
	const reference = $derived(documents.find((document) => document.id === openReference));
</script>

{#if participant}
	<DocumentsDeadline
		deadline={participant.conference.postalDeadline ?? null}
		timezone={participant.conference.timezone}
	/>
{/if}

{#if !situation.unlocked}
	<div role="status" class="alert alert-info alert-soft">
		<i aria-hidden="true" class="ph-duotone ph-lock text-xl"></i>
		<span>{m.documentsNotUnlocked()}</span>
	</div>
{:else if !facts}
	<div role="status" class="alert alert-info alert-soft">
		<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
		<span>{m.documentsNothingToSign()}</span>
	</div>
{:else}
	<ol
		class="flex flex-col"
		onclickcapture={() => flow.start()}
		onkeydowncapture={() => flow.start()}
	>
		<ShownFlowStep shown={steps.shown} step="info" look={looks.info} children={info} />
		<ShownFlowStep shown={steps.shown} step="details" look={looks.details}>
			<DetailsCheck details={user} onConfirm={progress.confirmDetails} />
		</ShownFlowStep>
		<ShownFlowStep shown={steps.shown} step="age" look={looks.age}>
			<AgeQuestion age={texts.age} birthday={user.birthday} onConfirm={progress.confirmAge} />
		</ShownFlowStep>
		{#each toSign as document (document.id)}
			<ShownFlowStep
				shown={steps.shown}
				step={documentStep(document.id)}
				look={looks[documentStep(document.id)]}
			>
				<SignStep
					{document}
					{facts}
					{placeholders}
					recorded={progress.recorded}
					onOpenLink={(id) => (openReference = id)}
				/>
			</ShownFlowStep>
		{/each}
		{#if needsGuardians}
			<ShownFlowStep
				shown={steps.shown}
				step="guardians"
				look={looks.guardians}
				children={guardians}
			/>
		{/if}
		{#if needsGuardians}
			<ShownFlowStep shown={steps.shown} step="post" look={looks.post}>
				<GuardianPostStep
					{conferenceId}
					pdfFile={sheet?.pdfFile ?? null}
					recorded={progress.recorded}
				/>
			</ShownFlowStep>
		{/if}
		<ShownFlowStep shown={steps.shown} step="done" look={looks.done} children={done} />
	</ol>
{/if}

<Drawer
	open={!!reference}
	category={m.documentReferenceCategory()}
	title={reference?.title}
	loading={false}
	onClose={() => (openReference = undefined)}
>
	{#if reference?.currentVersion && facts}
		<DocumentView
			content={parseDocumentContent(reference.currentVersion.content)}
			{facts}
			answers={{}}
			{placeholders}
			issues={[]}
			disabled
			onAnswer={() => {}}
		/>
	{/if}
</Drawer>

{#snippet info()}
	<div class="flex flex-col gap-3">
		<p>{m.documentsInfoBody({ count: toSign.length })}</p>
		<ul class="list-inside list-disc">
			{#each toSign as document (document.id)}
				<li>{document.title}</li>
			{/each}
		</ul>
		<p class="text-base-content/70 text-sm">{m.documentsInfoMinors()}</p>
		<div class="flex justify-end">
			<button type="button" class="btn btn-primary" onclick={progress.confirmRead}>
				{m.documentsInfoContinue()}
				<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
			</button>
		</div>
	</div>
{/snippet}

{#snippet guardians()}
	<GuardianSheetStep {conferenceId} {sheet} recorded={progress.recorded} />
{/snippet}

{#snippet done()}
	<div class="flex flex-col gap-3" data-testid="documents-done">
		<p>{m.documentsDoneBody()}</p>
		<SignedList documents={toSign} />
		{#if needsGuardians && sheet && !sheet.received}
			<h3 class="mt-2 font-bold">{m.guardianSheetStepTitle()}</h3>
			<PostalArrival
				{conferenceId}
				{shipment}
				{sentAt}
				{arrivedAt}
				{lostAfterDays}
				{canMessage}
				sending={address}
			/>
		{/if}
	</div>
{/snippet}

{#snippet address()}
	<AddressBox {conferenceId} />
{/snippet}
