import { schemaBuilder } from '#api/rumble';

// The GraphQL types of the statistics about the conference's operational state: postal
// registration and payment, the waiting list, the supervisors and the papers. They describe the
// whole conference, whatever the filter. `statisticsViews.ts` computes them.

export const postalPaymentProgressType = schemaBuilder.simpleObject(
	'StatisticsResultPostalPaymentProgress',
	{
		description:
			'Postal registration and payment of the people expected to complete them: delegation members and single participants with a role, and supervisors who attend.',
		fields: (t) => ({
			maxParticipants: t.int({
				description: 'Everybody expected to complete them, the whole the other figures add up to.'
			}),
			postalDone: t.int({ description: 'Expected people whose postal registration is complete.' }),
			postalPending: t.int({
				description: 'Expected people whose postal registration is neither complete nor faulty.'
			}),
			postalProblem: t.int({
				description: 'Expected people whose postal registration has a problem.'
			}),
			postalPercentage: t.int({
				description:
					'`postalDone` of `maxParticipants`, in whole percent; 0 when nobody is expected.'
			}),
			paymentDone: t.int({ description: 'Expected people whose payment is complete.' }),
			paymentPending: t.int({ description: 'Expected people whose payment is still open.' }),
			paymentProblem: t.int({ description: 'Expected people whose payment has a problem.' }),
			paymentPercentage: t.int({
				description:
					'`paymentDone` of `maxParticipants`, in whole percent; 0 when nobody is expected.'
			}),
			bothComplete: t.int({ description: 'Expected people done with both.' }),
			postalOnlyComplete: t.int({
				description: 'Expected people done with the postal registration but not the payment.'
			}),
			paymentOnlyComplete: t.int({
				description: 'Expected people done with the payment but not the postal registration.'
			}),
			neitherComplete: t.int({
				description: 'Expected people done with neither, including those nothing is recorded for.'
			})
		})
	}
);

export const waitingListStats = schemaBuilder.simpleObject('StatisticsResultWaitingList', {
	description: "The conference's waiting list.",
	fields: (t) => ({
		total: t.int({ description: 'Every entry.' }),
		visible: t.int({ description: 'Entries the team has not hidden.' }),
		hidden: t.int({ description: 'Entries the team has hidden.' }),
		assigned: t.int({ description: 'Entries that got a seat.' }),
		unassigned: t.int({ description: 'Entries still waiting for a seat.' })
	})
});

export const supervisorStatsType = schemaBuilder.simpleObject('StatisticsResultSupervisorStats', {
	description:
		'Supervisors, by whether one of the people they supervise got a role ("accepted") and whether they plan to attend.',
	fields: (t) => ({
		total: t.int({ description: 'Every supervisor.' }),
		accepted: t.int({ description: 'Supervisors of whom someone they supervise got a role.' }),
		rejected: t.int({ description: 'Supervisors of whom nobody they supervise got a role.' }),
		plansAttendance: t.int({ description: 'Supervisors who plan to attend.' }),
		doesNotPlanAttendance: t.int({ description: 'Supervisors who do not plan to attend.' }),
		acceptedAndPresent: t.int({ description: 'Accepted supervisors who plan to attend.' }),
		acceptedAndNotPresent: t.int({
			description: 'Accepted supervisors who do not plan to attend.'
		}),
		rejectedAndPresent: t.int({ description: 'Rejected supervisors who plan to attend.' }),
		rejectedAndNotPresent: t.int({
			description: 'Rejected supervisors who do not plan to attend.'
		})
	})
});

const papersByTypeStats = schemaBuilder.simpleObject('StatisticsResultPapersByType', {
	description: 'Papers by type.',
	fields: (t) => ({
		positionPaper: t.int({ description: 'Position papers.' }),
		workingPaper: t.int({ description: 'Working papers.' }),
		introductionPaper: t.int({ description: 'Introduction papers.' })
	})
});

const papersByStatusStats = schemaBuilder.simpleObject('StatisticsResultPapersByStatus', {
	description: 'Papers by the status of their review.',
	fields: (t) => ({
		draft: t.int({ description: 'Papers not submitted yet.' }),
		submitted: t.int({ description: 'Papers submitted and waiting for a review.' }),
		changesRequested: t.int({ description: 'Papers a reviewer sent back for changes.' }),
		revised: t.int({ description: 'Papers revised after a review and waiting for the next one.' }),
		accepted: t.int({ description: 'Papers accepted by a reviewer.' })
	})
});

const papersByCommitteeStats = schemaBuilder.simpleObject('StatisticsResultPapersByCommittee', {
	description: 'The papers written for one committee.',
	fields: (t) => ({
		committeeId: t.string({ description: "The committee's id." }),
		name: t.string({ description: "The committee's name." }),
		abbreviation: t.string({ description: "The committee's abbreviation." }),
		count: t.int({ description: 'Papers for the committee.' })
	})
});

export const paperStatsType = schemaBuilder.simpleObject('StatisticsResultPaperStats', {
	description: "The conference's papers.",
	fields: (t) => ({
		total: t.int({ description: 'Every paper.' }),
		byType: t.field({ type: papersByTypeStats, description: 'Papers by type.' }),
		byStatus: t.field({ type: papersByStatusStats, description: 'Papers by status.' }),
		withReviews: t.int({ description: 'Papers with at least one review.' }),
		withoutReviews: t.int({ description: 'Papers without any review.' }),
		byCommittee: t.field({
			type: [papersByCommitteeStats],
			description:
				'Papers per committee of their agenda item; papers without an agenda item are left out.'
		})
	})
});

