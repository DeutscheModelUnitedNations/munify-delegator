import { objectType } from '#api/rumble';

// The GraphQL types of the statistics about the conference's operational state: postal
// registration and payment, the waiting list, the supervisors and the papers. They describe the
// whole conference, whatever the filter. `statisticsViews.ts` computes them.

export const postalPaymentProgressType = objectType('StatisticsResultPostalPaymentProgress', {
	description:
		'Postal registration and payment of the people expected to complete them: delegation members and single participants with a role, and supervisors who attend.',
	fields: {
		maxParticipants: {
			type: 'Int',
			description: 'Everybody expected to complete them, the whole the other figures add up to.'
		},
		postalDone: {
			type: 'Int',
			description: 'Expected people whose postal registration is complete.'
		},
		postalPending: {
			type: 'Int',
			description: 'Expected people whose postal registration is neither complete nor faulty.'
		},
		postalProblem: {
			type: 'Int',
			description: 'Expected people whose postal registration has a problem.'
		},
		postalPercentage: {
			type: 'Int',
			description: '`postalDone` of `maxParticipants`, in whole percent; 0 when nobody is expected.'
		},
		paymentDone: { type: 'Int', description: 'Expected people whose payment is complete.' },
		paymentPending: { type: 'Int', description: 'Expected people whose payment is still open.' },
		paymentProblem: { type: 'Int', description: 'Expected people whose payment has a problem.' },
		paymentPercentage: {
			type: 'Int',
			description:
				'`paymentDone` of `maxParticipants`, in whole percent; 0 when nobody is expected.'
		},
		bothComplete: { type: 'Int', description: 'Expected people done with both.' },
		postalOnlyComplete: {
			type: 'Int',
			description: 'Expected people done with the postal registration but not the payment.'
		},
		paymentOnlyComplete: {
			type: 'Int',
			description: 'Expected people done with the payment but not the postal registration.'
		},
		neitherComplete: {
			type: 'Int',
			description: 'Expected people done with neither, including those nothing is recorded for.'
		}
	}
});

export const waitingListStats = objectType('StatisticsResultWaitingList', {
	description: "The conference's waiting list.",
	fields: {
		total: { type: 'Int', description: 'Every entry.' },
		visible: { type: 'Int', description: 'Entries the team has not hidden.' },
		hidden: { type: 'Int', description: 'Entries the team has hidden.' },
		assigned: { type: 'Int', description: 'Entries that got a seat.' },
		unassigned: { type: 'Int', description: 'Entries still waiting for a seat.' }
	}
});

export const supervisorStatsType = objectType('StatisticsResultSupervisorStats', {
	description:
		'Supervisors, by whether one of the people they supervise got a role ("accepted") and whether they plan to attend.',
	fields: {
		total: { type: 'Int', description: 'Every supervisor.' },
		accepted: {
			type: 'Int',
			description: 'Supervisors of whom someone they supervise got a role.'
		},
		rejected: { type: 'Int', description: 'Supervisors of whom nobody they supervise got a role.' },
		plansAttendance: { type: 'Int', description: 'Supervisors who plan to attend.' },
		doesNotPlanAttendance: { type: 'Int', description: 'Supervisors who do not plan to attend.' },
		acceptedAndPresent: { type: 'Int', description: 'Accepted supervisors who plan to attend.' },
		acceptedAndNotPresent: {
			type: 'Int',
			description: 'Accepted supervisors who do not plan to attend.'
		},
		rejectedAndPresent: { type: 'Int', description: 'Rejected supervisors who plan to attend.' },
		rejectedAndNotPresent: {
			type: 'Int',
			description: 'Rejected supervisors who do not plan to attend.'
		}
	}
});

const papersByTypeStats = objectType('StatisticsResultPapersByType', {
	description: 'Papers by type.',
	fields: {
		positionPaper: { type: 'Int', description: 'Position papers.' },
		workingPaper: { type: 'Int', description: 'Working papers.' },
		introductionPaper: { type: 'Int', description: 'Introduction papers.' }
	}
});

const papersByStatusStats = objectType('StatisticsResultPapersByStatus', {
	description: 'Papers by the status of their review.',
	fields: {
		draft: { type: 'Int', description: 'Papers not submitted yet.' },
		submitted: { type: 'Int', description: 'Papers submitted and waiting for a review.' },
		changesRequested: { type: 'Int', description: 'Papers a reviewer sent back for changes.' },
		revised: {
			type: 'Int',
			description: 'Papers revised after a review and waiting for the next one.'
		},
		accepted: { type: 'Int', description: 'Papers accepted by a reviewer.' }
	}
});

const papersByCommitteeStats = objectType('StatisticsResultPapersByCommittee', {
	description: 'The papers written for one committee.',
	fields: {
		committeeId: { type: 'String', description: "The committee's id." },
		name: { type: 'String', description: "The committee's name." },
		abbreviation: { type: 'String', description: "The committee's abbreviation." },
		count: { type: 'Int', description: 'Papers for the committee.' }
	}
});

