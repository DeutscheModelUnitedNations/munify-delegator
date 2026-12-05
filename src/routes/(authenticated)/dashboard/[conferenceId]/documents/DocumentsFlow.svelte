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
	import { parseDocumentContent, type DocumentContent } from '#lib/documents/schema';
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
	import { formatDeadlineDay } from '#lib/helpers/deadline';
	import { documentStep, documentSteps, STEP_KEYS, type DocumentStep } from './documentSteps';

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
				conditionFacts: true,
				needsGuardianSignature: true,
				step: true,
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
				documentProgress: { documentId: true, versionId: true, answers: true },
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
			minor: situation.minor ?? undefined,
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
				: undefined,
			list: documents.map((document) => ({
				id: document.id,
				step: document.step ?? null,
				kind: document.kind,
				needsGuardianSignature: document.needsGuardianSignature
			}))
		})
	);

	/** The row of each fixed step the team wrote: its title and published intro text. */
	const stepRows = $derived(
		new Map<DocumentStep, { title: string; content: DocumentContent | undefined }>(
			documents.flatMap((document) => {
				const key = document.step ? STEP_KEYS[document.step] : undefined;
				if (!key) return [];
				const content = document.currentVersion
					? parseDocumentContent(document.currentVersion.content)
					: undefined;
				return [[key, { title: document.title, content }] as const];
			})
		)
	);
	const titleOf = (step: DocumentStep, fallback: string) => stepRows.get(step)?.title || fallback;

	const deadline = $derived(participant?.conference.postalDeadline ?? null);
	const timezone = $derived(participant?.conference.timezone ?? 'Europe/Berlin');
	const deadlineDay = $derived(
		deadline ? formatDeadlineDay({ deadline, timezone, locale: getLocale() }) : undefined
	);

	const looks: Record<DocumentStep, StepLook> = $derived({
		info: {
			title: titleOf('info', m.documentsInfoTitle()),
			summary: deadlineDay
				? m.documentsInfoReadUntil({ date: deadlineDay })
				: m.documentsInfoRead(),
			reopen: progress.reopenInfo,
			editLabel: m.postalRegistrationLookAgain(),
			editIcon: 'eye'
		},
		details: {
			title: titleOf('details', m.postalRegistrationDetailsTitle()),
			summary: detailsSummary(user),
			reopen: progress.reopenDetails
		},
		age: {
			title: titleOf('age', m.postalRegistrationAgeTitle()),
			summary: texts.age?.summary ?? '',
			reopen: progress.reopenAge
		},
		guardians: {
			title: titleOf('guardians', m.guardianSheetStepTitle()),
			summary: sheet ? m.guardianSheetFor({ names: sheet.guardianNames.join(', ') }) : ''
		},
		post: {
			title: titleOf('post', m.guardianSheetPostTitle()),
			summary: sentAt
				? sentByOther
					? m.postalSentReportedBySupervisor({ date: onDate(sentAt) })
					: m.postalSentReported({ date: onDate(sentAt) })
				: m.postalShipmentArrived(),
			reopen: arrivedAt || !progress.recorded ? undefined : () => void takeBackSent(),
			editLabel: m.postalSentUndo(),
			editIcon: 'arrow-u-up-left'
		},
		done: { title: titleOf('done', m.documentsDoneTitle()), summary: '' },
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
		{#each steps.shown as { step } (step)}
			<ShownFlowStep shown={steps.shown} {step} look={looks[step]}>
				{@render stepIntro(step)}
				{#if step === 'info'}
					{@render info()}
				{:else if step === 'details'}
					<DetailsCheck details={user} onConfirm={progress.confirmDetails} />
				{:else if step === 'age'}
					<AgeQuestion age={texts.age} birthday={user.birthday} onConfirm={progress.confirmAge} />
				{:else if step === 'guardians'}
					{@render guardians()}
				{:else if step === 'post'}
					<GuardianPostStep
						{conferenceId}
						pdfFile={sheet?.pdfFile ?? null}
						recorded={progress.recorded}
					/>
				{:else if step === 'done'}
					{@render done()}
				{:else}
					{@const document = toSign.find((candidate) => documentStep(candidate.id) === step)}
					{#if document}
						<SignStep
							{document}
							{facts}
							{placeholders}
							recorded={progress.recorded}
							onOpenLink={(id) => (openReference = id)}
						/>
					{/if}
				{/if}
			</ShownFlowStep>
		{/each}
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
	<div class="flex flex-col gap-5">
		<p>{m.documentsInfoBody({ count: toSign.length })}</p>
		<ul class="flex flex-col gap-2">
			{#each toSign as document (document.id)}
				<li class="rounded-box border-base-300 flex items-center gap-3 border p-3">
					<span
						class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-full"
					>
						<i aria-hidden="true" class="ph-duotone ph-signature text-xl"></i>
					</span>
					<span class="font-semibold">{document.title}</span>
				</li>
			{/each}
		</ul>
		<DocumentsDeadline {deadline} {timezone} />
		<div class="flex items-start gap-3 text-sm">
			<i aria-hidden="true" class="ph-duotone ph-envelope-simple text-info mt-0.5 text-lg"></i>
			<p class="text-base-content/70">{m.documentsInfoMinors()}</p>
		</div>
		<div class="flex justify-end">
			<button type="button" class="btn btn-primary" onclick={progress.confirmRead}>
				{m.documentsInfoContinue()}
				<i aria-hidden="true" class="ph-bold ph-arrow-right"></i>
			</button>
		</div>
	</div>
{/snippet}

{#snippet stepIntro(step: DocumentStep)}
	{@const intro = stepRows.get(step)?.content}
	{#if intro && facts}
		<div class="prose mb-4 max-w-none">
			<DocumentView
				content={intro}
				{facts}
				answers={{}}
				{placeholders}
				issues={[]}
				disabled
				onAnswer={() => {}}
				onOpenLink={(id) => (openReference = id)}
			/>
		</div>
	{/if}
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