const transitBucket = schemaBuilder.simpleObject('StatisticsResultTransitBucket', {
	description: 'How many took a span of whole days.',
	fields: (t) => ({
		bucket: t.string({ description: 'The days, `0-2`, `3-5`, `6-9`, `10-14` or `15+`.' }),
		count: t.int({ description: 'How many took that long.' })
	})
});

const postalShipmentDay = schemaBuilder.simpleObject('StatisticsResultPostalShipmentDay', {
	description: 'One day of the postal timeline.',
	fields: (t) => ({
		date: t.field({ type: 'Date', description: 'The day (UTC).' }),
		sent: t.int({ description: 'Documents said to be put in the post that day.' }),
		arrived: t.int({ description: 'Documents that reached the team that day.' })
	})
});

export const postalShipmentsType = schemaBuilder.simpleObject('StatisticsResultPostalShipments', {
	description:
		'Where the postal documents of everybody who owes them are (delegation members, single participants, supervisors who attend), from what they or their supervisors said and what arrived. Current, not from the nightly views; ignores the filter.',
	fields: (t) => ({
		expected: t.int({ description: 'Everybody who owes documents.' }),
		notSent: t.int({ description: 'Nobody said they are sent, and nothing arrived.' }),
		inTransit: t.int({ description: 'Said to be sent, not arrived, within `lostAfterDays`.' }),
		possiblyLost: t.int({
			description: 'Said to be sent `lostAfterDays` days ago or longer, and not arrived.'
		}),
		arrived: t.int({ description: 'Something of them reached the team.' }),
		arrivedAfterReport: t.int({ description: 'Arrived after somebody said they were sent.' }),
		arrivedWithoutReport: t.int({ description: 'Arrived without anybody saying so before.' }),
		reportedBySupervisor: t.int({ description: 'Said to be sent by a supervisor of the person.' }),
		lostAfterDays: t.int({ description: 'The conference setting `postalLostAfterDays`.' }),
		medianTransitDays: t.float({
			nullable: true,
			description: 'The median days from the report to the arrival; null before any arrived.'
		}),
		transitDays: t.field({
			type: [transitBucket],
			description: 'How many days arrived documents took from the report.'
		}),
		waitingDays: t.field({
			type: [transitBucket],
			description: 'How many days documents not arrived yet have been on their way.'
		}),
		timeline: t.field({
			type: [postalShipmentDay],
			description: 'Sent and arrived per day, the last six weeks.'
		})
	})
});

const paymentTransferDay = schemaBuilder.simpleObject('StatisticsResultPaymentTransferDay', {
	description: 'One day of the payment timeline.',
	fields: (t) => ({
		date: t.field({ type: 'Date', description: 'The day (UTC).' }),
		reported: t.float({ description: 'The amount said to be transferred that day.' }),
		received: t.float({ description: 'The amount received that day.' })
	})
});

export const paymentTransfersType = schemaBuilder.simpleObject('StatisticsResultPaymentTransfers', {
	description:
		'The money on its way: payment references not given up, by whether the payer said they transferred and whether it was received. Current, not from the nightly views; ignores the filter.',
	fields: (t) => ({
		inTransitCount: t.int({ description: 'References said to be transferred, not received.' }),
		inTransitAmount: t.float({ description: 'Their amount.' }),
		inTransitPeople: t.int({ description: 'The people they cover.' }),
		overdueCount: t.int({
			description: 'Of those, said to be transferred `overdueAfterDays` days ago or longer.'
		}),
		overdueAmount: t.float({ description: 'Their amount.' }),
		overdueAfterDays: t.int({ description: 'After how many days a transfer counts as overdue.' }),
		unreportedCount: t.int({ description: 'References nobody said they transferred yet.' }),
		unreportedAmount: t.float({ description: 'Their amount.' }),
		receivedAmount: t.float({ description: 'The amount of received references.' }),
		medianTransferDays: t.float({
			nullable: true,
			description: 'The median days from the report to the receipt; null before any.'
		}),
		transferDays: t.field({
			type: [transitBucket],
			description: 'How many days received transfers took from the report.'
		}),
		timeline: t.field({
			type: [paymentTransferDay],
			description: 'Amounts reported and received per day, the last six weeks.'
		})
	})
});

const documentProgressDay = schemaBuilder.simpleObject('StatisticsResultDocumentDay', {
	description: 'One day of a document timeline.',
	fields: (t) => ({
		date: t.field({ type: 'Date', description: 'The day (UTC).' }),
		signed: t.int({ description: 'Valid signatures made that day.' })
	})
});

export const documentProgressType = schemaBuilder.simpleObject('StatisticsResultDocumentProgress', {
	description:
		'How far the people a published document asks are with it, by its status (`documentStatuses`). Current; ignores the filter.',
	fields: (t) => ({
		documentId: t.string(),
		title: t.string(),
		asked: t.int({ description: 'Everybody the document asks for a signature.' }),
		open: t.int(),
		inProgress: t.int({ description: 'Answers saved, not signed.' }),
		resign: t.int({ description: 'Their signature was taken back; to sign again.' }),
		awaitingGuardian: t.int({ description: 'Signed by a minor, the guardians have not yet.' }),
		inReview: t.int({ description: 'Marked for review by the team.' }),
		problem: t.int({ description: 'Marked as a problem by the team.' }),
		complete: t.int(),
		timeline: t.field({
			type: [documentProgressDay],
			description: 'Valid signatures per day, the last six weeks.'
		})
	})
});
