import { validated, dateArg } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	liveQueryField,
	implementObject,
	implementQuery,
	enumType,
	objectType,
	databaseEnum
} from '#api/rumble';
import {
	ConferenceSchools,
	schoolsOfConference
} from '#api/handlers/schoolSuggestion/conferenceSchools';
import { NationRef } from '#api/handlers/nation/nation';
import {
	countOfferedSeats,
	countSeatedParticipants,
	countWaitingList,
	loadConferenceFeatureContent,
	seedConference,
	seedingDataSchema,
	updateConference
} from './conferenceService';
import { conferenceSettingSchemas, documentLayoutArgsSchema } from './conferenceSettings';
import {
	assertCanClaimConferenceFiles,
	assertCanReadConference,
	assertCanReadFeatureContent,
	assertCanSeedConference,
	assertCanSetDocumentLayout,
	assertCanUpdateConference,
	registerConferenceAbilities
} from './conferencePermissions';
import { LAYOUT_DOCUMENTS } from '#lib/helpers/documentLayout';
import { mcpTool } from '#api/mcp/mcpTool';

/** The documents whose templates the team lays out (`#lib/helpers/documentLayout.ts`). */
const LayoutDocumentEnum = enumType('LayoutDocument', { values: LAYOUT_DOCUMENTS });

registerConferenceAbilities();

const ConferenceRef = implementObject({
	table: 'conference',
	fields: (t) => ({
		schools: t.field({
			description:
				'The people of applied registrations grouped by their own school, which is how the organizers see which schools are sending how many people.',
			type: [ConferenceSchools],
			resolve: ({ parent: conference, context: ctx }) =>
				schoolsOfConference({ ctx, conferenceId: conference.id })
		}),
		totalParticipants: t.field({
			description:
				'Everyone who actually holds a seat - delegates of assigned delegations plus role holders.',
			type: 'Int',
			resolve: ({ parent: conference }) => countSeatedParticipants(conference.id)
		}),
		totalSeats: t.field({
			description:
				'Seats on offer: every nation of a committee is worth its `numOfSeatsPerDelegation`, every non-state actor and custom role its `seatAmount`.',
			type: 'Int',
			resolve: ({ parent: conference }) => countOfferedSeats(conference.id)
		}),
		waitingListLength: t.field({
			description: "How many entries the conference's waiting list holds, hidden ones included.",
			type: 'Int',
			resolve: ({ parent: conference }) => countWaitingList(conference.id)
		})
	})
});

implementQuery({ table: 'conference' });

const conferenceStateEnum = databaseEnum('conferenceState');
/** What the `…FileId` arguments of `updateConference` say. */
const fileArgDescription =
	'A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.';

