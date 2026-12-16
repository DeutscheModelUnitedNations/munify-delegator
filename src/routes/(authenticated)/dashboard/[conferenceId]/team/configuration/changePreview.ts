import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';
import type { ConferenceSettings } from './form-schema';

type SettingsFieldKey = keyof ConferenceSettings;

/**
 * The tabs of the configuration page, and the e-mail page (`team/emails`), whose switches use the
 * same preview. The change preview reuses them so a change is always presented under the place the
 * user edited it.
 */
export type ChangeGroupKey = 'general' | 'status' | 'links' | 'payments' | 'documents' | 'emails';

const changeGroupOrder: ChangeGroupKey[] = [
	'general',
	'status',
	'links',
	'payments',
	'documents',
	'emails'
];

function changeGroupLabel(group: ChangeGroupKey): string {
	switch (group) {
		case 'general':
			return m.general();
		case 'status':
			return m.statusAndFeatures();
		case 'links':
			return m.linksAndContent();
		case 'payments':
			return m.bankingInformation();
		case 'documents':
			return m.documentsAndTemplates();
		case 'emails':
			return m.emailSettingsTab();
	}
}

export interface ConfigChange {
	/** The settings field, or `email:<kind>` for an automatic mail switched on or off. */
	key: string;
	group: ChangeGroupKey;
	label: string;
	/** Formatted value as it is currently stored. */
	before: string;
	/** Formatted value that will be written on save. */
	after: string;
	/** File fields cannot be compared by value - they are only ever "replaced". */
	isFile: boolean;
	/** Whether the change immediately affects what participants can see or do. */
	highImpact: boolean;
	/** Short explanation shown underneath a high impact change. */
	note?: string;
}

interface FieldDescription {
	group: ChangeGroupKey;
	label: () => string;
	/** Overrides the generic value formatting, e.g. to resolve an enum to its label. */
	format?: (value: unknown) => string;
	highImpact?: boolean;
	note?: () => string;
}

function conferenceStateLabel(value: unknown): string {
	switch (value) {
		case 'PRE':
			return m.conferenceStatusPre();
		case 'PARTICIPANT_REGISTRATION':
			return m.conferenceStatusParticipantRegistration();
		case 'PREPARATION':
			return m.conferenceStatusPreparation();
		case 'ACTIVE':
			return m.conferenceStatusActive();
		case 'POST':
			return m.conferenceStatusPost();
		default:
			return formatValue(value);
	}
}

/**
 * Date-only fields are stored as UTC midnight (see `#lib/helpers/dateTimeInput`),
 * so they must be read back in UTC - rendering them in the browser timezone would
 * move them to the previous day for anyone west of UTC and append a meaningless
 * 00:00. Mirrors how FormDateTimeInput displays the same value.
 */
function formatDateOnly(value: unknown): string {
	if (!(value instanceof Date) || Number.isNaN(value.getTime())) return formatValue(value);
	return value.toLocaleDateString(getLocale(), {
		timeZone: 'UTC',
		year: 'numeric',
		month: 'short',
		day: 'numeric'
	});
}

/** Fields edited with `enableTime` hold a real instant and are shown as wall clock. */
function formatDateTime(value: unknown): string {
	if (!(value instanceof Date) || Number.isNaN(value.getTime())) return formatValue(value);
	return value.toLocaleString(getLocale(), {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric'
	});
}

function featureToggleNote(): string {
	return m.configChangeWarningFeature();
}

function bankingNote(): string {
	return m.configChangeWarningBanking();
}

/** An age limit, or that there is none. */
function ageLimit(value: unknown) {
	return typeof value === 'number' ? String(value) : m.conferenceAgeLimitNone();
}

/**
 * Every field of the settings schema needs an entry here. Using a complete
 * `Record` (instead of a `Partial`) makes the compiler point at this file when a
 * field is added to the schema, so new settings can never silently disappear
 * from the preview.
 */
