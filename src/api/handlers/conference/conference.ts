import { db } from '#api/db/db';
import { object, query, schemaBuilder } from '#api/rumble';
import { assertFindFirstExists } from '@m1212e/rumble';
import { NationRef } from '#api/handlers/nation/nation';
import { enum_, type ApiContext } from '#api/rumble';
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
import {
	calendarDayPubsub,
	committeeAgendaItemPubsub,
	conferencePubsub,
	guideOutlinePubsub
} from '#api/pubsub';

/** The documents whose templates the team lays out (`#lib/helpers/documentLayout.ts`). */
const LayoutDocumentEnum = schemaBuilder.enumType('LayoutDocument', { values: LAYOUT_DOCUMENTS });

registerConferenceAbilities();

export const ConferenceRef = object({
	table: 'conference',
	adjust: (t) => ({
		totalParticipants: t.field({
			description:
				'Everyone who actually holds a seat - delegates of assigned delegations plus role holders.',
			type: 'Int',
			resolve: (conference) => countSeatedParticipants(conference.id)
		}),

		totalSeats: t.field({
			description:
				'Seats on offer: every nation of a committee is worth its `numOfSeatsPerDelegation`, every non-state actor its `seatAmount`.',
			type: 'Int',
			resolve: (conference) => countOfferedSeats(conference.id)
		}),

		waitingListLength: t.field({
			description: "How many entries the conference's waiting list holds, hidden ones included.",
			type: 'Int',
			resolve: (conference) => countWaitingList(conference.id)
		})
	})
});

query({ table: 'conference' });

const conferenceStateEnum = enum_({ tsName: 'conferenceState' });

/** The conference as the caller may read it, for re-reading the row a mutation wrote. */
async function readableConference({ ctx, id }: { ctx: ApiContext; id: string }) {
	return (await ctx.abilities.conference.filter('read')).merge({ where: { id } }).query.single;
}

/** What the `…FileId` arguments of `updateConference` say. */
const fileArgDescription =
	'A file uploaded through `requestFileUpload` for this field of this conference; `null` removes the stored one, left out keeps it.';