mutationField('updateConference', {
	description:
		'Changes the given settings of a conference; left out keeps a setting, `null` clears a nullable one. Project management changes everything; the content roles (participant care, content lead) only the links, the announcement, the postal address, the templates, the status, the feature switches and which paper types delegates may start - any other argument is refused with FORBIDDEN. Uploaded files (logo, templates) are passed by the id `requestFileUpload` returned. Dates that end up out of order (the application deadline after the start, the start after the end) are refused with INVALID_INPUT.',
	type: ConferenceRef,
	args: {
		id: 'ID',
		title: { type: 'String', nullable: true },
		longTitle: { type: 'String', nullable: true },
		location: { type: 'String', nullable: true },
		language: {
			type: 'String',
			nullable: true,
			description: 'A conference language (`de`, `en`, …).'
		},
		website: { type: 'String', nullable: true },
		linkToPreparationGuide: { type: 'String', nullable: true },
		linkToTeamWiki: { type: 'String', nullable: true },
		linkToServicesPage: { type: 'String', nullable: true },
		linkToPaperInbox: { type: 'String', nullable: true },
		isOpenPaperSubmission: { type: 'Boolean', nullable: true },
		nsaIntroductionPapers: {
			type: 'Boolean',
			nullable: true,
			description:
				'Whether delegates of non-state actors may start introduction papers (across committees). Papers already written keep working when switched off.'
		},
		nsaPositionPapers: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether delegates of non-state actors may start position papers.'
		},
		nsaWorkingPapers: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether delegates of non-state actors may start working papers.'
		},
		nationPositionPapers: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether delegates of nations may start position papers.'
		},
		nationWorkingPapers: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether delegates of nations may start working papers.'
		},
		reviewFeedbackSurvey: {
			type: 'Boolean',
			nullable: true,
			description:
				'Whether the authors of papers are asked below each review how helpful it was (anonymous, `reviewFeedbackStatistics`).'
		},
		showCalendar: { type: 'Boolean', nullable: true },
		guidePublished: {
			type: 'Boolean',
			nullable: true,
			description:
				"Whether participants read the conference's preparation guide in the app, once their roles are released too; off, the dashboard links `linkToPreparationGuide`."
		},
		seriesId: {
			type: 'ID',
			nullable: true,
			description:
				'The conference series it belongs to (`conferenceSeriesList`); shared guide pages reach it only with one. `null` takes it out of its series. Project management only.'
		},
		messagingEnabled: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether the people of the conference can write each other in the chats.'
		},
		groupChatsEnabled: {
			type: 'Boolean',
			nullable: true,
			description:
				'Whether the groups of the committees and custom roles are open to the participants seated there, once their seat is released. The team in a group writes any time.'
		},
		qrCorporateDesign: {
			type: 'Boolean',
			nullable: true,
			description:
				'Whether the QR codes the app shows and prints are in the corporate design (round blue modules, the emblem where there is room) or plain black squares. The application documents always carry plain ones.'
		},
		timezone: {
			type: 'String',
			nullable: true,
			description: 'An IANA time zone, such as `Europe/Berlin`.'
		},
		nametagBinCount: {
			type: 'Int',
			nullable: true,
			description: 'How many tables the nametags are handed out at.'
		},
		maxCollectiveGroupSize: {
			type: 'Int',
			nullable: true,
			description:
				'Up to how many applicants of one supervisor and school are decided on together (all get a seat or none), which the assignment warns about; `null` switches it off.'
		},
		maxGuaranteedSeatsPerForeignSchool: {
			type: 'Int',
			nullable: true,
			description:
				'How many people of one Auslandsschule may be given a guaranteed seat before the assignment warns; `null` for no limit.'
		},
		maxForeignGuaranteedSeatsPercent: {
			type: 'Int',
			nullable: true,
			description:
				'Which share (0 to 100 percent) of all seats the Auslandsschulen together may be given as guaranteed seats before the assignment warns; `null` for no limit.'
		},
		participantMinAge: {
			type: 'Int',
			nullable: true,
			description:
				'How old participants are at least on the first conference day; `null` for no lower limit. Outside the range the entry flows warn and participants cannot send their application; participant care may send it anyway.'
		},
		participantMaxAge: {
			type: 'Int',
			nullable: true,
			description:
				'How old participants are at most on the first conference day; `null` for no upper limit.'
		},
		supervisorMinAge: {
			type: 'Int',
			nullable: true,
			description:
				'How old supervisors are at least on the first conference day; `null` for no limit.'
		},
		state: { type: conferenceStateEnum, nullable: true },
		applicationDeadline: { type: 'DateTime', nullable: true },
		startConference: { type: 'DateTime', nullable: true },
		endConference: { type: 'DateTime', nullable: true },
		registrationDeadlineGracePeriodMinutes: {
			type: 'Int',
			nullable: true,
			description: 'How long after the application deadline applications are still taken.'
		},
		unlockPayments: { type: 'Boolean', nullable: true },
		unlockPostals: { type: 'Boolean', nullable: true },
		postalDeadline: {
			type: 'DateTime',
			nullable: true,
			description:
				'Until when the postal documents are to arrive; shown on the postal registration page and the dashboards. `null` clears it.'
		},
		postalLostAfterDays: {
			type: 'Int',
			nullable: true,
			description:
				'After how many days documents said to be in the post that have not arrived count as possibly lost (1 to 120).'
		},
		feeAmount: { type: 'Float', nullable: true },
		paymentDeadline: {
			type: 'DateTime',
			nullable: true,
			description:
				'Until when the fee is to be paid; shown on the payment page and reminded of by mail. `null` clears it.'
		},
		bankAccountHolder: { type: 'String', nullable: true },
		iban: { type: 'String', nullable: true, description: "Any country's IBAN, spaces allowed." },
		bic: { type: 'String', nullable: true, description: 'A BIC of 8 or 11 characters.' },
		bankName: { type: 'String', nullable: true },
		currency: {
			type: 'String',
			nullable: true,
			description: 'A three letter code, such as `EUR`.'
		},
		postalName: { type: 'String', nullable: true },
		postalStreet: { type: 'String', nullable: true },
		postalApartment: { type: 'String', nullable: true },
		postalZip: { type: 'String', nullable: true },
		postalCity: { type: 'String', nullable: true },
		postalCountry: { type: 'String', nullable: true },
		imageFileId: { type: 'ID', nullable: true, description: fileArgDescription },
		emblemFileId: { type: 'ID', nullable: true, description: fileArgDescription },
		logoFileId: { type: 'ID', nullable: true, description: fileArgDescription },
		contractFileId: { type: 'ID', nullable: true, description: fileArgDescription },
		guardianConsentFileId: { type: 'ID', nullable: true, description: fileArgDescription },
		mediaConsentFileId: { type: 'ID', nullable: true, description: fileArgDescription },
		termsAndConditionsFileId: { type: 'ID', nullable: true, description: fileArgDescription },
		certificateFileId: { type: 'ID', nullable: true, description: fileArgDescription }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: {
				language: conferenceSettingSchemas.language,
				timezone: conferenceSettingSchemas.timezone,
				nametagBinCount: conferenceSettingSchemas.nametagBinCount,
				maxCollectiveGroupSize: conferenceSettingSchemas.maxCollectiveGroupSize,
				maxGuaranteedSeatsPerForeignSchool:
					conferenceSettingSchemas.maxGuaranteedSeatsPerForeignSchool,
				maxForeignGuaranteedSeatsPercent: conferenceSettingSchemas.maxForeignGuaranteedSeatsPercent,
				participantMinAge: conferenceSettingSchemas.participantMinAge,
				participantMaxAge: conferenceSettingSchemas.participantMaxAge,
				applicationDeadline: dateArg.nullish(),
				startConference: dateArg.nullish(),
				endConference: dateArg.nullish(),
				postalDeadline: dateArg.nullish(),
				paymentDeadline: dateArg.nullish(),
				supervisorMinAge: conferenceSettingSchemas.supervisorMinAge,
				registrationDeadlineGracePeriodMinutes:
					conferenceSettingSchemas.registrationDeadlineGracePeriodMinutes,
				postalLostAfterDays: conferenceSettingSchemas.postalLostAfterDays,
				feeAmount: conferenceSettingSchemas.feeAmount,
				website: conferenceSettingSchemas.website,
				linkToPreparationGuide: conferenceSettingSchemas.linkToPreparationGuide,
				linkToTeamWiki: conferenceSettingSchemas.linkToTeamWiki,
				linkToServicesPage: conferenceSettingSchemas.linkToServicesPage,
				linkToPaperInbox: conferenceSettingSchemas.linkToPaperInbox,
				iban: conferenceSettingSchemas.iban,
				bic: conferenceSettingSchemas.bic,
				currency: conferenceSettingSchemas.currency
			}
		});
		await assertCanUpdateConference({ ctx, args });
		await assertCanClaimConferenceFiles({ ctx, args });
		await updateConference(args);

		return args.id;
	}
});