const fieldDescriptions: Record<SettingsFieldKey, FieldDescription> = {
	title: { group: 'general', label: () => m.conferenceTitle() },
	longTitle: { group: 'general', label: () => m.conferenceLongTitle() },
	location: { group: 'general', label: () => m.conferenceLocation() },
	language: { group: 'general', label: () => m.conferenceLanguage() },
	website: { group: 'general', label: () => m.conferenceWebsite() },
	image: { group: 'general', label: () => m.conferenceImage() },
	emblem: { group: 'general', label: () => m.conferenceEmblem() },
	qrCorporateDesign: { group: 'general', label: () => m.qrCorporateDesign() },
	logo: { group: 'general', label: () => m.conferenceLogo() },
	applicationDeadline: {
		group: 'general',
		label: () => m.conferenceApplicationDeadline(),
		format: formatDateTime
	},
	registrationDeadlineGracePeriodMinutes: {
		group: 'general',
		label: () => m.registrationDeadlineGracePeriod()
	},
	maxCollectiveGroupSize: {
		group: 'general',
		label: () => m.conferenceMaxCollectiveGroupSize(),
		format: (value) => (typeof value === 'number' ? String(value) : m.conferenceSchoolRuleOff())
	},
	maxGuaranteedSeatsPerForeignSchool: {
		group: 'general',
		label: () => m.conferenceMaxGuaranteedSeats(),
		format: (value) => (typeof value === 'number' ? String(value) : m.conferenceSchoolRuleOff())
	},
	maxForeignGuaranteedSeatsPercent: {
		group: 'general',
		label: () => m.conferenceMaxForeignGuaranteedSeatsPercent(),
		format: (value) => (typeof value === 'number' ? `${value} %` : m.conferenceSchoolRuleOff())
	},
	participantMinAge: {
		group: 'general',
		label: () => m.conferenceParticipantMinAge(),
		format: ageLimit
	},
	participantMaxAge: {
		group: 'general',
		label: () => m.conferenceParticipantMaxAge(),
		format: ageLimit
	},
	supervisorMinAge: {
		group: 'general',
		label: () => m.conferenceSupervisorMinAge(),
		format: ageLimit
	},
	startConference: { group: 'general', label: () => m.conferenceStart(), format: formatDateOnly },
	endConference: { group: 'general', label: () => m.conferenceEnd(), format: formatDateOnly },
	timezone: { group: 'general', label: () => m.conferenceTimezone() },
	state: {
		group: 'status',
		label: () => m.conferenceStatus(),
		format: conferenceStateLabel,
		highImpact: true,
		note: () => m.configChangeWarningConferenceStatus()
	},
	unlockPayments: {
		group: 'status',
		label: () => m.paymentOpen(),
		highImpact: true,
		note: featureToggleNote
	},
	unlockPostals: {
		group: 'status',
		label: () => m.postalOpen(),
		highImpact: true,
		note: featureToggleNote
	},
	isOpenPaperSubmission: {
		group: 'status',
		label: () => m.paperSubmissionOpen(),
		highImpact: true,
		note: featureToggleNote
	},
	nsaIntroductionPapers: {
		group: 'status',
		label: () =>
			m.paperTypeSettingChange({
				type: m.paperTypeIntroductionPaper(),
				role: m.paperTypesForNonStateActors()
			}),
		highImpact: true,
		note: () => m.configChangeWarningPaperTypes()
	},
	nsaPositionPapers: {
		group: 'status',
		label: () =>
			m.paperTypeSettingChange({
				type: m.paperTypePositionPaper(),
				role: m.paperTypesForNonStateActors()
			}),
		highImpact: true,
		note: () => m.configChangeWarningPaperTypes()
	},
	nsaWorkingPapers: {
		group: 'status',
		label: () =>
			m.paperTypeSettingChange({
				type: m.paperTypeWorkingPaper(),
				role: m.paperTypesForNonStateActors()
			}),
		highImpact: true,
		note: () => m.configChangeWarningPaperTypes()
	},
	nationPositionPapers: {
		group: 'status',
		label: () =>
			m.paperTypeSettingChange({
				type: m.paperTypePositionPaper(),
				role: m.paperTypesForNations()
			}),
		highImpact: true,
		note: () => m.configChangeWarningPaperTypes()
	},
	nationWorkingPapers: {
		group: 'status',
		label: () =>
			m.paperTypeSettingChange({ type: m.paperTypeWorkingPaper(), role: m.paperTypesForNations() }),
		highImpact: true,
		note: () => m.configChangeWarningPaperTypes()
	},
	showCalendar: {
		group: 'status',
		label: () => m.showCalendar(),
		highImpact: true,
		note: featureToggleNote
	},
	messagingEnabled: {
		group: 'status',
		label: () => m.messagingEnabled(),
		highImpact: true,
		note: featureToggleNote
	},
	groupChatsEnabled: {
		group: 'status',
		label: () => m.groupChatsEnabled(),
		highImpact: true,
		note: featureToggleNote
	},
	guidePublished: {
		group: 'status',
		label: () => m.guidePublishedSwitch(),
		highImpact: true,
		note: featureToggleNote
	},
	reviewFeedbackSurvey: {
		group: 'status',
		label: () => m.featureReviewFeedback(),
		note: featureToggleNote
	},
	linkToPreparationGuide: { group: 'links', label: () => m.preparationGuide() },
	linkToTeamWiki: { group: 'links', label: () => m.linkToTeamWiki() },
	linkToServicesPage: { group: 'links', label: () => m.linkToServicesPage() },
	feeAmount: { group: 'payments', label: () => m.fee(), highImpact: true, note: bankingNote },
	paymentDeadline: {
		group: 'payments',
		label: () => m.paymentDeadline(),
		format: formatDateTime
	},
	bankName: { group: 'payments', label: () => m.bankName(), highImpact: true, note: bankingNote },
	iban: { group: 'payments', label: () => m.iban(), highImpact: true, note: bankingNote },
	bic: { group: 'payments', label: () => m.bic(), highImpact: true, note: bankingNote },
	bankAccountHolder: {
		group: 'payments',
		label: () => m.accountHolder(),
		highImpact: true,
		note: bankingNote
	},
	currency: { group: 'payments', label: () => m.currency(), highImpact: true, note: bankingNote },
	postalName: { group: 'documents', label: () => m.name() },
	postalStreet: { group: 'documents', label: () => m.street() },
	postalApartment: { group: 'documents', label: () => m.streetAddition() },
	postalZip: { group: 'documents', label: () => m.zipCode() },
	postalCity: { group: 'documents', label: () => m.city() },
	postalCountry: { group: 'documents', label: () => m.country() },
	postalDeadline: {
		group: 'documents',
		label: () => m.postalDeadline(),
		format: formatDateTime
	},
	postalLostAfterDays: { group: 'documents', label: () => m.postalLostAfterDays() },
	contractBasePDF: { group: 'documents', label: () => m.postalTemplateContract() },
	guardianConsentBasePDF: { group: 'documents', label: () => m.postalTemplateGuardianConsent() },
	mediaConsentBasePDF: { group: 'documents', label: () => m.postalTemplateMediaConsent() },
	termsAndConditionsBasePDF: {
		group: 'documents',
		label: () => m.postalTemplateTermsAndConditions()
	},
	certificateBasePDF: { group: 'documents', label: () => m.certificateTemplate() }
};

