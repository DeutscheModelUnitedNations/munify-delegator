<script lang="ts">
	import { logger } from '#lib/logger';
	import { m } from '#lib/paraglide/messages';
	import type { SuperForm } from 'sveltekit-superforms';
	import { client } from '#lib/api/rumbleClient/client';
	import FormSection from '#lib/components/form/FormSection.svelte';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import FormDateTimeInput from '#lib/components/form/FormDateTimeInput.svelte';
	import PdfTemplateHelp from '#lib/components/form/PdfTemplateHelp.svelte';
	import { downloadCompleteCertificate } from '#lib/utils/pdfGenerator';
	import { layoutsWithDraft, templateOrDefault, testPrintCertificate } from './testPrintData';
	import { resolveDocumentLayout } from '#lib/helpers/documentLayout';
	import DocumentLayoutEditor from './DocumentLayoutEditor.svelte';
	import TemplateCard from './TemplateCard.svelte';
	import { certificateSampleSessions } from './layoutElements';
	import type { ConferenceSettings } from '../form-schema';

	interface Props {
		conferenceId: string;
		form: SuperForm<ConferenceSettings>;
		/** Whether the server already holds the certificate's template; a test print needs it stored. */
		storedDocuments: { certificateFile: { url: string } | null };
	}

	let { conferenceId, form, storedDocuments }: Props = $props();
	let formData = $derived(form.form);

	// The sessions the certificates list, shown in the layout editor and the test print.
	const sessions = $derived(
		await client.liveQuery.attendanceSessions({
			__args: { where: { conferenceId: { eq: conferenceId }, showOnCertificate: { eq: true } } },
			occasion: true,
			startedAt: true,
			showOnCertificate: true
		})
	);
	const certificateSessions = $derived(certificateSampleSessions(sessions));

	let loading = $state(false);

	/** Prints a test certificate, laid out as `draft` (being edited) or as stored. */
	async function printCertificate(draft?: unknown) {
		const templates = await client.query.conference({
			__args: { id: conferenceId },
			certificateFile: { url: true },
			documentLayouts: true
		});
		const stored = layoutsWithDraft({ stored: templates.documentLayouts, draft });
		await downloadCompleteCertificate(
			// every session on the certificates, as if the holder was at all of them
			{
				data: testPrintCertificate(certificateSessions),
				certificate: templateOrDefault(templates.certificateFile?.url),
				fileName: 'test_certificate.pdf',
				layout: resolveDocumentLayout({ document: 'certificate', stored }),
				corporate: $formData.qrCorporateDesign
			}
		);
	}

	async function handleGenerateCertificatePDF() {
		loading = true;
		try {
			await printCertificate();
		} catch (error) {
			logger.error('Error generating PDF', error);
		} finally {
			loading = false;
		}
	}

	/** Whether the certificate's layout is being edited. */
	let arranging = $state(false);
</script>

<FormSection title={m.postalRegistration()} icon="envelope">
	<FormTextInput {form} name="postalName" placeholder={m.name()} label={m.name()} />
	<div class="grid grid-cols-1 gap-x-4 sm:grid-cols-[2fr_1fr]">
		<FormTextInput {form} name="postalStreet" placeholder={m.street()} label={m.street()} />
		<FormTextInput
			{form}
			name="postalApartment"
			placeholder={m.streetAddition()}
			label={m.streetAddition()}
		/>
	</div>
	<div class="grid grid-cols-1 gap-x-4 sm:grid-cols-[1fr_2fr]">
		<FormTextInput {form} name="postalZip" placeholder={m.zipCode()} label={m.zipCode()} />
		<FormTextInput {form} name="postalCity" placeholder={m.city()} label={m.city()} />
	</div>
	<FormTextInput {form} name="postalCountry" placeholder={m.country()} label={m.country()} />
	<!-- inputs aligned at the bottom: the descriptions above them differ in length -->
	<div class="grid grid-cols-1 items-end gap-x-4 sm:grid-cols-2">
		<FormDateTimeInput
			{form}
			name="postalDeadline"
			label={m.postalDeadline()}
			description={m.postalDeadlineDescription()}
			enableTime
		/>
		<FormTextInput
			{form}
			name="postalLostAfterDays"
			type="number"
			label={m.postalLostAfterDays()}
			description={m.postalLostAfterDaysDescription()}
		/>
	</div>
</FormSection>

<FormSection title={m.signingInTheApp()} icon="signature">
	<FormTextInput
		{form}
		name="signButtonLabel"
		label={m.signButtonLabel()}
		placeholder={m.documentSignBinding()}
		description={m.signButtonLabelDescription({ default: m.documentSignBinding() })}
	/>
</FormSection>

<FormSection title={m.certificate()} icon="medal">
	{#snippet titleAction()}
		<PdfTemplateHelp />
	{/snippet}
	<TemplateCard
		{form}
		name="certificateBasePDF"
		title={m.certificate()}
		icon="medal"
		stored={storedDocuments.certificateFile}
		onplace={() => (arranging = true)}
		ontest={handleGenerateCertificatePDF}
		printing={loading}
	/>
</FormSection>

{#if arranging}
	<DocumentLayoutEditor
		{conferenceId}
		document="certificate"
		{certificateSessions}
		title={m.documentLayoutTitle({ document: m.certificate() })}
		testPrint={(layout) => printCertificate(layout)}
		onclose={() => (arranging = false)}
	/>
{/if}
