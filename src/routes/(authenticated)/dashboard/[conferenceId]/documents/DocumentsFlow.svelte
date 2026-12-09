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
	import { DEFAULT_AGE_OF_MAJORITY } from '#lib/helpers/ageChecker';
	import { ageTexts } from '#lib/helpers/ageTexts';
	import { PARTICIPATION_KINDS, type Answers } from '#lib/documents/conditions';
	import { parseDocumentContent, type DocumentContent } from '#lib/documents/schema';
	import { parsePlaceholderValues } from '#lib/documents/placeholders';
	import AgeQuestion from './AgeQuestion.svelte';
	import DetailsCheck from './DetailsCheck.svelte';
	import { DETAILS_FIELDS, detailsSummary } from './postalDetails';
	import { fetchPostalProgress } from './postalProgress';
	import { createKeptSteps } from './keptSteps.svelte.js';
	import { logger } from '#lib/logger';
	import { guardianPartComplete } from '#lib/documents/guardianSheet';
	import DocumentFlowStep from './DocumentFlowStep.svelte';
	import SignedList from './SignedList.svelte';
	import { documentsToSign, paperOnlyOpen } from './documentsToSign';
	import GuardianFlowStep from './GuardianFlowStep.svelte';
	import DocumentStepNote from './DocumentStepNote.svelte';
	import ResetDocuments from './ResetDocuments.svelte';
	import { fetchPostalGuideStatus } from '#lib/state/postalGuide.svelte.js';
	import PostalArrival from './PostalArrival.svelte';
	import { postalShipmentOf } from '#lib/helpers/postalShipment';
	import { formatDeadlineDay } from '#lib/helpers/deadline';
	import {
		documentStep,
		documentSteps,
		isGuardianStep,
		signStep,
		STEP_KEYS,
		type DocumentStep
	} from './documentSteps';
	import type { DocumentToSign } from './documentsToSign';
	import { isLockedStep } from '#lib/documents/steps';
	import DocumentsInfo from './DocumentsInfo.svelte';
	import { stepOverview } from './stepOverview';
	import type { Snippet } from 'svelte';

	interface Props {
		userId: string;
		conferenceId: string;
		/** Supervisors take no part in the chats. */
		canMessage: boolean;
		/** The person reset their documents: the flow starts over. */
		onReset: () => void;
		/**
		 * On a device of the team in kiosk mode (`docs/architecture/documents.md`, "Kiosk mode"):
		 * nothing to download, no posting steps (the team prints a minor's guardian sheet), no reset,
		 * no links into the account; the last step hands the device back.
		 */
		kiosk?: Snippet;
	}

	let { userId, conferenceId, canMessage, onReset, kiosk }: Props = $props();

	const flow = trackFlowStart();

	const keptProgress = fetchPostalProgress(untrack(() => ({ userId, conferenceId })));
	// a kiosk device shows no guide (it posts nothing) and reads nothing of the account it needs
	const guideStatus = untrack(() => kiosk)
		? Promise.resolve({ skippable: true, recorded: false })
		: fetchPostalGuideStatus();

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
				paperOnly: true,
				step: true,
				currentVersion: { number: true, title: true, content: true }
			}),
			client.liveQuery.user({ __args: { id: userId }, ...DETAILS_FIELDS }),
			client.liveQuery.conferenceParticipants({
				__args: { where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } } },
				documentSignatures: {
					documentId: true,
					via: true,
					versionId: true,
					signedAt: true,
					invalidatedAt: true,
					invalidatedReason: true,
					pdfFile: { url: true, fileName: true }
				},
				documentProgress: { documentId: true, versionId: true, answers: true },
				conference: {
					startConference: true,
					ageOfMajority: true,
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
					downloadedAt: true,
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

	/** What only the team records, from paper, and has not yet: told, never signed here. */
	const paperOpen = $derived(
		paperOnlyOpen({
			documents,
			participation,
			minor: situation.minor ?? undefined,
			signatures: participant?.documentSignatures ?? []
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
			id: current.id,
			guardianNames: current.guardianNames,
			received: guardianPartComplete({
				guardianCount: current.guardianNames.length,
				readings: current.readings
			})
		};
	});

	/** A sheet of theirs was downloaded by them: their answers are fixed, nothing is reset any more. */
	const frozen = $derived(
		participant?.guardianSheets.some((candidate) => !!candidate.downloadedAt) ?? false
	);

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
	const age = $derived(
		ageTexts({
			birthday: user.birthday,
			startConference,
			ageOfMajority: participant?.conference.ageOfMajority ?? DEFAULT_AGE_OF_MAJORITY,
			conferenceStart: onDate(startConference)
		})
	);

	const progress = createKeptSteps({
		kept: await keptProgress,
		conferenceId: untrack(() => conferenceId),
		user: () => user,
		ofAge: () => age?.ofAge
	});

	/** The sheet is on its way or here: sending it asks nothing more (the done step shows the address). */
	const posted = $derived(!!sentAt || !!arrivedAt || !!sheet?.received);
	/** Sending the sheet: went on from the address in this visit. */
	let addressSeen = $state(false);
	/** The guide watched to its end once (kept on the account) or in this visit. */
	let guideSeen = $state((await guideStatus).skippable);
	/** The guardians' names reopened to edit them, which issues the sheet again. */
	let editingGuardians = $state(false);
	/** Signed documents opened to read them again under their step. */
	let viewing = $state<string[]>([]);
	const toggleView = (documentId: string) =>
		(viewing = viewing.includes(documentId)
			? viewing.filter((id) => id !== documentId)
			: [...viewing, documentId]);

	/** Answers given here, by version; until then the kept ones. */
	let answersByVersion = $state<Record<string, Answers>>({});
	/** Versions whose text is filled in: their signing step is open. */
	let filled = $state<string[]>([]);
	const answersOf = (document: DocumentToSign) =>
		answersByVersion[document.versionId] ?? document.kept?.answers ?? {};
	const refill = (document: DocumentToSign) =>
		(filled = filled.filter((versionId) => versionId !== document.versionId));

	const steps = $derived(
		documentSteps({
			read: progress.read,
			rereading: progress.rereading,
			details: progress.details,
			confirmedDetails: progress.confirmedDetails,
			ofAge: age?.ofAge,
			confirmedOfAge: progress.confirmedOfAge,
			documents: toSign.map((document) => ({
				id: document.id,
				signed: !!document.signed,
				filled: filled.includes(document.versionId)
			})),
			postSteps: !kiosk,
			guardians: needsGuardians
				? {
						issued: !!sheet && !editingGuardians,
						posted,
						addressSeen,
						guideSeen
					}
				: undefined,
			list: documents.map((document) => ({
				id: document.id,
				step: document.step ?? null,
				kind: document.kind,
				needsGuardianSignature: document.needsGuardianSignature
			}))
		})
	);

	/** The row of each fixed step the team writes (not the locked ones): its title and published intro text. */
	const stepRows = $derived(
		new Map<DocumentStep, { title: string; content: DocumentContent | undefined }>(
			documents.flatMap((document) => {
				const key = document.step ? STEP_KEYS[document.step] : undefined;
				if (!key || isLockedStep(document.step)) return [];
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
			summary: age?.summary ?? '',
			reopen: progress.reopenAge
		},
		guardians: {
			title: titleOf('guardians', m.guardianSheetStepTitle()),
			summary: sheet ? m.guardianSheetFor({ names: sheet.guardianNames.join(', ') }) : '',
			// once on its way, other names would need another sheet sent
			reopen: posted ? undefined : () => (editingGuardians = true)
		},
		address: {
			title: m.guardianSheetAddressTitle(),
			// the address itself stays under the heading
			summary: ''
		},
		guide: {
			title: m.guardianSheetGuideTitle(),
			summary: m.guardianSheetGuideWatched(),
			reopen: posted ? undefined : () => (guideSeen = false),
			editLabel: m.guardianSheetGuideAgain(),
			editIcon: 'eye'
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
			toSign.flatMap((document) => [
				[
					documentStep(document.id),
					{
						title: document.title,
						summary: document.signed
							? m.documentSignedOn({ date: onDate(document.signed.signedAt) })
							: m.documentFilledIn(),
						...(document.signed
							? {
									reopen: () => toggleView(document.id),
									editLabel: viewing.includes(document.id) ? m.hide() : m.show(),
									editIcon: viewing.includes(document.id) ? 'eye-slash' : 'eye'
								}
							: { reopen: () => refill(document) })
					}
				],
				[
					signStep(document.id),
					{ title: m.documentSignStepTitle({ title: document.title }), summary: '' }
				]
			])
		)
	});

	/** Something to start over from: a step passed, an answer kept, a signature or a sheet. */
	const startedAnything = $derived(
		progress.read ||
			!!progress.confirmedDetails ||
			progress.confirmedOfAge !== undefined ||
			!!sheet ||
			toSign.some((document) => !!document.signed || !!document.kept)
	);

	/** The signed document opened again under `step`, if any. */
	const viewedIdOn = (step: DocumentStep) =>
		toSign.find((document) => documentStep(document.id) === step && viewing.includes(document.id))
			?.id;
	/** The address stays under its step, to look it up again at any time. */
	const addressNoteOn = (step: DocumentStep) => step === 'address';
	/** The guardians' document is still to arrive: the last step says where it is. */
	const arrivalPending = $derived(needsGuardians && !!sheet && !sheet.received);

	/** What the person does is kept and their answers are not fixed yet: they may still start over. */
	const resettable = $derived(progress.recorded && !frozen && !kiosk);

	let openReference: string | undefined = $state();
	const reference = $derived(documents.find((document) => document.id === openReference));
</script>

{#if paperOpen.length > 0}
	<div role="status" class="alert alert-warning alert-soft mb-4 items-start">
		<i aria-hidden="true" class="ph-duotone ph-envelope-simple text-xl"></i>
		<div class="flex flex-col gap-1">
			<p class="font-semibold">{m.documentsPaperOnlyOpenTitle()}</p>
			<p>
				{m.documentsPaperOnlyOpenBody({
					titles: paperOpen.map((document) => document.title).join(', ')
				})}
			</p>
		</div>
	</div>
{/if}

{#if !situation.unlocked}
	<div role="status" class="alert alert-info alert-soft">
		<i aria-hidden="true" class="ph-duotone ph-lock text-xl"></i>
		<span>{m.documentsNotUnlocked()}</span>
	</div>
{:else if !facts || toSign.length === 0}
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
			<ShownFlowStep shown={steps.shown} {step} look={looks[step]} doneNote={stepNote}>
				{@render stepIntro(step)}
				{#if step === 'info'}
					{@render info()}
				{:else if step === 'details'}
					<DetailsCheck details={user} onConfirm={progress.confirmDetails} kiosk={!!kiosk} />
				{:else if step === 'age'}
					<AgeQuestion {age} birthday={user.birthday} onConfirm={progress.confirmAge} />
				{:else if isGuardianStep(step)}
					<GuardianFlowStep
						{step}
						{conferenceId}
						{sheet}
						recorded={progress.recorded}
						freezes={resettable}
						onNamesDone={() => (editingGuardians = false)}
						onAddressSeen={() => (addressSeen = true)}
						onGuideSeen={() => (guideSeen = true)}
					/>
				{:else if step === 'done'}
					{@render done()}
				{:else}
					<DocumentFlowStep
						fill={toSign.find((candidate) => documentStep(candidate.id) === step)}
						sign={toSign.find((candidate) => signStep(candidate.id) === step)}
						{facts}
						{placeholders}
						{answersOf}
						onAnswers={({ document, answers }) =>
							(answersByVersion = { ...answersByVersion, [document.versionId]: answers })}
						onFilled={(document) => (filled = [...filled, document.versionId])}
						onEdit={refill}
						recorded={progress.recorded}
						onOpenLink={(id) => (openReference = id)}
					/>
				{/if}
			</ShownFlowStep>
		{/each}
	</ol>
	{#if resettable && startedAnything}
		<ResetDocuments {conferenceId} {onReset} />
	{/if}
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
	<DocumentsInfo
		overview={stepOverview(steps.all.map((step) => ({ step, title: looks[step].title })))}
		{deadline}
		{timezone}
		minor={age?.ofAge === false}
		onContinue={progress.confirmRead}
	/>
{/snippet}

{#snippet stepIntro(step: DocumentStep)}
	{@const intro = facts && stepRows.get(step)?.content}
	{#if intro}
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

{#snippet done()}
	{#if kiosk}
		{@render kiosk()}
	{:else}
		{@render doneHere()}
	{/if}
{/snippet}

{#snippet doneHere()}
	<div class="flex flex-col gap-4" data-testid="documents-done">
		<p>{m.documentsDoneBody()}</p>
		<SignedList documents={toSign} {conferenceId} />
		{#if arrivalPending}
			<PostalArrival {conferenceId} {shipment} {sentAt} {arrivedAt} {lostAfterDays} {canMessage} />
		{/if}
	</div>
{/snippet}

{#snippet stepNote(step: DocumentStep)}
	<DocumentStepNote
		{conferenceId}
		{userId}
		address={addressNoteOn(step)}
		documentId={viewedIdOn(step)}
		{facts}
		{placeholders}
	/>
{/snippet}