const fieldOrder = Object.keys(fieldDescriptions).filter(isSettingsFieldKey);

function isSettingsFieldKey(key: string): key is SettingsFieldKey {
	return key in fieldDescriptions;
}

/** An empty file input still yields a `File` with no content - that is "no upload". */
function isUploadedFile(value: unknown): value is File {
	return value instanceof File && value.size > 0;
}

function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** The generic display of a settings value; `format` in a field description overrides it. */
export function formatValue(value: unknown): string {
	if (isEmpty(value)) return m.configChangeValueNotSet();
	if (typeof value === 'boolean') return value ? m.on() : m.off();
	if (value instanceof Date) return value.toLocaleString(getLocale());
	if (value instanceof File) return `${value.name} (${formatFileSize(value.size)})`;
	if (typeof value === 'number') return value.toLocaleString(getLocale());
	if (typeof value === 'string') return value;
	return JSON.stringify(value) ?? '';
}

function isEmpty(value: unknown): boolean {
	if (value === undefined || value === null || value === '') return true;
	if (value instanceof File) return !isUploadedFile(value);
	return false;
}

function valuesAreEqual({ before, after }: { before: unknown; after: unknown }): boolean {
	if (isEmpty(before) && isEmpty(after)) return true;
	if (before instanceof Date && after instanceof Date) {
		return before.getTime() === after.getTime();
	}
	// A picked file always counts as a change - there is nothing to compare it to.
	if (before instanceof File || after instanceof File) return false;
	return before === after;
}