mcpTool({
	mutation: 'updateConference',
	textArguments: [
		'title',
		'longTitle',
		'location',
		'language',
		'website',
		'linkToPreparationGuide',
		'linkToTeamWiki',
		'linkToServicesPage',
		'linkToPaperInbox',
		'timezone',
		'currency',
		'bankName',
		'postalStreet',
		'postalApartment',
		'postalZip',
		'postalCity',
		'postalCountry'
	],
	outwardArguments: [
		'state',
		'showCalendar',
		'messagingEnabled',
		'groupChatsEnabled',
		'guidePublished',
		'qrCorporateDesign',
		'unlockPayments',
		'unlockPostals',
		'isOpenPaperSubmission',
		'nsaIntroductionPapers',
		'nsaPositionPapers',
		'nsaWorkingPapers',
		'nationPositionPapers',
		'nationWorkingPapers',
		'reviewFeedbackSurvey'
	]
});

mutationField('setDocumentLayout', {
	description:
		"Places a document's generated parts on the conference's template (the layout editor in the document settings); `null` returns that document to the default positions. A layout that does not fit the document is refused with INVALID_INPUT.",
	// The conference, so the client's cache holds the new layouts at once.
	type: ConferenceRef,
	args: {
		conferenceId: 'ID',
		document: LayoutDocumentEnum,
		layout: {
			type: 'JSON',
			nullable: true,
			description:
				'Where each element goes, by the element names of `#lib/helpers/documentLayout`; elements left out keep their defaults.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: documentLayoutArgsSchema });
		await assertCanSetDocumentLayout({ ctx, conferenceId: args.conferenceId });
		const { conferenceId, document, layout } = args;
		await updateConference({ id: conferenceId, documentLayout: { document, layout } });
		return args.conferenceId;
	}
});

mutationField('seedNewConference', {
	description:
		'Creates a whole conference - committees, non-state actors and custom roles - from a seeding document (JSON, as string or parsed). System admins only. A malformed document, or one naming unknown nations, is refused with INVALID_INPUT.',
	type: ConferenceRef,
	args: { data: 'JSON' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { data: seedingDataSchema } });
		assertCanSeedConference(ctx);
		const id = await seedConference(args.data);

		return id;
	}
});

