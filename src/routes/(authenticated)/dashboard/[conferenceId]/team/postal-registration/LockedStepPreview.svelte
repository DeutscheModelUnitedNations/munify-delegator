<!--
	@component
	A locked step as participants see it: the participant flow's own components, filled with a
	sample person and the conference's published documents, inert and scaled down.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import type { DocumentStepKind } from '#lib/documents/steps';
	import { postalRegistrationTexts } from '#lib/helpers/postalRegistrationTexts';
	import DocumentsInfo from '../../documents/DocumentsInfo.svelte';
	import DetailsCheck from '../../documents/DetailsCheck.svelte';
	import AgeQuestion from '../../documents/AgeQuestion.svelte';
	import GuardianPostStep from '../../documents/GuardianPostStep.svelte';
	import SignedList from '../../documents/SignedList.svelte';
	import { documentsToSign } from '../../documents/documentsToSign';
	import { stepOverview } from '../../documents/stepOverview';
	import { documentStep } from '../../documents/documentSteps';

	interface Props {
		conferenceId: string;
		step: DocumentStepKind;
	}

	let { conferenceId, step }: Props = $props();

	const [conference, documents] = $derived(
		await Promise.all([
			client.liveQuery.conference({
				__args: { id: conferenceId },
				startConference: true,
				ageOfMajority: true,
				postalDeadline: true,
				timezone: true
			}),
			client.liveQuery.conferenceDocuments({
				__args: { conferenceId },
				title: true,
				kind: true,
				audience: true,
				step: true,
				currentVersion: { number: true, content: true }
			})
		])
	);

	const startConference = $derived(conference.startConference ?? new Date());
	/** A sample delegate, 17 when the conference starts: every step has something to show. */
	const sample = $derived({
		givenName: 'Alex',
		familyName: 'Beispiel',
		street: 'Musterstraße 1',
		apartment: null,
		zip: '12345',
		city: 'Berlin',
		country: 'DEU',
		birthday: new Date(
			Date.UTC(
				// a year below the age of majority: the minor's steps
				new Date(startConference).getUTCFullYear() - (conference.ageOfMajority - 1),
				new Date(startConference).getUTCMonth(),
				1
			)
		)
	});
	const age = $derived(
		postalRegistrationTexts({
			birthday: sample.birthday,
			startConference,
			ageOfMajority: conference.ageOfMajority,
			conferenceStart: new Date(startConference).toLocaleDateString(getLocale())
		}).age
	);
	/** The published documents a delegate signs, as signed just now. */
	const signed = $derived(
		documentsToSign({
			documents: documents
				.filter((document) => !document.step)
				.map((document) => ({
					id: document.id,
					title: document.title,
					kind: document.kind,
					audience: document.audience,
					currentVersion: document.currentVersion
						? {
								id: document.id,
								number: document.currentVersion.number,
								content: document.currentVersion.content
							}
						: null
				})),
			participation: 'DELEGATE',
			minor: true,
			signatures: documents.map((document) => ({
				documentId: document.id,
				signedAt: new Date()
			})),
			progress: []
		})
	);

	const title: Record<DocumentStepKind, () => string> = {
		INFO: () => m.documentsInfoTitle(),
		DETAILS: () => m.postalRegistrationDetailsTitle(),
		AGE: () => m.postalRegistrationAgeTitle(),
		GUARDIAN_SHEET: () => m.guardianSheetStepTitle(),
		GUARDIAN_POST: () => m.guardianSheetPostTitle(),
		DONE: () => m.documentsDoneTitle()
	};
	/** The overview of the info step: a sample minor goes through every step. */
	const overview = $derived(
		stepOverview([
			{ step: 'details', title: title.DETAILS() },
			{ step: 'age', title: title.AGE() },
			...(signed.length > 0
				? signed.map((document) => ({ step: documentStep(document.id), title: document.title }))
				: [{ step: documentStep('sample'), title: m.documentStepPreviewSampleDocument() }]),
			{ step: 'guardians', title: title.GUARDIAN_SHEET() },
			{ step: 'post', title: title.GUARDIAN_POST() },
			{ step: 'done', title: title.DONE() }
		])
	);

	const nothing = () => {};
</script>

<section
	class="flex flex-col gap-2"
	aria-labelledby="locked-step-preview"
	data-testid="locked-step-preview"
>
	<h3
		id="locked-step-preview"
		class="text-base-content/60 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase"
	>
		<i aria-hidden="true" class="ph-duotone ph-eye text-sm"></i>
		{m.documentStepPreview()}
		<span class="font-normal tracking-normal normal-case">· {m.documentStepPreviewSample()}</span>
	</h3>
	<div
		inert
		class="border-base-300 rounded-box pointer-events-none border border-dashed p-6 select-none"
	>
		<h4 class="mb-4 text-lg font-bold">{title[step]()}</h4>
		{#if step === 'INFO'}
			<DocumentsInfo
				{overview}
				deadline={conference.postalDeadline ?? null}
				timezone={conference.timezone}
				minor={age?.ofAge === false}
				onContinue={nothing}
			/>
		{:else if step === 'DETAILS'}
			<DetailsCheck details={sample} onConfirm={nothing} />
		{:else if step === 'AGE'}
			<AgeQuestion {age} birthday={sample.birthday} onConfirm={nothing} />
		{:else if step === 'GUARDIAN_POST'}
			<GuardianPostStep {conferenceId} sheetId={undefined} recorded={false} />
		{:else if step === 'DONE'}
			<div class="flex flex-col gap-3">
				<p>{m.documentsDoneBody()}</p>
				<SignedList documents={signed} />
			</div>
		{/if}
	</div>
</section>
