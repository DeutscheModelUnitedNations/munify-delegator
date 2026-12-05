import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { EmailConference } from './emailSnapshot';
import type { EmailKind } from './dueEmails';

const query = vi.hoisted(() => ({
	conferenceParticipant: { findMany: vi.fn() },
	waitingListEntry: { findMany: vi.fn() },
	userReferenceInPaymentTransaction: { findMany: vi.fn() },
	paperReview: { findMany: vi.fn() },
	surveyQuestion: { findMany: vi.fn() },
	teamMember: { findMany: vi.fn() },
	teamMemberInvitation: { findMany: vi.fn() }
}));
const unread = vi.hoisted(() => ({
	loadUnreadOfParticipants: vi.fn(),
	loadUnreadOfTeam: vi.fn(),
	loadOpenReportsOfTeam: vi.fn()
}));
const loadAnnouncementMails = vi.hoisted(() => vi.fn());
const schedulesOfUsers = vi.hoisted(() => vi.fn());
/** The last mail about unread messages per user, as the grouped `emailLog` select answers it. */
const lastUnreadMails = vi.hoisted(() => vi.fn());

vi.mock('#api/db/db', async () => ({
	db: {
		query,
		select: () => ({ from: () => ({ where: () => ({ groupBy: lastUnreadMails }) }) })
	},
	schema: await import('#api/db/schema/index')
}));
vi.mock('#api/handlers/notification/notificationStore', () => ({ schedulesOfUsers }));
vi.mock('./emailCandidates', () => ({
	participantCandidates: vi.fn(),
	teamCandidates: vi.fn(),
	waitingListCandidates: vi.fn()
}));
vi.mock('#api/handlers/chaseLink/linkAuth', () => ({ linkConfig: vi.fn() }));
vi.mock('./unreadMessages', () => unread);
// conferences without published documents: the paper flow's statuses decide
vi.mock('../documentSignature/documentStatusService', () => ({
	documentStatusesOf: async () => [],
	summaryByParticipant: () => new Map()
}));
vi.mock('./announcementEmails', () => ({ loadAnnouncementMails }));

const { emailPages, loadUserSnapshot } = await import('./emailSnapshot');

const conference: EmailConference = {
	id: 'c',
	title: 'MUN',
	state: 'PARTICIPANT_REGISTRATION',
	assignmentReleased: false,
	unlockPostals: false,
	unlockPayments: false,
	applicationDeadline: new Date('2027-01-01'),
	paymentDeadline: null,
	postalDeadline: null,
	startConference: new Date('2027-03-01'),
	timezone: 'Europe/Berlin',
	certificateAvailable: false,
	chaseUrl: null
};
const now = new Date('2026-12-01');

const user = (id: string) => ({
	id,
	email: `${id}@example.org`,
	givenName: 'Ada',
	familyName: id,
	locale: 'de',
	birthday: null
});

/** A participant row as `loadParticipants` reads it. */
const participant = ({
	id,
	delegation,
	supervised,
	supervisors
}: {
	id: string;
	delegation?: { applied: boolean; members: string[] };
	supervised?: string[];
	supervisors?: string[];
}) => ({
	id,
	paymentStatus: 'PENDING',
	termsAndConditions: 'PENDING',
	guardianConsent: 'PENDING',
	mediaConsent: 'PENDING',
	postalSentAt: null,
	postalArrivedAt: null,
	didAttend: false,
	user: user(`u-${id}`),
	delegationMember: delegation
		? {
				id: `m-${id}`,
				isHeadDelegate: false,
				createdAt: now,
				delegation: {
					id: 'd',
					entryCode: 'ABC',
					applied: delegation.applied,
					assignedRole: null,
					members: delegation.members.map((member) => ({ conferenceParticipantId: member }))
				},
				assignedCommittee: { id: 'k', abbreviation: 'SR' }
			}
		: null,
	singleParticipant: null,
	conferenceSupervisor: supervised
		? {
				plansOwnAttendenceAtConference: true,
				supervised: supervised.map((student) => ({ id: student }))
			}
		: null,
	supervisors: (supervisors ?? []).map((supervisor) => ({ conferenceParticipantId: supervisor }))
});

const kindsOf = (...kinds: EmailKind[]) => new Set<EmailKind>(kinds);

/** Every page of the conference for `kinds`. */
const pages = (kinds: ReadonlySet<EmailKind>) =>
	Array.fromAsync(emailPages({ conference, kinds, now }));

