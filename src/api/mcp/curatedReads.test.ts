import { describe, expect, it, test } from 'vitest';
import {
	agendaItemContext,
	assignmentDataSchema,
	assignmentOverview,
	countDataSchema,
	countGroupingProblem,
	discussionPointsFromMarkdown,
	participantCounts,
	participantOverview,
	participantsDataSchema
} from './curatedReads';
import { createAppLinks } from './appLinks';

function participant(overrides: Record<string, unknown> = {}) {
	return {
		id: 'p',
		userId: 'u',
		ofAgeAtConference: true,
		paymentStatus: 'DONE',
		mediaConsentStatus: 'ALLOWED_ALL',
		didAttend: false,
		checkIssues: [],
		school: null,
		user: { city: 'Bonn', country: 'DEU' },
		delegationMember: { delegationId: 'd', isHeadDelegate: false, assignedCommitteeId: null },
		singleParticipant: null,
		conferenceSupervisor: null,
		...overrides
	};
}

describe('participantOverview', () => {
	const { conferenceParticipants: rows } = participantsDataSchema.parse({
		conferenceParticipants: [
			participant({ id: 'p1', paymentStatus: 'PROBLEM', checkIssues: ['paymentOpen'] }),
			participant({ id: 'p2', ofAgeAtConference: false }),
			participant({
				id: 'p3',
				delegationMember: null,
				conferenceSupervisor: { id: 's', plansOwnAttendenceAtConference: true }
			}),
			participant({ id: 'p4', delegationMember: null })
		],
		documentStatuses: [
			{ participantId: 'p1', status: 'COMPLETE' },
			{ participantId: 'p2', status: 'COMPLETE' },
			{ participantId: 'p2', status: 'AWAITING_GUARDIAN' },
			{ participantId: 'p3', status: 'OPEN' }
		]
	});

	it('sums up the registered participants', () => {
		const { summary } = participantOverview({ rows, filter: {}, offset: 0, limit: 10 });
		expect(summary.registered).toBe(3);
		expect(summary.byKind).toEqual({ DELEGATE: 2, SUPERVISOR: 1, NONE: 1 });
		expect(summary.paymentStatus).toEqual({ PROBLEM: 1, DONE: 2 });
		expect(summary.minors).toBe(1);
		expect(summary.documentsStatus).toEqual({ COMPLETE: 1, AWAITING_GUARDIAN: 1, OPEN: 1 });
		expect(summary.documentsStatusOfMinors).toEqual({ AWAITING_GUARDIAN: 1 });
		expect(summary.withCheckIssues).toBe(1);
	});

	it('filters and pages', () => {
		const filtered = participantOverview({
			rows,
			filter: { paymentStatus: 'PROBLEM' },
			offset: 0,
			limit: 10
		});
		expect(filtered.matching).toBe(1);
		expect(filtered.participants.map((row) => row.participantId)).toEqual(['p1']);

		const open = participantOverview({
			rows,
			filter: { documentsStatus: 'AWAITING_GUARDIAN' },
			offset: 0,
			limit: 10
		});
		expect(open.participants.map((row) => row.participantId)).toEqual(['p2']);
		expect(open.participants[0]?.documentsStatus).toBe('AWAITING_GUARDIAN');

		const page = participantOverview({ rows, filter: {}, offset: 1, limit: 2 });
		expect(page.participants.map((row) => row.participantId)).toEqual(['p2', 'p3']);
		expect(page.participants[0]?.minor).toBe(true);
	});

	it('links each person to their card in the app', () => {
		const { conferenceParticipants: rows } = participantsDataSchema.parse({
			conferenceParticipants: [participant({ id: 'p1', userId: 'u1' })],
			documentStatuses: []
		});
		const links = createAppLinks({ origin: 'https://delegator.example.org', conferenceId: 'c1' });
		const overview = participantOverview({ rows, filter: {}, offset: 0, limit: 10, links });
		expect(overview.participants[0]?.url).toBe(
			'https://delegator.example.org/dashboard/c1/team/user/u1'
		);
		const unlinked = participantOverview({ rows, filter: {}, offset: 0, limit: 10 });
		expect(unlinked.participants[0]?.url).toBeUndefined();
	});
});