export interface ChangePreviewInput {
	/** The values as they are currently stored, i.e. the ones the form was loaded with. */
	saved: Partial<ConferenceSettings>;
	/** The values as they are in the form right now. */
	current: Partial<ConferenceSettings>;
	/** Superforms' tainted map. Only fields the user actually touched are considered. */
	tainted: Record<string, unknown> | undefined;
	/**
	 * Which file backed fields already hold content on the server, so an upload can
	 * be labelled as replacing an existing document rather than adding a new one.
	 */
	existingFiles: Partial<Record<SettingsFieldKey, boolean>>;
}

/** A file cannot be shown by value, so its previous state is only "exists" or "not set". */
function fileBeforeLabel(exists: boolean | undefined): string {
	return exists ? m.configChangeFileExisting() : m.configChangeValueNotSet();
}

export function collectConfigChanges({
	saved,
	current,
	tainted,
	existingFiles
}: ChangePreviewInput): ConfigChange[] {
	if (!tainted) return [];

	const changes: ConfigChange[] = [];

	for (const key of fieldOrder) {
		if (!tainted[key]) continue;

		const before = saved[key];
		const after = current[key];
		const description = fieldDescriptions[key];

		// The form holds no stored file, so `null` against one on the server is its removal.
		if (after === null && existingFiles[key]) {
			changes.push({
				key,
				group: description.group,
				label: description.label(),
				before: m.configChangeFileExisting(),
				after: m.configChangeFileRemoved(),
				// Nothing replaces it, so the preview's "replaced by this upload" note does not apply
				isFile: false,
				highImpact: description.highImpact ?? false,
				note: description.note?.()
			});
			continue;
		}

		// Superforms untaints a field that was changed back to its original value, but
		// guard against it anyway so the preview never lists a non-change.
		if (valuesAreEqual({ before, after })) continue;

		const format = description.format ?? formatValue;
		const isFile = after instanceof File;

		changes.push({
			key,
			group: description.group,
			label: description.label(),
			before: isFile ? fileBeforeLabel(existingFiles[key]) : format(before),
			after: format(after),
			isFile,
			highImpact: description.highImpact ?? false,
			note: description.note?.()
		});
	}

	return changes;
}

export interface ChangeGroup {
	key: ChangeGroupKey;
	label: string;
	changes: ConfigChange[];
}

export function groupConfigChanges(changes: ConfigChange[]): ChangeGroup[] {
	return changeGroupOrder
		.map((key) => ({
			key,
			label: changeGroupLabel(key),
			changes: changes.filter((change) => change.group === key)
		}))
		.filter((group) => group.changes.length > 0);
}