export const paperStatsType = objectType('StatisticsResultPaperStats', {
	description: "The conference's papers.",
	fields: {
		total: { type: 'Int', description: 'Every paper.' },
		byType: { type: papersByTypeStats, description: 'Papers by type.' },
		byStatus: { type: papersByStatusStats, description: 'Papers by status.' },
		withReviews: { type: 'Int', description: 'Papers with at least one review.' },
		withoutReviews: { type: 'Int', description: 'Papers without any review.' },
		byCommittee: {
			type: [papersByCommitteeStats],
			description:
				'Papers per committee of their agenda item; papers without an agenda item are left out.'
		}
	}
});

const transitBucket = objectType('StatisticsResultTransitBucket', {
	description: 'How many took a span of whole days.',
	fields: {
		bucket: { type: 'String', description: 'The days, `0-2`, `3-5`, `6-9`, `10-14` or `15+`.' },
		count: { type: 'Int', description: 'How many took that long.' }
	}
});

const postalShipmentDay = objectType('StatisticsResultPostalShipmentDay', {
	description: 'One day of the postal timeline.',
	fields: {
		date: { type: 'Date', description: 'The day (UTC).' },
		sent: { type: 'Int', description: 'Documents said to be put in the post that day.' },
		arrived: { type: 'Int', description: 'Documents that reached the team that day.' }
	}
});

export const postalShipmentsType = objectType('StatisticsResultPostalShipments', {
	description:
		'Where the postal documents of everybody who owes them are (delegation members, single participants, supervisors who attend), from what they or their supervisors said and what arrived. Current, not from the nightly views; ignores the filter.',
	fields: {
		expected: { type: 'Int', description: 'Everybody who owes documents.' },
		notSent: { type: 'Int', description: 'Nobody said they are sent, and nothing arrived.' },
		inTransit: {
			type: 'Int',
			description: 'Said to be sent, not arrived, within `lostAfterDays`.'
		},
		possiblyLost: {
			type: 'Int',
			description: 'Said to be sent `lostAfterDays` days ago or longer, and not arrived.'
		},
		arrived: { type: 'Int', description: 'Something of them reached the team.' },
		arrivedAfterReport: { type: 'Int', description: 'Arrived after somebody said they were sent.' },
		arrivedWithoutReport: { type: 'Int', description: 'Arrived without anybody saying so before.' },
		reportedBySupervisor: {
			type: 'Int',
			description: 'Said to be sent by a supervisor of the person.'
		},
		lostAfterDays: { type: 'Int', description: 'The conference setting `postalLostAfterDays`.' },
		medianTransitDays: {
			type: 'Float',
			nullable: true,
			description: 'The median days from the report to the arrival; null before any arrived.'
		},
		transitDays: {
			type: [transitBucket],
			description: 'How many days arrived documents took from the report.'
		},
		waitingDays: {
			type: [transitBucket],
			description: 'How many days documents not arrived yet have been on their way.'
		},
		timeline: {
			type: [postalShipmentDay],
			description: 'Sent and arrived per day, the last six weeks.'
		}
	}
});

const paymentTransferDay = objectType('StatisticsResultPaymentTransferDay', {
	description: 'One day of the payment timeline.',
	fields: {
		date: { type: 'Date', description: 'The day (UTC).' },
		reported: { type: 'Float', description: 'The amount said to be transferred that day.' },
		received: { type: 'Float', description: 'The amount received that day.' }
	}
});

export const paymentTransfersType = objectType('StatisticsResultPaymentTransfers', {
	description:
		'The money on its way: payment references not given up, by whether the payer said they transferred and whether it was received. Current, not from the nightly views; ignores the filter.',
	fields: {
		inTransitCount: {
			type: 'Int',
			description: 'References said to be transferred, not received.'
		},
		inTransitAmount: { type: 'Float', description: 'Their amount.' },
		inTransitPeople: { type: 'Int', description: 'The people they cover.' },
		overdueCount: {
			type: 'Int',
			description: 'Of those, said to be transferred `overdueAfterDays` days ago or longer.'
		},
		overdueAmount: { type: 'Float', description: 'Their amount.' },
		overdueAfterDays: {
			type: 'Int',
			description: 'After how many days a transfer counts as overdue.'
		},
		unreportedCount: { type: 'Int', description: 'References nobody said they transferred yet.' },
		unreportedAmount: { type: 'Float', description: 'Their amount.' },
		receivedAmount: { type: 'Float', description: 'The amount of received references.' },
		medianTransferDays: {
			type: 'Float',
			nullable: true,
			description: 'The median days from the report to the receipt; null before any.'
		},
		transferDays: {
			type: [transitBucket],
			description: 'How many days received transfers took from the report.'
		},
		timeline: {
			type: [paymentTransferDay],
			description: 'Amounts reported and received per day, the last six weeks.'
		}
	}
});