describe('participantCounts', () => {
	let nextId = 0;
	function countRow(gender: string | null, minor = false) {
		nextId += 1;
		return {
			id: `p${nextId}`,
			ofAgeAtConference: !minor,
			paymentStatus: 'DONE',
			didAttend: false,
			school: { name: 'Schule' },
			user: { city: 'Bonn', country: 'DEU', gender, foodPreference: null },
			delegationMember: { assignedCommitteeId: null, delegation: { assignedRoleId: null } },
			singleParticipant: null,
			conferenceSupervisor: null
		};
	}
	const { conferenceParticipants: rows } = countDataSchema.parse({
		conferenceParticipants: [
			...Array.from({ length: 6 }, () => countRow('FEMALE')),
			...Array.from({ length: 2 }, () => countRow('DIVERSE', true)),
			countRow(null, true)
		],
		documentStatuses: [
			{ participantId: 'p1', status: 'OPEN' },
			{ participantId: 'p7', status: 'AWAITING_GUARDIAN' }
		]
	});

	it('leaves out groups of fewer than five when grouped by a redacted attribute', () => {
		expect(participantCounts({ rows, groupBy: ['gender'] })).toEqual({
			total: 9,
			groups: [{ gender: 'FEMALE', count: 6 }],
			// DIVERSE (2) and unknown (1) together, still too few to say
			suppressed: '<5'
		});
		expect(participantCounts({ rows, groupBy: ['gender', 'minor'] }).suppressed).toBe('<5');
	});

	it('counts exactly by attributes that are visible per person', () => {
		expect(participantCounts({ rows, groupBy: ['minor'] })).toEqual({
			total: 9,
			groups: [
				{ minor: 'false', count: 6 },
				{ minor: 'true', count: 3 }
			]
		});
	});

	it('counts by the documents, people without any under null', () => {
		expect(participantCounts({ rows, groupBy: ['documentsStatus'] })).toEqual({
			total: 9,
			groups: [
				{ documentsStatus: null, count: 7 },
				{ documentsStatus: 'OPEN', count: 1 },
				{ documentsStatus: 'AWAITING_GUARDIAN', count: 1 }
			]
		});
	});
});

describe('countGroupingProblem', () => {
	it('refuses a redacted dimension next to any dimension an assistant reads per person', () => {
		expect(countGroupingProblem(['gender', 'school'])).toMatch(/gender/);
		expect(countGroupingProblem(['foodPreference', 'committeeId'])).toMatch(/committeeId/);
		// six women, five of them paid: the one who has not is named by participant_overview
		expect(countGroupingProblem(['gender', 'paymentStatus'])).toMatch(/paymentStatus/);
		expect(countGroupingProblem(['foodPreference', 'kind', 'minor'])).toMatch(/kind, minor/);
	});

	it('counts redacted dimensions alone or together, and the others freely', () => {
		expect(countGroupingProblem(['gender'])).toBeUndefined();
		expect(countGroupingProblem(['gender', 'foodPreference'])).toBeUndefined();
		expect(countGroupingProblem(['school', 'city', 'paymentStatus'])).toBeUndefined();
	});
});

describe('assignmentOverview', () => {
	const data = assignmentDataSchema.parse({
		conference: {
			state: 'PREPARATION',
			assignmentReleased: false,
			maxCollectiveGroupSize: 16,
			maxGuaranteedSeatsPerForeignSchool: 12
		},
		committees: [
			{ id: 'ga', abbreviation: 'GA', numOfSeatsPerDelegation: 2, roles: [{ id: 'deu' }] },
			{ id: 'sc', abbreviation: 'SC', numOfSeatsPerDelegation: 1, roles: [{ id: 'deu' }] }
		],
		conferenceRoles: [
			{
				id: 'deu',
				kind: 'NATION',
				name: null,
				abbreviation: null,
				nationAlpha3Code: 'DEU',
				seatAmount: null
			},
			{
				id: 'press',
				kind: 'CUSTOM',
				name: 'Press',
				abbreviation: null,
				nationAlpha3Code: null,
				seatAmount: 1
			}
		],
		delegations: [
			{
				id: 'd1',
				memberCount: 4,
				assignedRoleId: 'deu',
				appliedForRoles: [
					{ roleId: 'deu', rank: 2 },
					{ roleId: 'fra', rank: 1 }
				],
				assignmentReview: null
			},
			{
				id: 'd2',
				memberCount: 3,
				assignedRoleId: null,
				appliedForRoles: [],
				assignmentReview: { evaluation: 5, flagged: false, disqualified: false, required: true }
			}
		],
		singleParticipants: [
			{
				id: 's1',
				assignedRoleId: null,
				appliedForRoles: [{ id: 'press' }],
				assignmentReview: { evaluation: 3, flagged: false, disqualified: false, required: true }
			}
		],
		assignmentUnits: [],
		assignmentSingleRoles: [{ roleId: 'press', singleParticipantId: 's1' }]
	});

	it('counts seats and holders per role and lists what needs attention', () => {
		const overview = assignmentOverview({ data, offset: 0, limit: 10 });
		expect(overview.roles).toEqual([
			{ roleId: 'deu', kind: 'NATION', name: 'DEU', nationAlpha3Code: 'DEU', seats: 3, held: 4 },
			{ roleId: 'press', kind: 'CUSTOM', name: 'Press', nationAlpha3Code: null, seats: 1, held: 0 }
		]);
		expect(overview.attention).toEqual({
			// s1 has a planned role in the draft, so only d2 is left without a seat
			requiredWithoutSeat: [{ delegationId: 'd2' }],
			overfilledRoles: ['deu']
		});
		expect(overview.delegations[0]?.wishes).toEqual(['fra', 'deu']);
	});

	it('links each application to the sighting', () => {
		const links = createAppLinks({ origin: 'https://delegator.example.org', conferenceId: 'c1' });
		const overview = assignmentOverview({ data, offset: 0, limit: 10, links });
		const sighting = 'https://delegator.example.org/dashboard/c1/team/assignment/sighting';
		expect(overview.delegations[0]?.url).toBe(`${sighting}?application=d1`);
		expect(overview.singleParticipants[0]?.url).toBe(`${sighting}?application=s1`);
		expect(overview.attention.requiredWithoutSeat).toEqual([
			{ delegationId: 'd2', url: `${sighting}?application=d2` }
		]);
	});

	it('pages the applications', () => {
		const overview = assignmentOverview({ data, offset: 1, limit: 1 });
		expect(overview.delegations.map((delegation) => delegation.delegationId)).toEqual(['d2']);
		expect(overview.singleParticipants).toEqual([]);
	});
});

