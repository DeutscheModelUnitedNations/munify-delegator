import { isConferenceLanguage } from '#lib/helpers/conferenceLanguage';
import valiator from 'validator';
import { z } from 'zod';
import { m } from '#lib/paraglide/messages';
import { conferenceDatesProblem } from '#lib/helpers/conferenceDates';
import { ageLimitSchema } from '#lib/schemata/ageLimit';
import { bicSchema, ibanSchema } from '#lib/schemata/bankAccount';

export const conferenceSettingsFormSchema = z
	.object({
		title: z.string().min(3, {
			message: m.atLeastXChars({ amount: 3 })
		}),
		linkToPreparationGuide: z.string().nullish(),
		linkToTeamWiki: z.string().nullish(),
		linkToServicesPage: z.string().nullish(),
		isOpenPaperSubmission: z.boolean().default(false),
		/** Which papers delegates may start, by the kind of role (`#lib/helpers/paperTypes`). */
		nsaIntroductionPapers: z.boolean().default(false),
		nsaPositionPapers: z.boolean().default(true),
		nsaWorkingPapers: z.boolean().default(false),
		nationPositionPapers: z.boolean().default(true),
		nationWorkingPapers: z.boolean().default(true),
		showCalendar: z.boolean().default(false),
		messagingEnabled: z.boolean().default(false),
		groupChatsEnabled: z.boolean().default(false),
		guidePublished: z.boolean().default(false),
		/** Asks authors below each review how helpful it was (`reviewFeedback`). */
		reviewFeedbackSurvey: z.boolean().default(true),
		qrCorporateDesign: z.boolean().default(true),
		timezone: z.string().min(1).default('Europe/Berlin'),
		longTitle: z
			.string()
			.min(5, {
				message: m.atLeastXChars({ amount: 5 })
			})
			.optional(),
		location: z
			.string()
			.min(3, {
				message: m.atLeastXChars({ amount: 3 })
			})
			.optional(),
		language: z.string().refine(isConferenceLanguage),
		website: z
			.string()
			.refine((s) => valiator.isURL(s, { protocols: ['http', 'https'] }), {
				message: m.pleaseEnterAValidWebsite()
			})
			.optional(),
		/** The images: a picked `File` replaces the stored one, `null` removes it. */
		image: z
			.instanceof(File)
			.refine((f) => f.size < 1_000_000, 'Max 1mb upload size.')
			.nullish(),
		emblem: z
			.instanceof(File)
			.refine((f) => f.size < 1_000_000, 'Max 1mb upload size.')
			.nullish(),
		logo: z
			.instanceof(File)
			.refine((f) => f.size < 1_000_000, 'Max 1mb upload size.')
			.nullish(),
		applicationDeadline: z.date({
			message: m.pleaseEnterAValidDate()
		}),
		registrationDeadlineGracePeriodMinutes: z.coerce.number(),
		/** Up to how many students of one supervisor and school are decided on together; empty for none. */
		maxCollectiveGroupSize: z.number().int().min(1).nullish(),
		/** Guaranteed seats per Auslandsschule before the assignment warns; empty for no limit. */
		maxGuaranteedSeatsPerForeignSchool: z.number().int().min(0).nullish(),
		/** Which share of all seats the Auslandsschulen together may be guaranteed; empty for no limit. */
		maxForeignGuaranteedSeatsPercent: z.number().int().min(0).max(100).nullish(),
		/** The age range on the first conference day; empty switches a limit off. */
		participantMinAge: ageLimitSchema(),
		participantMaxAge: ageLimitSchema(),
		supervisorMinAge: ageLimitSchema(),
		startConference: z.date({
			message: m.pleaseEnterAValidDate()
		}),
		endConference: z.date({
			message: m.pleaseEnterAValidDate()
		}),
		state: z.union([
			z.literal('PRE'),
			z.literal('PARTICIPANT_REGISTRATION'),
			z.literal('PREPARATION'),
			z.literal('ACTIVE'),
			z.literal('POST')
		]),
		unlockPayments: z.boolean().default(false),
		unlockPostals: z.boolean().default(false),
		feeAmount: z
			.number()
			.positive({
				message: m.pleaseEnterAPositiveNumber()
			})
			.multipleOf(0.01, {
				message: m.pleaseEnterAValidAmount()
			})
			.optional(),
		/** Until when the fee is to be paid; empty for no deadline. */
		paymentDeadline: z.date({ message: m.pleaseEnterAValidDate() }).optional(),
		bankAccountHolder: z.string().optional(),
		iban: ibanSchema().optional(),
		bic: bicSchema().optional(),
		bankName: z.string().optional(),
		currency: z
			.string()
			.length(3, {
				message: m.currencyMustBe3Characters()
			})
			.optional(),
		postalName: z.string().optional(),
		postalStreet: z.string().optional(),
		postalApartment: z.string().optional(),
		postalZip: z.string().optional(),
		postalCity: z.string().optional(),
		postalCountry: z.string().optional(),
		/** After how many days documents said to be in the post count as possibly lost. */
		/** Until when the postal documents are to arrive; empty for no deadline. */
		postalDeadline: z.date({ message: m.pleaseEnterAValidDate() }).optional(),
		postalLostAfterDays: z.number().int().min(1).max(120).default(14),
		/** The templates: a picked `File` replaces the stored one, `null` removes it. */
		contractBasePDF: z
			.instanceof(File)
			.refine((f) => (f.size ? f.size < 10_000_000 : true), 'Max 10mb upload size.')
			.nullish(),
		guardianConsentBasePDF: z
			.instanceof(File)
			.refine((f) => (f.size ? f.size < 10_000_000 : true), 'Max 10mb upload size.')
			.nullish(),
		mediaConsentBasePDF: z
			.instanceof(File)
			.refine((f) => (f.size ? f.size < 10_000_000 : true), 'Max 10mb upload size.')
			.nullish(),
		termsAndConditionsBasePDF: z
			.instanceof(File)
			.refine((f) => (f.size ? f.size < 10_000_000 : true), 'Max 10mb upload size.')
			.nullish(),
		certificateBasePDF: z
			.instanceof(File)
			.refine((f) => (f.size ? f.size < 10_000_000 : true), 'Max 10mb upload size.')
			.nullish()
	})
	// The same order `updateConference` keeps; shown on the date that is out of it.
	.superRefine((settings, ctx) => {
		const problem = conferenceDatesProblem(settings);
		if (problem === 'deadlineAfterStart') {
			ctx.addIssue({
				code: 'custom',
				path: ['applicationDeadline'],
				message: m.conferenceDeadlineAfterStart()
			});
		}
		if (problem === 'startAfterEnd') {
			ctx.addIssue({
				code: 'custom',
				path: ['endConference'],
				message: m.conferenceStartAfterEnd()
			});
		}
		// The same rule `updateConference` holds the range to.
		const { participantMinAge: min, participantMaxAge: max } = settings;
		if (typeof min === 'number' && typeof max === 'number' && min > max) {
			ctx.addIssue({
				code: 'custom',
				path: ['participantMaxAge'],
				message: m.conferenceAgeRangeOutOfOrder()
			});
		}
	});

export type ConferenceSettings = z.infer<typeof conferenceSettingsFormSchema>;

/** The settings' limits as the mutation takes them: an emptied field lifts its limit (`null`). */
export function limitArgs({
	maxCollectiveGroupSize,
	maxGuaranteedSeatsPerForeignSchool,
	maxForeignGuaranteedSeatsPercent,
	participantMinAge,
	participantMaxAge,
	supervisorMinAge
}: Pick<
	ConferenceSettings,
	| 'maxCollectiveGroupSize'
	| 'maxGuaranteedSeatsPerForeignSchool'
	| 'maxForeignGuaranteedSeatsPercent'
	| 'participantMinAge'
	| 'participantMaxAge'
	| 'supervisorMinAge'
>) {
	return {
		maxCollectiveGroupSize: maxCollectiveGroupSize ?? null,
		maxGuaranteedSeatsPerForeignSchool: maxGuaranteedSeatsPerForeignSchool ?? null,
		maxForeignGuaranteedSeatsPercent: maxForeignGuaranteedSeatsPercent ?? null,
		participantMinAge: participantMinAge ?? null,
		participantMaxAge: participantMaxAge ?? null,
		supervisorMinAge: supervisorMinAge ?? null
	};
}