beforeEach(() => {
	vi.resetAllMocks();
	for (const table of Object.values(query)) table.findMany.mockResolvedValue([]);
	unread.loadUnreadOfParticipants.mockResolvedValue([]);
	unread.loadUnreadOfTeam.mockResolvedValue([]);
	unread.loadOpenReportsOfTeam.mockResolvedValue([]);
	loadAnnouncementMails.mockResolvedValue([]);
	schedulesOfUsers.mockResolvedValue(new Map());
	lastUnreadMails.mockResolvedValue([]);
});

describe('emailPages', () => {
	test('reads the people around a page as far as the kinds ask, with their reported transfers', async () => {
		const page = [
			participant({ id: 'a', delegation: { applied: false, members: ['a', 'b'] } }),
			participant({ id: 's', supervised: ['x'] }),
			participant({ id: 'p', supervisors: ['v'] })
		];
		query.conferenceParticipant.findMany.mockImplementation(
			async ({ where }: { where: { id?: { in?: string[] } } }) =>
				where.id?.in
					? where.id.in.map((id) => ({ ...participant({ id }), supervisors: undefined }))
					: page
		);
		query.waitingListEntry.findMany.mockResolvedValue([{ id: 'w', userId: 'u-a' }]);
		const early = new Date('2026-11-01');
		const late = new Date('2026-11-20');
		query.userReferenceInPaymentTransaction.findMany.mockResolvedValue([
			{ conferenceParticipantId: 'a', paymentTransaction: { transferReportedAt: early } },
			{ conferenceParticipantId: 'a', paymentTransaction: { transferReportedAt: late } },
			{ conferenceParticipantId: 'a', paymentTransaction: { transferReportedAt: early } },
			{ conferenceParticipantId: 's', paymentTransaction: { transferReportedAt: null } }
		]);

		const [first, ...rest] = await pages(
			kindsOf('DELEGATION_MEMBER_JOINED', 'SUPERVISOR_CONNECTED')
		);

		expect(rest).toEqual([]);
		expect(first?.next).toBeNull();
		const snapshot = first?.snapshot;
		expect(snapshot?.people.map((person) => person.participantId)).toEqual(['a', 's', 'p']);
		expect(snapshot?.neighbours.map((person) => person.participantId).sort()).toEqual([
			'b',
			'v',
			'x'
		]);
		const [a, s] = snapshot?.people ?? [];
		expect(a?.transferReportedAt).toEqual(late);
		expect(a?.seatedFromWaitingList).toEqual({ entryId: 'w' });
		expect(a?.delegation).toMatchObject({ id: 'd', committee: 'SR', applied: false });
		expect(s?.transferReportedAt).toBeNull();
		expect(s?.supervisor).toEqual({ plansOwnAttendance: true, studentIds: ['x'] });
		// reviews, surveys and chats are read only for the kinds about them
		expect(query.paperReview.findMany).not.toHaveBeenCalled();
		expect(query.surveyQuestion.findMany).not.toHaveBeenCalled();
		expect(unread.loadUnreadOfParticipants).not.toHaveBeenCalled();
	});

	test('reads no co-members once the delegation applied, nor supervisors unless asked', async () => {
		query.conferenceParticipant.findMany.mockResolvedValue([
			participant({
				id: 'a',
				delegation: { applied: true, members: ['a', 'b'] },
				supervisors: ['v']
			})
		]);

		const [page] = await pages(kindsOf('DELEGATION_MEMBER_JOINED'));

		expect(page?.snapshot.neighbours).toEqual([]);
		expect(query.conferenceParticipant.findMany).toHaveBeenCalledTimes(1);
	});

	test('reads reviews, surveys and unread chats of a page for the kinds about them', async () => {
		query.conferenceParticipant.findMany.mockResolvedValue([participant({ id: 'a' })]);
		query.paperReview.findMany.mockResolvedValue([
			{
				id: 'r',
				statusAfter: 'ACCEPTED',
				anonymousAs: null,
				anonymousName: null,
				reviewer: { givenName: 'Rita', familyName: 'R', email: 'r@example.org' },
				paperVersion: {
					paper: {
						id: 'paper',
						type: 'POSITION_PAPER',
						authorParticipantId: 'a',
						agendaItem: { title: 'Klima', committee: { abbreviation: 'SR' } }
					}
				}
			}
		]);
		query.surveyQuestion.findMany.mockResolvedValue([
			{ id: 'q', title: 'Essen', deadline: now, surveyAnswers: [{ conferenceParticipantId: 'a' }] }
		]);

		const kinds = kindsOf('PAPER_REVIEWED', 'SURVEY_REMINDER', 'UNREAD_MESSAGES');
		const [people] = await pages(kinds);

		expect(people?.snapshot.reviews).toMatchObject([
			{ id: 'r', agendaItem: 'SR: Klima', reviewer: { name: 'Rita R' } }
		]);
		expect(people?.snapshot.surveys).toEqual([
			{ id: 'q', title: 'Essen', deadline: now, answeredBy: ['a'] }
		]);
		expect(unread.loadUnreadOfParticipants).toHaveBeenCalledWith({
			conferenceId: 'c',
			participantIds: ['a']
		});
	});

	test('pages the waiting list, the team and the announcements after the people', async () => {
		query.waitingListEntry.findMany.mockResolvedValue([
			{ id: 'w1', user: user('u1') },
			{ id: 'w2', user: null }
		]);
		query.teamMember.findMany.mockResolvedValue([
			{ id: 't1', role: 'PARTICIPANT_CARE', user: user('u-t1') },
			{ id: 't2', role: 'PROJECT_MANAGEMENT', user: user('u-t2') },
			{ id: 't3', role: 'PROJECT_MANAGEMENT', user: null }
		]);
		query.teamMemberInvitation.findMany.mockResolvedValue([
			{ acceptedById: 'u-t1', invitedBy: { givenName: 'Ina', familyName: 'I' } },
			{ acceptedById: 'u-t2', invitedBy: null }
		]);
		loadAnnouncementMails.mockResolvedValue(['mail']);
		const lastMail = new Date('2026-11-30');
		schedulesOfUsers.mockResolvedValue(
			new Map([['u-t1', { delayMinutes: 30, cooldownMinutes: 60 }]])
		);
		lastUnreadMails.mockResolvedValue([{ userId: 'u-t1', sentAt: lastMail }]);

		const all = await pages(
			kindsOf('WAITING_LIST_REGISTERED', 'ANNOUNCEMENT', 'TEAM_WELCOME', 'CHAT_REPORTED')
		);

		expect(all.map((page) => page.cursor.part)).toEqual([
			'people',
			'waitingList',
			'team',
			'announcements'
		]);
		const [skipped, waiting, team, announcements] = all;
		expect(skipped?.snapshot.people).toEqual([]);
		expect(query.conferenceParticipant.findMany).not.toHaveBeenCalled();
		expect(waiting?.snapshot.waitingList).toEqual([{ id: 'w1', user: user('u1') }]);
		expect(announcements?.snapshot.announcementMails).toEqual(['mail']);
		expect(team?.snapshot.team.map(({ id, inviterName }) => [id, inviterName])).toEqual([
			['t1', 'Ina I'],
			['t2', null]
		]);
		expect(team?.snapshot.team[0]?.notifyTiming).toEqual({
			delayMinutes: 30,
			cooldownMinutes: 60,
			lastUnreadMailAt: lastMail
		});
		expect(team?.snapshot.team[1]?.notifyTiming).toBeUndefined();
		expect(unread.loadOpenReportsOfTeam).toHaveBeenCalledWith({
			conferenceId: 'c',
			teamMemberIds: ['t1', 't2']
		});
		expect(unread.loadUnreadOfTeam).not.toHaveBeenCalled();
	});

	test('reads no invitations for a page of the team without users', async () => {
		const [team] = await pages(kindsOf('TEAM_WELCOME'));

		expect(team?.snapshot.team).toEqual([]);
		expect(query.teamMemberInvitation.findMany).not.toHaveBeenCalled();
	});
});