describe('agenda item context', () => {
	const item = {
		id: 'a1',
		title: 'Klima',
		teaserText: null,
		discussionPoints: [],
		reviewHelpStatus: 'UNSPECIFIED',
		committee: { id: 'k1', name: 'Sicherheitsrat', abbreviation: 'SR', conferenceId: 'c1' }
	};
	const text = (markdown: string) => ({
		pageId: 'p1',
		title: 'Klima',
		versionNumber: 1,
		publishedAt: '2027-01-01T00:00:00.000Z',
		markdown,
		omittedBlocks: [],
		pdfUrl: null
	});
	const oldGuideText = [
		'## Hintergrund',
		'- kein Punkt',
		'',
		'## Punkte zur Diskussion',
		'',
		'- Wie wird Klimaschutz finanziert?',
		'- Wer trägt die Verantwortung',
		'  für Schäden?',
		'1. Welche Rolle spielt die Wissenschaft?',
		'',
		'## Wichtige Dokumente',
		'- Pariser Abkommen'
	].join('\n');

	test('reads the points under their heading, up to the next one', () => {
		expect(discussionPointsFromMarkdown(oldGuideText)).toEqual([
			'Wie wird Klimaschutz finanziert?',
			'Wer trägt die Verantwortung für Schäden?',
			'Welche Rolle spielt die Wissenschaft?'
		]);
		expect(discussionPointsFromMarkdown('## Hintergrund\n- etwas')).toEqual([]);
		// a bold heading reaches Markdown with its marks
		expect(
			discussionPointsFromMarkdown('## **Punkte zur Diskussion**\n- Erstens\n- Zweitens')
		).toEqual(['Erstens', 'Zweitens']);
	});

	test("prefers the agenda item's own points", () => {
		const context = agendaItemContext({
			committeeAgendaItem: { ...item, discussionPoints: ['Eigener Punkt'] },
			agendaItemCommitteeText: text(oldGuideText)
		});
		expect(context.discussionPoints).toEqual(['Eigener Punkt']);
		expect(context.discussionPointsSource).toBe('agendaItem');
		expect(context).not.toHaveProperty('note');
	});

	test('falls back to the points the committee text lists', () => {
		const context = agendaItemContext({
			committeeAgendaItem: item,
			agendaItemCommitteeText: text(oldGuideText)
		});
		expect(context.discussionPointsSource).toBe('committeeText');
		expect(context.discussionPoints).toHaveLength(3);
	});

	test('says when there is no committee text and no points', () => {
		const context = agendaItemContext({ committeeAgendaItem: item, agendaItemCommitteeText: null });
		expect(context.committeeText).toBeNull();
		expect(context.discussionPointsSource).toBe('none');
		expect(context.note).toContain('no published committee text');
		expect(context.note).toContain('No points for discussion');
	});
});