schemaBuilder.mutationFields((t) => ({
	updateConference: t.drizzleField({
		extensions: mcpTool({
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
				'signButtonLabel',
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
				'unlockDocuments',
				'isOpenPaperSubmission',
				'nsaIntroductionPapers',
				'nsaPositionPapers',
				'nsaWorkingPapers',
				'nationPositionPapers',
				'nationWorkingPapers'
			]
		}),
		description:
			'Changes the given settings of a conference; left out keeps a setting, `null` clears a nullable one. Project management changes everything; the content roles (participant care, content lead) only the links, the announcement, the postal address, the templates, the status, the feature switches and which paper types delegates may start - any other argument is refused with FORBIDDEN. Uploaded files (logo, templates) are passed by the id `requestFileUpload` returned. Dates that end up out of order (the application deadline after the start, the start after the end) are refused with INVALID_INPUT.',
		type: ConferenceRef,
		args: {
			id: t.arg.id({ required: true }),
			title: t.arg.string(),
			longTitle: t.arg.string(),
			location: t.arg.string(),
			language: t.arg
				.string({ description: 'A conference language (`de`, `en`, …).' })
				.validate(conferenceSettingSchemas.language),
			website: t.arg.string(),
			linkToPreparationGuide: t.arg.string(),
			linkToTeamWiki: t.arg.string(),
			linkToServicesPage: t.arg.string(),
			linkToPaperInbox: t.arg.string(),
			isOpenPaperSubmission: t.arg.boolean(),
			nsaIntroductionPapers: t.arg.boolean({
				description:
					'Whether delegates of non-state actors may start introduction papers (across committees). Papers already written keep working when switched off.'
			}),
			nsaPositionPapers: t.arg.boolean({
				description: 'Whether delegates of non-state actors may start position papers.'
			}),
			nsaWorkingPapers: t.arg.boolean({
				description: 'Whether delegates of non-state actors may start working papers.'
			}),
			nationPositionPapers: t.arg.boolean({
				description: 'Whether delegates of nations may start position papers.'
			}),
			nationWorkingPapers: t.arg.boolean({
				description: 'Whether delegates of nations may start working papers.'
			}),
			showCalendar: t.arg.boolean(),
			guidePublished: t.arg.boolean({
				description:
					"Whether participants read the conference's preparation guide in the app, once their roles are released too; off, the dashboard links `linkToPreparationGuide`."
			}),
			seriesId: t.arg.id({
				description:
					'The conference series it belongs to (`conferenceSeriesList`); shared guide pages reach it only with one. `null` takes it out of its series. Project management only.'
			}),
			messagingEnabled: t.arg.boolean({
				description: 'Whether the people of the conference can write each other in the chats.'
			}),
			groupChatsEnabled: t.arg.boolean({
				description:
					'Whether the groups of the committees and custom roles are open to the participants seated there, once their seat is released. The team in a group writes any time.'
			}),
			qrCorporateDesign: t.arg.boolean({
				description:
					'Whether the QR codes the app shows and prints are in the corporate design (round blue modules, the emblem where there is room) or plain black squares. The application documents always carry plain ones.'
			}),
			timezone: t.arg
				.string({ description: 'An IANA time zone, such as `Europe/Berlin`.' })
				.validate(conferenceSettingSchemas.timezone),
			nametagBinCount: t.arg
				.int({ description: 'How many tables the nametags are handed out at.' })
				.validate(conferenceSettingSchemas.nametagBinCount),
			maxCollectiveGroupSize: t.arg
				.int({
					description:
						'Up to how many applicants of one supervisor and school are decided on together (all get a seat or none), which the assignment warns about; `null` switches it off.'
				})
				.validate(conferenceSettingSchemas.maxCollectiveGroupSize),
			maxGuaranteedSeatsPerForeignSchool: t.arg
				.int({
					description:
						'How many people of one Auslandsschule may be given a guaranteed seat before the assignment warns; `null` for no limit.'
				})
				.validate(conferenceSettingSchemas.maxGuaranteedSeatsPerForeignSchool),
			maxForeignGuaranteedSeatsPercent: t.arg
				.int({
					description:
						'Which share (0 to 100 percent) of all seats the Auslandsschulen together may be given as guaranteed seats before the assignment warns; `null` for no limit.'
				})
				.validate(conferenceSettingSchemas.maxForeignGuaranteedSeatsPercent),
			participantMinAge: t.arg
				.int({
					description:
						'How old participants are at least on the first conference day; `null` for no lower limit. Outside the range the entry flows warn, nothing is refused.'
				})
				.validate(conferenceSettingSchemas.participantMinAge),
			participantMaxAge: t.arg
				.int({
					description:
						'How old participants are at most on the first conference day; `null` for no upper limit.'
				})
				.validate(conferenceSettingSchemas.participantMaxAge),
			supervisorMinAge: t.arg
				.int({
					description:
						'How old supervisors are at least on the first conference day; `null` for no limit.'
				})
				.validate(conferenceSettingSchemas.supervisorMinAge),
			ageOfMajority: t.arg
				.int({
					description:
						'From which age (14 to 21) a person counts as of age on the first conference day; younger people and people without a birthday are minors, whose guardians sign. A change takes back digital signatures that recorded the other answer. `null` keeps it.'
				})
				.validate(conferenceSettingSchemas.ageOfMajority),
			state: t.arg({ type: conferenceStateEnum }),
			applicationDeadline: t.arg({ type: 'DateTime' }),
			startConference: t.arg({ type: 'DateTime' }),
			endConference: t.arg({ type: 'DateTime' }),
			registrationDeadlineGracePeriodMinutes: t.arg
				.int({
					description: 'How long after the application deadline applications are still taken.'
				})
				.validate(conferenceSettingSchemas.registrationDeadlineGracePeriodMinutes),
			unlockPayments: t.arg.boolean(),
			unlockDocuments: t.arg.boolean(),
			signButtonLabel: t.arg
				.string({
					description:
						'The label of the button participants sign their application documents with in the app (at most 60 characters). Empty or `null` puts back the translated default ("Verbindlich unterschreiben").'
				})
				.validate(conferenceSettingSchemas.signButtonLabel),
			postalDeadline: t.arg({
				type: 'DateTime',
				description:
					'Until when the postal documents are to arrive; shown on the postal registration page and the dashboards. `null` clears it.'
			}),
			postalLostAfterDays: t.arg
				.int({
					description:
						'After how many days documents said to be in the post that have not arrived count as possibly lost (1 to 120).'
				})
				.validate(conferenceSettingSchemas.postalLostAfterDays),
			feeAmount: t.arg.float().validate(conferenceSettingSchemas.feeAmount),
			paymentDeadline: t.arg({
				type: 'DateTime',
				description:
					'Until when the fee is to be paid; shown on the payment page and reminded of by mail. `null` clears it.'
			}),
			bankAccountHolder: t.arg.string(),
			iban: t.arg
				.string({ description: "Any country's IBAN, spaces allowed." })
				.validate(conferenceSettingSchemas.iban),
			bic: t.arg
				.string({ description: 'A BIC of 8 or 11 characters.' })
				.validate(conferenceSettingSchemas.bic),
			bankName: t.arg.string(),
			currency: t.arg
				.string({ description: 'A three letter code, such as `EUR`.' })
				.validate(conferenceSettingSchemas.currency),
			postalName: t.arg.string(),
			postalStreet: t.arg.string(),
			postalApartment: t.arg.string(),
			postalZip: t.arg.string(),
			postalCity: t.arg.string(),
			postalCountry: t.arg.string(),
			imageFileId: t.arg.id({ description: fileArgDescription }),
			emblemFileId: t.arg.id({ description: fileArgDescription }),
			logoFileId: t.arg.id({ description: fileArgDescription }),
			certificateFileId: t.arg.id({ description: fileArgDescription })
		},
		resolve: async (query, _root, args, ctx) => {
			await assertCanUpdateConference({ ctx, args });
			await assertCanClaimConferenceFiles({ ctx, args });
			await updateConference(args);

			return db.query.conference
				.findFirst(query(await readableConference({ ctx, id: args.id })))
				.then(assertFindFirstExists);
		}
	}),

	setDocumentLayout: t.drizzleField({
		description:
			"Places a document's generated parts on the conference's template (the layout editor in the document settings); `null` returns that document to the default positions. A layout that does not fit the document is refused with INVALID_INPUT.",
		// The conference, so the client's cache holds the new layouts at once.
		type: ConferenceRef,
		args: t.validate(
			{
				conferenceId: t.arg.id({ required: true }),
				document: t.arg({ type: LayoutDocumentEnum, required: true }),
				layout: t.arg({
					type: 'JSON',
					description:
						'Where each element goes, by the element names of `#lib/helpers/documentLayout`; elements left out keep their defaults.'
				})
			},
			documentLayoutArgsSchema
		),
		resolve: async (query, _root, args, ctx) => {
			await assertCanSetDocumentLayout({ ctx, conferenceId: args.conferenceId });
			const { conferenceId, document, layout } = args;
			await updateConference({ id: conferenceId, documentLayout: { document, layout } });
			return db.query.conference
				.findFirst(query(await readableConference({ ctx, id: args.conferenceId })))
				.then(assertFindFirstExists);
		}
	}),

	seedNewConference: t.drizzleField({
		description:
			'Creates a whole conference - committees, non-state actors and custom roles - from a seeding document (JSON, as string or parsed). System admins only. A malformed document, or one naming unknown nations, is refused with INVALID_INPUT.',
		type: ConferenceRef,
		args: { data: t.arg({ type: 'JSON', required: true }).validate(seedingDataSchema) },
		resolve: async (query, _root, args, ctx) => {
			assertCanSeedConference(ctx);
			const id = await seedConference(args.data);

			return db.query.conference
				.findFirst(query(await readableConference({ ctx, id })))
				.then(assertFindFirstExists);
		}
	})
}));

