import { localeOfUser } from '#api/services/requestLocale';
import { m } from '#lib/paraglide/messages';
import { isAlwaysSent } from '#lib/helpers/emailKinds';
import { getInvitationExpiryDate } from '#api/handlers/teamMemberInvitation/invitationToken';
import type { DueEmail, EmailKind, EmailSnapshot, SnapshotPerson, SnapshotUser } from './dueEmails';
import { loadEmailConference } from './emailSnapshot';
import type { EmailTextOverride } from './emailText';
import { renderBadgeFoundEmail } from './badgeFoundEmail';
import { renderAccountChangedEmail } from './accountChangedEmail';
import { renderPaperSubmittedEmail } from './paperSubmittedEmail';
import { renderScanProblemEmail } from './scanProblemEmail';
import { sampleScanProblem } from './scanNotice';
import { renderTeamInvitationEmail } from './teamInvitationEmail';
import { renderKickoffEmail } from '#api/handlers/notification/teamKickoff';
import { DEFAULT_NOTIFICATION_SCHEDULE } from '#lib/helpers/notificationSchedule';
import {
	loadWording,
	renderAutomaticEmail,
	wordingIn,
	type ConferenceWording
} from './emailDelivery';

/** A mail of `kind` as the conference would send it, addressed to `user` with made-up details. */
export async function previewEmail({
	conferenceId,
	kind,
	user,
	origin,
	draft,
	footerDraft
}: {
	conferenceId: string;
	kind: EmailKind;
	user: SnapshotUser;
	origin: string;
	draft?: EmailTextOverride;
	footerDraft?: string;
}) {
	const conference = await loadEmailConference(conferenceId);
	if (!conference) return undefined;
	const locale = localeOfUser(user.locale);
	const stored = await loadWording(conferenceId);
	const wording: ConferenceWording = {
		texts: draft ? [{ kind, locale, ...draft }] : stored.texts,
		footers: footerDraft === undefined ? stored.footers : [{ locale, text: footerDraft }]
	};
	if (kind === 'ACCOUNT_CHANGED')
		return renderAccountChangedEmail({
			recipient: user,
			conferenceTitle: conference.title,
			wording,
			changes: [
				{ kind: 'PASSWORD_RESET', temporaryPassword: 'Abcd-2345-Efgh-6789', expires: true },
				{ kind: 'FACTOR_REMOVED', factorType: 'WebAuthn', factorName: 'MacBook', removed: true }
			]
		});
	if (kind === 'BADGE_FOUND')
		return renderBadgeFoundEmail({
			recipient: user,
			conferenceTitle: conference.title,
			wording
		});
	if (kind === 'PAPER_SUBMITTED')
		return renderPaperSubmittedEmail({
			recipient: user,
			paper: {
				paperId: 'sample-paper',
				versionId: 'sample-version',
				conferenceId,
				conferenceTitle: conference.title,
				committeeId: 'sample-committee',
				committeeAbbreviation: 'GV',
				agendaItem: m.emailPreviewAgendaItem({}, { locale }),
				type: 'POSITION_PAPER',
				status: 'REVISED',
				version: 2,
				role: { id: 'sample', kind: 'NATION', name: null, nationAlpha3Code: 'FRA' }
			},
			origin,
			wording
		});
	if (kind === 'SCAN_PROBLEM')
		return renderScanProblemEmail({
			recipient: user,
			notice: sampleScanProblem({ conferenceId, conferenceTitle: conference.title }),
			origin,
			wording
		});
	if (kind === 'TEAM_KICKOFF')
		return renderKickoffEmail({
			recipient: user,
			conferenceTitle: conference.title,
			wording,
			facts: {
				member: {
					id: 'sample-member',
					userId: user.id,
					role: 'REVIEWER',
					functions: [
						{
							id: 'sample-function',
							committeeId: 'sample-committee',
							roleId: null,
							kind: 'CHAIR',
							committee: { abbreviation: 'GV', name: m.emailPreviewCommittee({}, { locale }) },
							role: null
						}
					]
				},
				preferences: [],
				mailByDefault: true,
				schedule: DEFAULT_NOTIFICATION_SCHEDULE,
				follows: 0,
				reviewedPapers: { email: true, slack: false, digest: true, webhook: false },
				slack: { state: 'CONNECTED', workspace: 'DMUN' },
				functionId: 'sample-function',
				origin
			}
		});
	if (isAlwaysSent(kind)) return previewInvitationEmail({ conference, user, origin, wording });
	const sample = (person: Partial<SnapshotPerson> & { user: SnapshotUser }): SnapshotPerson => ({
		participantId: person.user.id,
		paymentStatus: 'PENDING',
		termsAndConditions: 'PENDING',
		guardianConsent: 'PENDING',
		mediaConsent: 'PENDING',
		didAttend: true,
		delegation: {
			id: 'sample-delegation',
			entryCode: 'K7MPQ2XA',
			isHeadDelegate: true,
			joinedAt: new Date(),
			applied: true,
			role: {
				id: 'sample',
				kind: 'NATION',
				name: null,
				nationAlpha3Code: 'FRA'
			},
			committee: 'GV',
			committeeId: 'sample-committee'
		},
		single: null,
		supervisor: null,
		seatedFromWaitingList: null,
		supervisorIds: [],
		...person
	});
	const student = sample({
		user: { ...user, id: 'sample-student', givenName: 'Alex', familyName: 'Beispiel' }
	});
	const rejectedStudent = sample({
		user: { ...user, id: 'sample-student-2', givenName: 'Kim', familyName: 'Muster' },
		delegation: {
			id: 'sample-delegation-2',
			entryCode: 'R4TNW8HB',
			isHeadDelegate: true,
			joinedAt: new Date(),
			applied: true,
			role: null,
			committee: null,
			committeeId: null
		}
	});
	const supervisor = sample({
		user: { ...user, id: 'sample-supervisor', givenName: 'Robin', familyName: 'Beispiel' },
		delegation: null,
		supervisor: { plansOwnAttendance: true, studentIds: [user.id] }
	});
	const email: DueEmail = {
		kind,
		subjectKey: 'preview',
		recipient: user,
		person: sample({ user }),
		teamMember: {
			id: 'preview',
			role: 'PARTICIPANT_CARE',
			user,
			inviterName: `${user.givenName} ${user.familyName}`
		},
		students: [student, rejectedStudent],
		student,
		supervisor,
		member: student,
		waitingListEntry: { id: 'preview', user },
		field: 'termsAndConditions',
		review: {
			id: 'preview',
			authorParticipantId: user.id,
			paperId: 'preview',
			paperType: 'POSITION_PAPER',
			agendaItem: 'GV: Klimaschutz',
			reviewer: { name: 'Robin Beispiel', email: 'reviewer@example.org' },
			anonymousAs: null,
			anonymousName: null,
			...(kind === 'PAPER_NOT_REVIEWED'
				? { statusAfter: 'NOT_REVIEWED', noReviewReason: 'DUPLICATE', duplicateOfPaperId: null }
				: { statusAfter: 'CHANGES_REQUESTED', noReviewReason: null, duplicateOfPaperId: null })
		},
		survey: {
			id: 'preview',
			title: m.emailPreviewSurveyTitle({}, { locale }),
			deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
			answeredBy: []
		},
		announcement: {
			id: 'preview',
			title: m.emailPreviewAnnouncementTitle({}, { locale }),
			body: m.emailPreviewAnnouncementBody({}, { locale }),
			signature: null,
			includesText: true,
			mailRevision: 0,
			attachmentNames: []
		}
	};
	return renderAutomaticEmail({ email, conference, origin, wording });
}

/** The team invitation as the conference would send it, to `user` from themselves, with a made-up link. */
function previewInvitationEmail({
	conference,
	user,
	origin,
	wording
}: {
	conference: EmailSnapshot['conference'];
	user: SnapshotUser;
	origin: string;
	wording: ConferenceWording;
}) {
	const locale = localeOfUser(user.locale);
	return renderTeamInvitationEmail({
		values: {
			recipientEmail: user.email,
			conferenceTitle: conference.title,
			role: 'PARTICIPANT_CARE',
			inviterName: `${user.givenName} ${user.familyName}`,
			inviteUrl: `${origin}/auth/accept-invitation?token=preview`,
			expiresAt: getInvitationExpiryDate()
		},
		locale,
		...wordingIn({ wording, kind: 'TEAM_INVITATION', locale })
	});
}