describe('loadUserSnapshot', () => {
	test("gathers one user's part, waiting list entry, team seat and announcements", async () => {
		query.conferenceParticipant.findMany.mockResolvedValue([participant({ id: 'a' })]);
		query.waitingListEntry.findMany.mockResolvedValue([{ id: 'w', user: user('u-a') }]);
		query.teamMember.findMany.mockResolvedValue([
			{ id: 't', role: 'PARTICIPANT_CARE', user: user('u-a') }
		]);
		unread.loadUnreadOfParticipants.mockResolvedValue(['own']);
		unread.loadUnreadOfTeam.mockResolvedValue(['inbox']);
		loadAnnouncementMails.mockResolvedValue(['mail']);

		const snapshot = await loadUserSnapshot({
			conference,
			userId: 'u-a',
			kinds: kindsOf('UNREAD_MESSAGES', 'ANNOUNCEMENT')
		});

		expect(snapshot.people.map((person) => person.participantId)).toEqual(['a']);
		expect(snapshot.waitingList).toEqual([{ id: 'w', user: user('u-a') }]);
		expect(snapshot.team.map((member) => member.id)).toEqual(['t']);
		expect(snapshot.unreadMessages).toEqual(['own', 'inbox']);
		expect(snapshot.openReports).toEqual([]);
		expect(snapshot.announcementMails).toEqual(['mail']);
		expect(loadAnnouncementMails).toHaveBeenCalledWith({ conferenceId: 'c', userId: 'u-a' });
	});
});
