import { queryField, enumType, objectType, databaseEnum } from '#api/rumble';
import { lookupScan } from './scanLookupService';
import { scannedUserId } from '#api/handlers/signedCode/signedCodeService';
import { assertCanLookupScan } from './scanLookupPermissions';
import { SCAN_ISSUES } from './scanCheck';

const administrativeStatusEnum = databaseEnum('administrativeStatus');

export const ScanIssueEnum = enumType('ScanIssue', {
	description:
		'An open point the check finds for a scanned person, most important first. `teamMember`: a team member, shown but never scanned in; `notInConference`: no part in the conference as a participant; `paymentOpen`: the payment is not complete; `termsOpen`: the terms and conditions are not signed; `guardianConsentOpen`: a minor whose guardian consent is not in; `mediaConsentOpen`: the media consent is not signed, or what it allows is not set; `surveyOptionMissing`: none of the survey options the session expects was picked; `alreadyScanned`: the session holds a scan of the person already.',
	values: SCAN_ISSUES
});

const ScanLookupResult = objectType('ScanLookupResult', {
	description:
		'What the entrance scanner shows of a scanned person: who they are, what they are in the conference and what is still open. When nothing was found, every field but `found` is empty, false or PENDING.',
	fields: {
		found: {
			type: 'Boolean',
			description: 'Whether the code leads to somebody with a part in the conference.'
		},
		userId: { type: 'String', nullable: true, description: "The person's user id." },
		givenName: { type: 'String', nullable: true, description: "The person's given name." },
		familyName: { type: 'String', nullable: true, description: "The person's family name." },
		birthday: { type: 'String', nullable: true, description: 'The calendar day as an ISO date.' },
		inConference: {
			type: 'Boolean',
			description:
				'Whether the person takes part as a participant (delegate, single participant, supervisor or on the waiting list); not for the team.'
		},
		isHeadDelegate: { type: 'Boolean', description: 'Head delegate of their delegation.' },
		isSupervisor: { type: 'Boolean', description: 'A supervisor in the conference.' },
		isTeamMember: { type: 'Boolean', description: "On the conference's team." },
		isWaitingList: { type: 'Boolean', description: 'On the waiting list of the conference.' },
		nationAlpha2Code: {
			type: 'String',
			nullable: true,
			description: "Their delegation's nation (alpha-2)."
		},
		nationAlpha3Code: {
			type: 'String',
			nullable: true,
			description: "Their delegation's nation (alpha-3)."
		},
		nonStateActorName: {
			type: 'String',
			nullable: true,
			description: "Their delegation's non-state actor."
		},
		nonStateActorIcon: {
			type: 'String',
			nullable: true,
			description: "The non-state actor's icon (a Phosphor name)."
		},
		committeeAbbreviation: { type: 'String', nullable: true, description: 'Their committee seat.' },
		singleRoleName: {
			type: 'String',
			nullable: true,
			description: "A single participant's custom role."
		},
		accessCardId: {
			type: 'String',
			nullable: true,
			description:
				'The access card they carry; only told for a running session that hands out cards (`BADGE`).'
		},
		didAttend: { type: 'Boolean', description: 'Whether their attendance has been recorded.' },
		paymentStatus: { type: administrativeStatusEnum, description: 'Their payment.' },
		termsAndConditions: {
			type: administrativeStatusEnum,
			description: 'Their signed terms and conditions.'
		},
		guardianConsent: {
			type: administrativeStatusEnum,
			description: "Their guardian's consent; only checked for minors."
		},
		missingSurveyOptions: {
			type: ['String'],
			description:
				'The titles of the survey options the session expects when the person picked none of them; empty when they did, or without a session expecting any.'
		},
		issues: {
			type: [ScanIssueEnum],
			description: 'What the check finds open for the person, most important first.'
		},
		checkPassed: { type: 'Boolean', description: 'Whether the check finds nothing open.' },
		mayRecordAnyway: {
			type: 'Boolean',
			description:
				'Whether a scan of the person can be recorded despite the open points: never for the team, somebody outside the conference or a repeated scan.'
		}
	}
});

queryField('scanLookup', {
	description:
		"Looks a scanned code up for the entrance scanner: a digital nametag's signed code, which has to be genuine, current and of this conference (INVALID_INPUT otherwise), or a user id - a printed nametag's barcode, or a person picked by hand. Any team member may use it, which the scanner is for (FORBIDDEN for anybody else), so it answers with this fixed set of fields instead of letting the caller read the participant's user and status rows, which only participant care may - and only for people with a part in the conference; anybody else is \"not found\". With a session it also tells whether the person picked one of the survey options the session expects; the titles come along, since the team members working the scanner may not read the survey itself. The check itself is made here: `issues`, `checkPassed` and `mayRecordAnyway` are what the scanner shows and acts on.",
	type: ScanLookupResult,
	args: {
		conferenceId: 'ID',
		code: {
			type: 'String',
			description: "The scanned code: a nametag's signed code (or its link), or a user id."
		},
		sessionId: {
			type: 'ID',
			nullable: true,
			description:
				'The scanner session the code was scanned in, whose expected survey options are checked; one of another conference is refused with INVALID_INPUT.'
		},
		asScan: {
			type: 'Boolean',
			nullable: true,
			description:
				'Whether the lookup is for a scan about to be recorded, which an earlier scan of the person in the session leaves open (`alreadyScanned`).'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanLookupScan({
			ctx,
			conferenceId: args.conferenceId,
			sessionId: args.sessionId
		});
		const userId = await scannedUserId({
			code: args.code,
			conferenceId: args.conferenceId,
			kinds: ['live']
		});
		return lookupScan({
			conferenceId: args.conferenceId,
			code: userId,
			sessionId: args.sessionId,
			asScan: args.asScan ?? false
		});
	}
});