queryField('getAllConferenceNations', {
	description:
		"Every nation seated in any of a conference's committees, each once. NOT_FOUND for a conference the caller may not read.",
	type: [NationRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadConference({ ctx, conferenceId: args.conferenceId });

		return ctx.guarded.nation.findMany({
			where: { conferenceRoles: { conferenceId: args.conferenceId, committees: true } }
		});
	}
});

/** What the feature switches need beyond the conference row (`#lib/helpers/conferenceFeatures`). */
const ConferenceFeatureContent = objectType('ConferenceFeatureContent', {
	fields: {
		hasAgendaItem: {
			type: 'Boolean',
			description: 'Some committee has an agenda item (paper submission).'
		},
		hasCalendarDay: { type: 'Boolean', description: 'The calendar has a day (calendar).' },
		hasPublishedGuide: { type: 'Boolean', description: 'The guide sidebar is published (guide).' }
	}
});

liveQueryField(['committeeAgendaItem', 'calendarDay', 'guideOutline', 'conference'])(
	'conferenceFeatureContent',
	{
		description:
			"What a conference's feature switches need outside its own settings: an agenda item for the paper submission, a calendar day for the calendar, a published sidebar for the guide. `updateConference` refuses switching one on without it (CONFLICT). `editConferenceContent` in the conference (FORBIDDEN otherwise).",
		type: ConferenceFeatureContent,
		args: { conferenceId: 'ID' },
		resolve: async ({ args, context: ctx }) => {
			await assertCanReadFeatureContent({ ctx, conferenceId: args.conferenceId });
			return loadConferenceFeatureContent({ conferenceId: args.conferenceId });
		}
	}
);
