import { defineRelations } from 'drizzle-orm';
import * as schema from './schema';

/**
 * Relations are derived from prisma/schema.prisma rather than from drizzle-kit`s
 * introspection. Introspection collapses a join table into a many-to-many shortcut
 * (conference -> usersViaTeamMember), which hides the join row and makes its columns -
 * TeamMember.role among them - unfilterable. Almost every authorization rule needs that
 * role, so the join tables are exposed as first-class relations here, the way chase
 * writes them by hand. Field names match the Prisma ones so GraphQL field names are
 * unchanged.
 */
export const relations = defineRelations(schema, (r) => ({
	assignmentReview: {
		conference: r.one.conference({
			from: r.assignmentReview.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		delegation: r.one.delegation({
			from: r.assignmentReview.delegationId,
			to: r.delegation.id
		}),
		singleParticipant: r.one.singleParticipant({
			from: r.assignmentReview.singleParticipantId,
			to: r.singleParticipant.id
		}),
		prioritizedRole: r.one.conferenceRole({
			from: r.assignmentReview.prioritizedRoleId,
			to: r.conferenceRole.id
		})
	},
	assignmentSingleRole: {
		singleParticipant: r.one.singleParticipant({
			from: r.assignmentSingleRole.singleParticipantId,
			to: r.singleParticipant.id,
			optional: false
		}),
		role: r.one.conferenceRole({
			from: r.assignmentSingleRole.roleId,
			to: r.conferenceRole.id
		})
	},
	assignmentUnit: {
		conference: r.one.conference({
			from: r.assignmentUnit.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		sourceDelegation: r.one.delegation({
			from: r.assignmentUnit.sourceDelegationId,
			to: r.delegation.id
		}),
		sourceSingleParticipant: r.one.singleParticipant({
			from: r.assignmentUnit.sourceSingleParticipantId,
			to: r.singleParticipant.id
		}),
		role: r.one.conferenceRole({
			from: r.assignmentUnit.roleId,
			to: r.conferenceRole.id
		}),
		members: r.many.assignmentUnitMember({
			from: r.assignmentUnit.id,
			to: r.assignmentUnitMember.unitId
		})
	},
	assignmentUnitMember: {
		conference: r.one.conference({
			from: r.assignmentUnitMember.unitId.through(r.assignmentUnit.id),
			to: r.conference.id.through(r.assignmentUnit.conferenceId),
			optional: false
		}),
		unit: r.one.assignmentUnit({
			from: r.assignmentUnitMember.unitId,
			to: r.assignmentUnit.id,
			optional: false
		}),
		delegationMember: r.one.delegationMember({
			from: r.assignmentUnitMember.delegationMemberId,
			to: r.delegationMember.id,
			optional: false
		})
	},
	assignmentWeights: {
		conference: r.one.conference({
			from: r.assignmentWeights.conferenceId,
			to: r.conference.id,
			optional: false
		})
	},
	attendanceEntry: {
		conferenceParticipant: r.one.conferenceParticipant({
			from: r.attendanceEntry.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		recordedBy: r.one.user({
			from: r.attendanceEntry.recordedById,
			to: r.user.id,
			optional: false
		}),
		session: r.one.attendanceSession({
			from: r.attendanceEntry.sessionId,
			to: r.attendanceSession.id,
			optional: false
		})
	},
	attendanceSession: {
		conference: r.one.conference({
			from: r.attendanceSession.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		createdBy: r.one.user({
			from: r.attendanceSession.createdById,
			to: r.user.id,
			optional: false
		}),
		entries: r.many.attendanceEntry({
			from: r.attendanceSession.id,
			to: r.attendanceEntry.sessionId
		}),
		/** A scanned person who picked none of these is shown that as an open point */
		surveyOptions: r.many.surveyOption({
			from: r.attendanceSession.id.through(r.attendanceSessionToSurveyOption.a),
			to: r.surveyOption.id.through(r.attendanceSessionToSurveyOption.b)
		})
	},
	calendarDay: {
		conference: r.one.conference({
			from: r.calendarDay.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		entries: r.many.calendarEntry({
			from: r.calendarDay.id,
			to: r.calendarEntry.calendarDayId
		}),
		/** The conference's tracks that run on this day */
		tracks: r.many.calendarTrack({
			from: r.calendarDay.id.through(r.calendarDayToCalendarTrack.a),
			to: r.calendarTrack.id.through(r.calendarDayToCalendarTrack.b)
		})
	},
	calendarEntry: {
		calendarDay: r.one.calendarDay({
			from: r.calendarEntry.calendarDayId,
			to: r.calendarDay.id,
			optional: false
		}),
		tracks: r.many.calendarTrack({
			from: r.calendarEntry.id.through(r.calendarEntryToCalendarTrack.a),
			to: r.calendarTrack.id.through(r.calendarEntryToCalendarTrack.b)
		}),
		place: r.one.place({
			from: r.calendarEntry.placeId,
			to: r.place.id
		}),
		/** Only those who picked one of these see the entry; none means everybody */
		surveyOptions: r.many.surveyOption({
			from: r.calendarEntry.id.through(r.calendarEntryToSurveyOption.a),
			to: r.surveyOption.id.through(r.calendarEntryToSurveyOption.b)
		})
	},
	calendarTrack: {
		conference: r.one.conference({
			from: r.calendarTrack.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		calendarDays: r.many.calendarDay({
			from: r.calendarTrack.id.through(r.calendarDayToCalendarTrack.b),
			to: r.calendarDay.id.through(r.calendarDayToCalendarTrack.a)
		}),
		/** The committees whose members the track is for */
		committees: r.many.committee({
			from: r.calendarTrack.id.through(r.calendarTrackToCommittee.a),
			to: r.committee.id.through(r.calendarTrackToCommittee.b)
		}),
		/** The roles whose holders the track is for */
		conferenceRoles: r.many.conferenceRole({
			from: r.calendarTrack.id.through(r.calendarTrackToConferenceRole.a),
			to: r.conferenceRole.id.through(r.calendarTrackToConferenceRole.b)
		}),
		entries: r.many.calendarEntry({
			from: r.calendarTrack.id.through(r.calendarEntryToCalendarTrack.b),
			to: r.calendarEntry.id.through(r.calendarEntryToCalendarTrack.a)
		})
	},
	committee: {
		calendarTracks: r.many.calendarTrack({
			from: r.committee.id.through(r.calendarTrackToCommittee.b),
			to: r.calendarTrack.id.through(r.calendarTrackToCommittee.a)
		}),
		agendaItems: r.many.committeeAgendaItem({
			from: r.committee.id,
			to: r.committeeAgendaItem.committeeId
		}),
		conference: r.one.conference({
			from: r.committee.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		delegationMembers: r.many.delegationMember({
			from: r.committee.id,
			to: r.delegationMember.assignedCommitteeId
		}),
		// the nation roles the committee seats
		roles: r.many.conferenceRole({
			from: r.committee.id.through(r.committeeToRole.a),
			to: r.conferenceRole.id.through(r.committeeToRole.b)
		}),
		resolutions: r.many.resolution({
			from: r.committee.id,
			to: r.resolution.committeeId
		})
	},
	committeeAgendaItem: {
		committee: r.one.committee({
			from: r.committeeAgendaItem.committeeId,
			to: r.committee.id,
			optional: false
		}),
		papers: r.many.paper({
			from: r.committeeAgendaItem.id,
			to: r.paper.agendaItemId
		})
	},
	conference: {
		documents: r.many.conferenceDocument({
			from: r.conference.id,
			to: r.conferenceDocument.conferenceId
		}),
		series: r.one.conferenceSeries({
			from: r.conference.seriesId,
			to: r.conferenceSeries.id
		}),
		guideOutline: r.one.guideOutline({
			from: r.conference.id,
			to: r.guideOutline.conferenceId
		}),
		imageFile: r.one.storedFile({
			from: r.conference.imageFileId,
			to: r.storedFile.id
		}),
		emblemFile: r.one.storedFile({
			from: r.conference.emblemFileId,
			to: r.storedFile.id
		}),
		logoFile: r.one.storedFile({
			from: r.conference.logoFileId,
			to: r.storedFile.id
		}),
		contractFile: r.one.storedFile({
			from: r.conference.contractFileId,
			to: r.storedFile.id
		}),
		guardianConsentFile: r.one.storedFile({
			from: r.conference.guardianConsentFileId,
			to: r.storedFile.id
		}),
		mediaConsentFile: r.one.storedFile({
			from: r.conference.mediaConsentFileId,
			to: r.storedFile.id
		}),
		termsAndConditionsFile: r.one.storedFile({
			from: r.conference.termsAndConditionsFileId,
			to: r.storedFile.id
		}),
		certificateFile: r.one.storedFile({
			from: r.conference.certificateFileId,
			to: r.storedFile.id
		}),
		WaitingListEntry: r.many.waitingListEntry({
			from: r.conference.id,
			to: r.waitingListEntry.conferenceId
		}),
		calendarDays: r.many.calendarDay({
			from: r.conference.id,
			to: r.calendarDay.conferenceId
		}),
		calendarTracks: r.many.calendarTrack({
			from: r.conference.id,
			to: r.calendarTrack.conferenceId
		}),
		committees: r.many.committee({
			from: r.conference.id,
			to: r.committee.conferenceId
		}),
		conferenceSupervisors: r.many.conferenceSupervisor({
			from: r.conference.id.through(r.conferenceParticipant.conferenceId),
			to: r.conferenceSupervisor.conferenceParticipantId.through(r.conferenceParticipant.id)
		}),
		conferenceParticipants: r.many.conferenceParticipant({
			from: r.conference.id,
			to: r.conferenceParticipant.conferenceId
		}),
		delegationMembers: r.many.delegationMember({
			from: r.conference.id.through(r.conferenceParticipant.conferenceId),
			to: r.delegationMember.conferenceParticipantId.through(r.conferenceParticipant.id)
		}),
		delegations: r.many.delegation({
			from: r.conference.id,
			to: r.delegation.conferenceId
		}),
		roles: r.many.conferenceRole({
			from: r.conference.id,
			to: r.conferenceRole.conferenceId
		}),
		papers: r.many.paper({
			from: r.conference.id.through(r.delegation.conferenceId),
			to: r.paper.delegationId.through(r.delegation.id)
		}),
		paymentTransactions: r.many.paymentTransaction({
			from: r.conference.id.through(r.conferenceParticipant.conferenceId),
			to: r.paymentTransaction.payerParticipantId.through(r.conferenceParticipant.id)
		}),
		places: r.many.place({
			from: r.conference.id,
			to: r.place.conferenceId
		}),
		resolutions: r.many.resolution({
			from: r.conference.id,
			to: r.resolution.conferenceId
		}),
		singleParticipants: r.many.singleParticipant({
			from: r.conference.id.through(r.conferenceParticipant.conferenceId),
			to: r.singleParticipant.conferenceParticipantId.through(r.conferenceParticipant.id)
		}),
		surveyQuestions: r.many.surveyQuestion({
			from: r.conference.id,
			to: r.surveyQuestion.conferenceId
		}),
		teamMemberInvitations: r.many.teamMemberInvitation({
			from: r.conference.id,
			to: r.teamMemberInvitation.conferenceId
		}),
		teamMembers: r.many.teamMember({
			from: r.conference.id,
			to: r.teamMember.conferenceId
		})
	},
	conferenceParticipant: {
		documentSignatures: r.many.documentSignature({
			from: r.conferenceParticipant.id,
			to: r.documentSignature.participantId
		}),
		documentProgress: r.many.documentProgress({
			from: r.conferenceParticipant.id,
			to: r.documentProgress.participantId
		}),
		guardianSheets: r.many.guardianSheet({
			from: r.conferenceParticipant.id,
			to: r.guardianSheet.participantId
		}),
		documentReviews: r.many.participantDocumentReview({
			from: r.conferenceParticipant.id,
			to: r.participantDocumentReview.participantId
		}),
		attendanceEntries: r.many.attendanceEntry({
			from: r.conferenceParticipant.id,
			to: r.attendanceEntry.conferenceParticipantId
		}),
		conference: r.one.conference({
			from: r.conferenceParticipant.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		user: r.one.user({
			from: r.conferenceParticipant.userId,
			to: r.user.id,
			optional: false
		}),
		// who supervises the person
		supervisors: r.many.conferenceSupervisor({
			from: r.conferenceParticipant.id.through(r.supervision.b),
			to: r.conferenceSupervisor.id.through(r.supervision.a)
		}),
		delegationMember: r.one.delegationMember({
			from: r.conferenceParticipant.id,
			to: r.delegationMember.conferenceParticipantId
		}),
		singleParticipant: r.one.singleParticipant({
			from: r.conferenceParticipant.id,
			to: r.singleParticipant.conferenceParticipantId
		}),
		// the person as a supervisor themselves
		conferenceSupervisor: r.one.conferenceSupervisor({
			from: r.conferenceParticipant.id,
			to: r.conferenceSupervisor.conferenceParticipantId
		}),
		school: r.one.school({
			from: r.conferenceParticipant.schoolId,
			to: r.school.id
		}),
		postalScans: r.many.postalScan({
			from: r.conferenceParticipant.id,
			to: r.postalScan.conferenceParticipantId
		}),
		agreementDetails: r.many.agreementDetail({
			from: r.conferenceParticipant.id,
			to: r.agreementDetail.conferenceParticipantId
		})
	},
	postalScan: {
		participant: r.one.conferenceParticipant({
			from: r.postalScan.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		file: r.one.storedFile({
			from: r.postalScan.fileId,
			to: r.storedFile.id,
			optional: false
		})
	},
	agreementDetail: {
		participant: r.one.conferenceParticipant({
			from: r.agreementDetail.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		})
	},
	conferenceSupervisor: {
		conference: r.one.conference({
			from: r.conferenceSupervisor.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.conference.id.through(r.conferenceParticipant.conferenceId),
			optional: false
		}),
		// The person's own school; a supervisor registration keeps none of its own.
		school: r.one.school({
			from: r.conferenceSupervisor.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.school.id.through(r.conferenceParticipant.schoolId)
		}),
		// Supervision links people (`conferenceParticipant`); these two read it as the registrations
		// the supervised people hold, which is what most of the app wants to show.
		supervised: r.many.conferenceParticipant({
			from: r.conferenceSupervisor.id.through(r.supervision.a),
			to: r.conferenceParticipant.id.through(r.supervision.b)
		}),
		supervisedDelegationMembers: r.many.delegationMember({
			from: r.conferenceSupervisor.id.through(r.supervision.a),
			to: r.delegationMember.conferenceParticipantId.through(r.supervision.b)
		}),
		supervisedSingleParticipants: r.many.singleParticipant({
			from: r.conferenceSupervisor.id.through(r.supervision.a),
			to: r.singleParticipant.conferenceParticipantId.through(r.supervision.b)
		}),
		participant: r.one.conferenceParticipant({
			from: r.conferenceSupervisor.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		user: r.one.user({
			from: r.conferenceSupervisor.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.user.id.through(r.conferenceParticipant.userId),
			optional: false
		})
	},
	conferenceRole: {
		calendarTracks: r.many.calendarTrack({
			from: r.conferenceRole.id.through(r.calendarTrackToConferenceRole.b),
			to: r.calendarTrack.id.through(r.calendarTrackToConferenceRole.a)
		}),
		conference: r.one.conference({
			from: r.conferenceRole.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		nation: r.one.nation({
			from: r.conferenceRole.nationAlpha3Code,
			to: r.nation.alpha3Code
		}),
		committees: r.many.committee({
			from: r.conferenceRole.id.through(r.committeeToRole.b),
			to: r.committee.id.through(r.committeeToRole.a)
		}),
		assignedDelegations: r.many.delegation({
			from: r.conferenceRole.id,
			to: r.delegation.assignedRoleId
		}),
		assignedSingleParticipants: r.many.singleParticipant({
			from: r.conferenceRole.id,
			to: r.singleParticipant.assignedRoleId
		}),
		roleApplications: r.many.roleApplication({
			from: r.conferenceRole.id,
			to: r.roleApplication.roleId
		}),
		appliedSingleParticipants: r.many.singleParticipant({
			from: r.conferenceRole.id.through(r.singleParticipantRoleWish.a),
			to: r.singleParticipant.id.through(r.singleParticipantRoleWish.b)
		})
	},
	delegation: {
		appliedForRoles: r.many.roleApplication({
			from: r.delegation.id,
			to: r.roleApplication.delegationId
		}),
		assignedRole: r.one.conferenceRole({
			from: r.delegation.assignedRoleId,
			to: r.conferenceRole.id
		}),
		// The team's review of the application, so lists of delegations can filter by it.
		assignmentReview: r.one.assignmentReview({
			from: r.delegation.id,
			to: r.assignmentReview.delegationId
		}),
		conference: r.one.conference({
			from: r.delegation.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		members: r.many.delegationMember({
			from: r.delegation.id,
			to: r.delegationMember.delegationId
		}),
		papers: r.many.paper({
			from: r.delegation.id,
			to: r.paper.delegationId
		})
	},
	delegationMember: {
		assignedCommittee: r.one.committee({
			from: r.delegationMember.assignedCommitteeId,
			to: r.committee.id
		}),
		conference: r.one.conference({
			from: r.delegationMember.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.conference.id.through(r.conferenceParticipant.conferenceId),
			optional: false
		}),
		delegation: r.one.delegation({
			from: r.delegationMember.delegationId,
			to: r.delegation.id,
			optional: false
		}),
		participant: r.one.conferenceParticipant({
			from: r.delegationMember.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		// The person's own school, readable with the membership; the delegation keeps none.
		school: r.one.school({
			from: r.delegationMember.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.school.id.through(r.conferenceParticipant.schoolId)
		}),
		// the person's supervisors, through their `conferenceParticipant`
		supervisors: r.many.conferenceSupervisor({
			from: r.delegationMember.conferenceParticipantId.through(r.supervision.b),
			to: r.conferenceSupervisor.id.through(r.supervision.a)
		}),
		user: r.one.user({
			from: r.delegationMember.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.user.id.through(r.conferenceParticipant.userId),
			optional: false
		})
	},
	nation: {
		conferenceRoles: r.many.conferenceRole({
			from: r.nation.alpha3Code,
			to: r.conferenceRole.nationAlpha3Code
		})
	},
	paper: {
		authorParticipant: r.one.conferenceParticipant({
			from: r.paper.authorParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		agendaItem: r.one.committeeAgendaItem({
			from: r.paper.agendaItemId,
			to: r.committeeAgendaItem.id
		}),
		author: r.one.user({
			from: r.paper.authorParticipantId.through(r.conferenceParticipant.id),
			to: r.user.id.through(r.conferenceParticipant.userId),
			optional: false
		}),
		conference: r.one.conference({
			from: r.paper.delegationId.through(r.delegation.id),
			to: r.conference.id.through(r.delegation.conferenceId),
			optional: false
		}),
		delegation: r.one.delegation({
			from: r.paper.delegationId,
			to: r.delegation.id,
			optional: false
		}),
		versions: r.many.paperVersion({
			from: r.paper.id,
			to: r.paperVersion.paperId
		})
	},
	paperReview: {
		paperVersion: r.one.paperVersion({
			from: r.paperReview.paperVersionId,
			to: r.paperVersion.id,
			optional: false
		}),
		reviewer: r.one.user({
			from: r.paperReview.reviewerId,
			to: r.user.id,
			// masked for the author of an anonymous review (`anonymousAs`)
			optional: true
		})
	},
	paperReviewDraft: {
		paper: r.one.paper({
			from: r.paperReviewDraft.paperId,
			to: r.paper.id,
			optional: false
		}),
		paperVersion: r.one.paperVersion({
			from: r.paperReviewDraft.paperVersionId,
			to: r.paperVersion.id,
			optional: false
		})
	},
	paperVersion: {
		paper: r.one.paper({
			from: r.paperVersion.paperId,
			to: r.paper.id,
			optional: false
		}),
		reviews: r.many.paperReview({
			from: r.paperVersion.id,
			to: r.paperReview.paperVersionId
		}),
		editedBy: r.one.user({
			from: r.paperVersion.editedByUserId,
			to: r.user.id,
			// masked for everyone outside the paper team
			optional: true
		})
	},
	bankTransfer: {
		paymentTransaction: r.one.paymentTransaction({
			from: r.bankTransfer.paymentTransactionId,
			to: r.paymentTransaction.id,
			optional: false
		})
	},
	paymentTransaction: {
		payer: r.one.conferenceParticipant({
			from: r.paymentTransaction.payerParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		conference: r.one.conference({
			from: r.paymentTransaction.payerParticipantId.through(r.conferenceParticipant.id),
			to: r.conference.id.through(r.conferenceParticipant.conferenceId),
			optional: false
		}),
		paymentFor: r.many.userReferenceInPaymentTransaction({
			from: r.paymentTransaction.id,
			to: r.userReferenceInPaymentTransaction.paymentTransactionId
		}),
		bankTransfers: r.many.bankTransfer({
			from: r.paymentTransaction.id,
			to: r.bankTransfer.paymentTransactionId
		}),
		user: r.one.user({
			from: r.paymentTransaction.payerParticipantId.through(r.conferenceParticipant.id),
			to: r.user.id.through(r.conferenceParticipant.userId),
			optional: false
		})
	},
	// The rows holding a file, one relation per column: what the `storedFile` read rules
	// (`storedFilePermissions.ts`) decide by - whoever may read the holding row's file reads the file.
	storedFile: {
		imageOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.imageFileId
		}),
		emblemOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.emblemFileId
		}),
		logoOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.logoFileId
		}),
		contractOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.contractFileId
		}),
		guardianConsentOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.guardianConsentFileId
		}),
		mediaConsentOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.mediaConsentFileId
		}),
		termsAndConditionsOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.termsAndConditionsFileId
		}),
		certificateOf: r.many.conference({
			from: r.storedFile.id,
			to: r.conference.certificateFileId
		}),
		sitePlanOf: r.many.place({
			from: r.storedFile.id,
			to: r.place.sitePlanFileId
		}),
		resolutionOf: r.many.resolution({
			from: r.storedFile.id,
			to: r.resolution.fileId
		}),
		announcementAttachmentOf: r.many.announcementAttachment({
			from: r.storedFile.id,
			to: r.announcementAttachment.fileId
		}),
		postalScanOf: r.many.postalScan({
			from: r.storedFile.id,
			to: r.postalScan.fileId
		}),
		signaturePdfOf: r.many.documentSignature({
			from: r.storedFile.id,
			to: r.documentSignature.pdfFileId,
			alias: 'signaturePdfFile'
		}),
		signatureImageOf: r.many.documentSignature({
			from: r.storedFile.id,
			to: r.documentSignature.signatureFileId,
			alias: 'signatureFile'
		}),
		guardianSheetPdfOf: r.many.guardianSheet({
			from: r.storedFile.id,
			to: r.guardianSheet.pdfFileId,
			alias: 'guardianSheetPdfFile'
		}),
		guidePageFileOf: r.many.guidePageFile({
			from: r.storedFile.id,
			to: r.guidePageFile.fileId
		})
	},
	place: {
		sitePlanFile: r.one.storedFile({
			from: r.place.sitePlanFileId,
			to: r.storedFile.id
		}),
		calendarEntries: r.many.calendarEntry({
			from: r.place.id,
			to: r.calendarEntry.placeId
		}),
		conference: r.one.conference({
			from: r.place.conferenceId,
			to: r.conference.id,
			optional: false
		})
	},
	resolution: {
		file: r.one.storedFile({
			from: r.resolution.fileId,
			to: r.storedFile.id,
			optional: false
		}),
		conference: r.one.conference({
			from: r.resolution.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		committee: r.one.committee({
			from: r.resolution.committeeId,
			to: r.committee.id
		})
	},
	reviewerSnippet: {
		user: r.one.user({
			from: r.reviewerSnippet.userId,
			to: r.user.id,
			optional: false
		})
	},
	roleApplication: {
		delegation: r.one.delegation({
			from: r.roleApplication.delegationId,
			to: r.delegation.id,
			optional: false
		}),
		role: r.one.conferenceRole({
			from: r.roleApplication.roleId,
			to: r.conferenceRole.id,
			optional: false
		})
	},
	singleParticipant: {
		appliedForRoles: r.many.conferenceRole({
			from: r.singleParticipant.id.through(r.singleParticipantRoleWish.b),
			to: r.conferenceRole.id.through(r.singleParticipantRoleWish.a)
		}),
		// The person's own school; the registration keeps none of its own.
		school: r.one.school({
			from: r.singleParticipant.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.school.id.through(r.conferenceParticipant.schoolId)
		}),
		// The team's review of the application, so the board can read it along with the participant.
		assignmentReview: r.one.assignmentReview({
			from: r.singleParticipant.id,
			to: r.assignmentReview.singleParticipantId
		}),
		assignedRole: r.one.conferenceRole({
			from: r.singleParticipant.assignedRoleId,
			to: r.conferenceRole.id
		}),
		conference: r.one.conference({
			from: r.singleParticipant.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.conference.id.through(r.conferenceParticipant.conferenceId),
			optional: false
		}),
		participant: r.one.conferenceParticipant({
			from: r.singleParticipant.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		// the person's supervisors, through their `conferenceParticipant`
		supervisors: r.many.conferenceSupervisor({
			from: r.singleParticipant.conferenceParticipantId.through(r.supervision.b),
			to: r.conferenceSupervisor.id.through(r.supervision.a)
		}),
		user: r.one.user({
			from: r.singleParticipant.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.user.id.through(r.conferenceParticipant.userId),
			optional: false
		})
	},
	surveyAnswer: {
		participant: r.one.conferenceParticipant({
			from: r.surveyAnswer.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		option: r.one.surveyOption({
			from: r.surveyAnswer.optionId,
			to: r.surveyOption.id,
			optional: false
		}),
		question: r.one.surveyQuestion({
			from: r.surveyAnswer.questionId,
			to: r.surveyQuestion.id,
			optional: false
		}),
		user: r.one.user({
			from: r.surveyAnswer.conferenceParticipantId.through(r.conferenceParticipant.id),
			to: r.user.id.through(r.conferenceParticipant.userId),
			optional: false
		})
	},
	surveyOption: {
		question: r.one.surveyQuestion({
			from: r.surveyOption.questionId,
			to: r.surveyQuestion.id,
			optional: false
		}),
		surveyAnswers: r.many.surveyAnswer({
			from: r.surveyOption.id,
			to: r.surveyAnswer.optionId
		}),
		calendarEntries: r.many.calendarEntry({
			from: r.surveyOption.id.through(r.calendarEntryToSurveyOption.b),
			to: r.calendarEntry.id.through(r.calendarEntryToSurveyOption.a)
		}),
		attendanceSessions: r.many.attendanceSession({
			from: r.surveyOption.id.through(r.attendanceSessionToSurveyOption.b),
			to: r.attendanceSession.id.through(r.attendanceSessionToSurveyOption.a)
		})
	},
	surveyQuestion: {
		conference: r.one.conference({
			from: r.surveyQuestion.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		options: r.many.surveyOption({
			from: r.surveyQuestion.id,
			to: r.surveyOption.questionId
		}),
		surveyAnswers: r.many.surveyAnswer({
			from: r.surveyQuestion.id,
			to: r.surveyAnswer.questionId
		})
	},
	tableView: {
		conference: r.one.conference({
			from: r.tableView.conferenceId,
			to: r.conference.id
		}),
		owner: r.one.user({
			from: r.tableView.ownerUserId,
			to: r.user.id
		})
	},
	tableViewDefault: {
		conference: r.one.conference({
			from: r.tableViewDefault.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		view: r.one.tableView({
			from: r.tableViewDefault.viewId,
			to: r.tableView.id,
			optional: false
		})
	},
	teamMember: {
		conference: r.one.conference({
			from: r.teamMember.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		user: r.one.user({
			from: r.teamMember.userId,
			to: r.user.id,
			optional: false
		}),
		functions: r.many.teamFunction({
			from: r.teamMember.id,
			to: r.teamFunction.teamMemberId
		})
	},
	teamFunction: {
		teamMember: r.one.teamMember({
			from: r.teamFunction.teamMemberId,
			to: r.teamMember.id,
			optional: false
		}),
		committee: r.one.committee({
			from: r.teamFunction.committeeId,
			to: r.committee.id
		}),
		role: r.one.conferenceRole({
			from: r.teamFunction.roleId,
			to: r.conferenceRole.id
		})
	},
	chat: {
		conference: r.one.conference({
			from: r.chat.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		participant: r.one.conferenceParticipant({
			from: r.chat.participantId,
			to: r.conferenceParticipant.id,
			alias: 'chatParticipant'
		}),
		otherParticipant: r.one.conferenceParticipant({
			from: r.chat.otherParticipantId,
			to: r.conferenceParticipant.id,
			alias: 'chatOtherParticipant'
		}),
		delegation: r.one.delegation({
			from: r.chat.delegationId,
			to: r.delegation.id
		}),
		committee: r.one.committee({
			from: r.chat.committeeId,
			to: r.committee.id
		}),
		role: r.one.conferenceRole({
			from: r.chat.roleId,
			to: r.conferenceRole.id
		}),
		messages: r.many.chatMessage({
			from: r.chat.id,
			to: r.chatMessage.chatId
		}),
		reports: r.many.chatReport({
			from: r.chat.id,
			to: r.chatReport.chatId
		})
	},
	announcement: {
		conference: r.one.conference({
			from: r.announcement.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		author: r.one.user({
			from: r.announcement.authorId,
			to: r.user.id,
			alias: 'announcementAuthor'
		}),
		publishedBy: r.one.user({
			from: r.announcement.publishedById,
			to: r.user.id,
			alias: 'announcementPublisher'
		}),
		audiences: r.many.announcementAudience({
			from: r.announcement.id,
			to: r.announcementAudience.announcementId
		}),
		attachments: r.many.announcementAttachment({
			from: r.announcement.id,
			to: r.announcementAttachment.announcementId
		})
	},
	announcementAudience: {
		announcement: r.one.announcement({
			from: r.announcementAudience.announcementId,
			to: r.announcement.id,
			optional: false
		}),
		committee: r.one.committee({
			from: r.announcementAudience.committeeId,
			to: r.committee.id
		}),
		role: r.one.conferenceRole({
			from: r.announcementAudience.roleId,
			to: r.conferenceRole.id
		}),
		surveyOption: r.one.surveyOption({
			from: r.announcementAudience.surveyOptionId,
			to: r.surveyOption.id
		})
	},
	announcementAttachment: {
		announcement: r.one.announcement({
			from: r.announcementAttachment.announcementId,
			to: r.announcement.id,
			optional: false
		}),
		file: r.one.storedFile({
			from: r.announcementAttachment.fileId,
			to: r.storedFile.id,
			optional: false
		})
	},
	chatMessage: {
		chat: r.one.chat({
			from: r.chatMessage.chatId,
			to: r.chat.id,
			optional: false
		}),
		paper: r.one.paper({
			from: r.chatMessage.paperId,
			to: r.paper.id
		})
	},
	chatReport: {
		chat: r.one.chat({
			from: r.chatReport.chatId,
			to: r.chat.id,
			optional: false
		}),
		conference: r.one.conference({
			from: r.chatReport.conferenceId,
			to: r.conference.id,
			optional: false
		})
	},
	schoolSuggestion: {
		conference: r.one.conference({
			from: r.schoolSuggestion.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		variants: r.many.schoolSuggestionVariant({
			from: r.schoolSuggestion.id,
			to: r.schoolSuggestionVariant.suggestionId
		})
	},
	schoolSuggestionVariant: {
		suggestion: r.one.schoolSuggestion({
			from: r.schoolSuggestionVariant.suggestionId,
			to: r.schoolSuggestion.id,
			optional: false
		}),
		school: r.one.school({
			from: r.schoolSuggestionVariant.schoolId,
			to: r.school.id,
			optional: false
		})
	},
	school: {
		waitingListEntries: r.many.waitingListEntry({
			from: r.school.id,
			to: r.waitingListEntry.schoolId
		}),
		participants: r.many.conferenceParticipant({
			from: r.school.id,
			to: r.conferenceParticipant.schoolId
		})
	},
	possibleDuplicate: {
		user: r.one.user({
			from: r.possibleDuplicate.userId,
			to: r.user.id,
			optional: false,
			alias: 'possibleDuplicateUser'
		}),
		candidate: r.one.user({
			from: r.possibleDuplicate.candidateId,
			to: r.user.id,
			optional: false,
			alias: 'possibleDuplicateCandidate'
		}),
		decidedBy: r.one.user({
			from: r.possibleDuplicate.decidedById,
			to: r.user.id,
			alias: 'possibleDuplicateDecidedBy'
		})
	},
	teamMemberInvitation: {
		acceptedBy: r.one.user({
			from: r.teamMemberInvitation.acceptedById,
			to: r.user.id
		}),
		conference: r.one.conference({
			from: r.teamMemberInvitation.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		invitedBy: r.one.user({
			from: r.teamMemberInvitation.invitedById,
			to: r.user.id,
			optional: false
		})
	},
	user: {
		/** pairs where this account is the smaller id; see `possibleDuplicate` */
		duplicatesAsUser: r.many.possibleDuplicate({
			from: r.user.id,
			to: r.possibleDuplicate.userId,
			alias: 'possibleDuplicateUser'
		}),
		duplicatesAsCandidate: r.many.possibleDuplicate({
			from: r.user.id,
			to: r.possibleDuplicate.candidateId,
			alias: 'possibleDuplicateCandidate'
		}),
		duplicateDecisions: r.many.possibleDuplicate({
			from: r.user.id,
			to: r.possibleDuplicate.decidedById,
			alias: 'possibleDuplicateDecidedBy'
		}),
		conferenceParticipants: r.many.conferenceParticipant({
			from: r.user.id,
			to: r.conferenceParticipant.userId
		}),
		conferenceSupervisor: r.many.conferenceSupervisor({
			from: r.user.id.through(r.conferenceParticipant.userId),
			to: r.conferenceSupervisor.conferenceParticipantId.through(r.conferenceParticipant.id)
		}),
		delegationMemberships: r.many.delegationMember({
			from: r.user.id.through(r.conferenceParticipant.userId),
			to: r.delegationMember.conferenceParticipantId.through(r.conferenceParticipant.id)
		}),
		invitationsAccepted: r.many.teamMemberInvitation({
			from: r.user.id,
			to: r.teamMemberInvitation.acceptedById
		}),
		invitationsSent: r.many.teamMemberInvitation({
			from: r.user.id,
			to: r.teamMemberInvitation.invitedById
		}),
		ownPaymentTransactions: r.many.paymentTransaction({
			from: r.user.id.through(r.conferenceParticipant.userId),
			to: r.paymentTransaction.payerParticipantId.through(r.conferenceParticipant.id)
		}),
		paperReviews: r.many.paperReview({
			from: r.user.id,
			to: r.paperReview.reviewerId
		}),
		papers: r.many.paper({
			from: r.user.id.through(r.conferenceParticipant.userId),
			to: r.paper.authorParticipantId.through(r.conferenceParticipant.id)
		}),
		paymentTransactionsReferences: r.many.userReferenceInPaymentTransaction({
			from: r.user.id.through(r.conferenceParticipant.userId),
			to: r.userReferenceInPaymentTransaction.conferenceParticipantId.through(
				r.conferenceParticipant.id
			)
		}),
		recordedAttendanceEntries: r.many.attendanceEntry({
			from: r.user.id,
			to: r.attendanceEntry.recordedById
		}),
		reviewerSnippets: r.many.reviewerSnippet({
			from: r.user.id,
			to: r.reviewerSnippet.userId
		}),
		singleParticipant: r.many.singleParticipant({
			from: r.user.id.through(r.conferenceParticipant.userId),
			to: r.singleParticipant.conferenceParticipantId.through(r.conferenceParticipant.id)
		}),
		surveyAnswers: r.many.surveyAnswer({
			from: r.user.id.through(r.conferenceParticipant.userId),
			to: r.surveyAnswer.conferenceParticipantId.through(r.conferenceParticipant.id)
		}),
		teamMember: r.many.teamMember({
			from: r.user.id,
			to: r.teamMember.userId
		}),
		waitingListEntry: r.many.waitingListEntry({
			from: r.user.id,
			to: r.waitingListEntry.userId
		})
	},
	userReferenceInPaymentTransaction: {
		participant: r.one.conferenceParticipant({
			from: r.userReferenceInPaymentTransaction.conferenceParticipantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		paymentTransaction: r.one.paymentTransaction({
			from: r.userReferenceInPaymentTransaction.paymentTransactionId,
			to: r.paymentTransaction.id,
			optional: false
		}),
		user: r.one.user({
			from: r.userReferenceInPaymentTransaction.conferenceParticipantId.through(
				r.conferenceParticipant.id
			),
			to: r.user.id.through(r.conferenceParticipant.userId),
			optional: false
		})
	},
	conferenceEmailSetting: {
		conference: r.one.conference({
			from: r.conferenceEmailSetting.conferenceId,
			to: r.conference.id,
			optional: false
		})
	},
	conferenceEmailText: {
		conference: r.one.conference({
			from: r.conferenceEmailText.conferenceId,
			to: r.conference.id,
			optional: false
		})
	},
	conferenceEmailFooter: {
		conference: r.one.conference({
			from: r.conferenceEmailFooter.conferenceId,
			to: r.conference.id,
			optional: false
		})
	},
	emailLog: {
		conference: r.one.conference({
			from: r.emailLog.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		user: r.one.user({
			from: r.emailLog.userId,
			to: r.user.id,
			alias: 'emailLogUser'
		}),
		sentBy: r.one.user({
			from: r.emailLog.sentById,
			to: r.user.id,
			alias: 'emailLogSentBy'
		})
	},
	calendarFeed: {
		conference: r.one.conference({
			from: r.calendarFeed.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		user: r.one.user({
			from: r.calendarFeed.userId,
			to: r.user.id,
			optional: false,
			alias: 'calendarFeedUser'
		})
	},
	mcpAuditEntry: {
		conference: r.one.conference({
			from: r.mcpAuditEntry.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		user: r.one.user({
			from: r.mcpAuditEntry.userId,
			to: r.user.id,
			alias: 'mcpAuditEntryUser'
		})
	},
	waitingListEntry: {
		conference: r.one.conference({
			from: r.waitingListEntry.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		school: r.one.school({
			from: r.waitingListEntry.schoolId,
			to: r.school.id
		}),
		user: r.one.user({
			from: r.waitingListEntry.userId,
			to: r.user.id,
			optional: false
		})
	},
	conferenceSeries: {
		conferences: r.many.conference({
			from: r.conferenceSeries.id,
			to: r.conference.seriesId
		})
	},
	documentTemplate: {
		updatedBy: r.one.user({ from: r.documentTemplate.updatedById, to: r.user.id })
	},
	conferenceDocument: {
		conference: r.one.conference({
			from: r.conferenceDocument.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		template: r.one.documentTemplate({
			from: r.conferenceDocument.templateId,
			to: r.documentTemplate.id
		}),
		currentVersion: r.one.conferenceDocumentVersion({
			from: r.conferenceDocument.currentVersionId,
			to: r.conferenceDocumentVersion.id,
			alias: 'currentVersion'
		}),
		versions: r.many.conferenceDocumentVersion({
			from: r.conferenceDocument.id,
			to: r.conferenceDocumentVersion.documentId,
			alias: 'documentVersions'
		}),
		signatures: r.many.documentSignature({
			from: r.conferenceDocument.id,
			to: r.documentSignature.documentId
		})
	},
	conferenceDocumentVersion: {
		document: r.one.conferenceDocument({
			from: r.conferenceDocumentVersion.documentId,
			to: r.conferenceDocument.id,
			optional: false,
			alias: 'documentVersions'
		}),
		publishedBy: r.one.user({ from: r.conferenceDocumentVersion.publishedById, to: r.user.id })
	},
	documentProgress: {
		participant: r.one.conferenceParticipant({
			from: r.documentProgress.participantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		document: r.one.conferenceDocument({
			from: r.documentProgress.documentId,
			to: r.conferenceDocument.id,
			optional: false
		}),
		version: r.one.conferenceDocumentVersion({
			from: r.documentProgress.versionId,
			to: r.conferenceDocumentVersion.id,
			optional: false
		})
	},
	documentSignature: {
		participant: r.one.conferenceParticipant({
			from: r.documentSignature.participantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		document: r.one.conferenceDocument({
			from: r.documentSignature.documentId,
			to: r.conferenceDocument.id,
			optional: false
		}),
		version: r.one.conferenceDocumentVersion({
			from: r.documentSignature.versionId,
			to: r.conferenceDocumentVersion.id,
			optional: false
		}),
		signatureFile: r.one.storedFile({
			from: r.documentSignature.signatureFileId,
			to: r.storedFile.id,
			alias: 'signatureFile'
		}),
		pdfFile: r.one.storedFile({
			from: r.documentSignature.pdfFileId,
			to: r.storedFile.id,
			alias: 'signaturePdfFile'
		}),
		recordedBy: r.one.user({
			from: r.documentSignature.recordedById,
			to: r.user.id,
			alias: 'signatureRecordedBy'
		}),
		invalidatedBy: r.one.user({
			from: r.documentSignature.invalidatedById,
			to: r.user.id,
			alias: 'signatureInvalidatedBy'
		}),
		scans: r.many.documentSignatureScan({
			from: r.documentSignature.id,
			to: r.documentSignatureScan.signatureId
		}),
		changes: r.many.documentSignatureChange({
			from: r.documentSignature.id,
			to: r.documentSignatureChange.signatureId
		})
	},
	documentSignatureScan: {
		signature: r.one.documentSignature({
			from: r.documentSignatureScan.signatureId,
			to: r.documentSignature.id,
			optional: false
		}),
		scan: r.one.postalScan({
			from: r.documentSignatureScan.scanId,
			to: r.postalScan.id,
			optional: false
		})
	},
	documentSignatureChange: {
		signature: r.one.documentSignature({
			from: r.documentSignatureChange.signatureId,
			to: r.documentSignature.id,
			optional: false
		}),
		changedBy: r.one.user({ from: r.documentSignatureChange.changedById, to: r.user.id })
	},
	guardianSheet: {
		participant: r.one.conferenceParticipant({
			from: r.guardianSheet.participantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		pdfFile: r.one.storedFile({
			from: r.guardianSheet.pdfFileId,
			to: r.storedFile.id,
			alias: 'guardianSheetPdfFile'
		}),
		signatures: r.many.guardianSheetSignature({
			from: r.guardianSheet.id,
			to: r.guardianSheetSignature.sheetId
		}),
		readings: r.many.guardianSheetReading({
			from: r.guardianSheet.id,
			to: r.guardianSheetReading.sheetId
		})
	},
	guardianSheetSignature: {
		sheet: r.one.guardianSheet({
			from: r.guardianSheetSignature.sheetId,
			to: r.guardianSheet.id,
			optional: false
		}),
		signature: r.one.documentSignature({
			from: r.guardianSheetSignature.signatureId,
			to: r.documentSignature.id,
			optional: false
		})
	},
	guardianSheetReading: {
		sheet: r.one.guardianSheet({
			from: r.guardianSheetReading.sheetId,
			to: r.guardianSheet.id,
			optional: false
		}),
		document: r.one.conferenceDocument({
			from: r.guardianSheetReading.documentId,
			to: r.conferenceDocument.id,
			optional: false
		}),
		scan: r.one.postalScan({ from: r.guardianSheetReading.scanId, to: r.postalScan.id }),
		readBy: r.one.user({ from: r.guardianSheetReading.readById, to: r.user.id })
	},
	participantDocumentReview: {
		participant: r.one.conferenceParticipant({
			from: r.participantDocumentReview.participantId,
			to: r.conferenceParticipant.id,
			optional: false
		}),
		document: r.one.conferenceDocument({
			from: r.participantDocumentReview.documentId,
			to: r.conferenceDocument.id,
			optional: false
		}),
		reviewedBy: r.one.user({ from: r.participantDocumentReview.reviewedById, to: r.user.id })
	},
	guidePage: {
		series: r.one.conferenceSeries({
			from: r.guidePage.seriesId,
			to: r.conferenceSeries.id
		}),
		conference: r.one.conference({
			from: r.guidePage.conferenceId,
			to: r.conference.id
		}),
		committee: r.one.committee({
			from: r.guidePage.committeeId,
			to: r.committee.id
		}),
		agendaItem: r.one.committeeAgendaItem({
			from: r.guidePage.agendaItemId,
			to: r.committeeAgendaItem.id
		}),
		publishedVersion: r.one.guidePageVersion({
			from: r.guidePage.publishedVersionId,
			to: r.guidePageVersion.id,
			alias: 'publishedVersion'
		}),
		publishedSeries: r.one.conferenceSeries({
			from: r.guidePage.publishedSeriesId,
			to: r.conferenceSeries.id,
			alias: 'publishedSeries'
		}),
		publishedConference: r.one.conference({
			from: r.guidePage.publishedConferenceId,
			to: r.conference.id,
			alias: 'publishedConference'
		}),
		versions: r.many.guidePageVersion({
			from: r.guidePage.id,
			to: r.guidePageVersion.pageId,
			alias: 'pageVersions'
		})
	},
	guidePageVersion: {
		page: r.one.guidePage({
			from: r.guidePageVersion.pageId,
			to: r.guidePage.id,
			optional: false,
			alias: 'pageVersions'
		}),
		pdfFile: r.one.storedFile({
			from: r.guidePageVersion.pdfFileId,
			to: r.storedFile.id
		})
	},
	guidePageFile: {
		page: r.one.guidePage({
			from: r.guidePageFile.pageId,
			to: r.guidePage.id,
			optional: false
		}),
		file: r.one.storedFile({
			from: r.guidePageFile.fileId,
			to: r.storedFile.id,
			optional: false
		})
	},
	guideOutline: {
		conference: r.one.conference({
			from: r.guideOutline.conferenceId,
			to: r.conference.id,
			optional: false
		}),
		versions: r.many.guideOutlineVersion({
			from: r.guideOutline.id,
			to: r.guideOutlineVersion.outlineId
		})
	},
	guideOutlineVersion: {
		guideOutline: r.one.guideOutline({
			from: r.guideOutlineVersion.outlineId,
			to: r.guideOutline.id,
			optional: false
		})
	}
}));