schemaBuilder.queryFields((t) => ({
	getAllConferenceNations: t.drizzleField({
		description:
			"Every nation seated in any of a conference's committees, each once. NOT_FOUND for a conference the caller may not read.",
		type: [NationRef],
		args: { conferenceId: t.arg.id({ required: true }) },
		resolve: async (query, _root, args, ctx) => {
			await assertCanReadConference({ ctx, conferenceId: args.conferenceId });

			return db.query.nation.findMany(
				query({
					where: { conferenceRoles: { conferenceId: args.conferenceId, committees: true } }
				})
			);
		}
	})
}));

/** What the feature switches need beyond the conference row (`#lib/helpers/conferenceFeatures`). */
const ConferenceFeatureContent = schemaBuilder.simpleObject('ConferenceFeatureContent', {
	fields: (t) => ({
		hasAgendaItem: t.boolean({
			description: 'Some committee has an agenda item (paper submission).'
		}),
		hasCalendarDay: t.boolean({ description: 'The calendar has a day (calendar).' }),
		hasPublishedGuide: t.boolean({ description: 'The guide sidebar is published (guide).' }),
		hasPublishedDocument: t.boolean({
			description: 'A document to sign is published (application documents).'
		})
	})
});

schemaBuilder.queryFields((t) => ({
	conferenceFeatureContent: t.field({
		description:
			"What a conference's feature switches need outside its own settings: an agenda item for the paper submission, a calendar day for the calendar, a published sidebar for the guide. `updateConference` refuses switching one on without it (CONFLICT). `editConferenceContent` in the conference (FORBIDDEN otherwise).",
		type: ConferenceFeatureContent,
		args: { conferenceId: t.arg.id({ required: true }) },
		smartSubscription: true,
		subscribe: (instance) => {
			for (const action of ['created', 'removed', 'updated'] as const) {
				committeeAgendaItemPubsub.registerOnInstance({ instance, action });
				calendarDayPubsub.registerOnInstance({ instance, action });
				guideOutlinePubsub.registerOnInstance({ instance, action });
			}
			conferencePubsub.registerOnInstance({ instance, action: 'updated' });
		},
		resolve: async (_root, args, ctx) => {
			await assertCanReadFeatureContent({ ctx, conferenceId: args.conferenceId });
			return loadConferenceFeatureContent({ conferenceId: args.conferenceId });
		}
	})
}));
