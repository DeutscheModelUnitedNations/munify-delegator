import { describe, expect, test, vi } from 'vitest';
import type { DashboardLinkContext } from './dashboardLinks';

// The messages link's card info reaches the API client, which needs the server's environment
vi.mock('#lib/api/rumbleClient/client', () => ({ client: {} }));

const { participantNavContext, participantNavPhase, participantNavSections } =
	await import('./participantNav');

const everything: DashboardLinkContext = {
	conferenceId: 'c1',
	userType: 'delegation',
	conferenceState: 'PREPARATION',
	isHeadDelegate: true,
	hasNationAssigned: true,
	membersLackCommittees: true,
	unlockPayments: true,
	unlockPostals: true,
	linkToPreparationGuide: 'https://example.org/guide',
	guideOpen: true,
	isOpenPaperSubmission: true,
	showCalendar: true,
	linkToPaperInbox: 'https://example.org/inbox',
	paymentStatus: 'PENDING',
	postalRegistrationStatus: 'PENDING',
	user: { sub: 'u1', email: 'u1@example.org' }
};

const layout = (...args: Parameters<typeof participantNavSections>) =>
	participantNavSections(...args).map((section) => [
		section.group,
		section.links.map((link) => link.id)
	]);

describe('participantNavPhase', () => {
	test('is prepared only with released roles, a seat and the conference under way', () => {
		for (const conferenceState of ['PREPARATION', 'ACTIVE'] as const) {
			expect(participantNavPhase({ conferenceState, assignmentReleased: true, seated: true })).toBe(
				'prepared'
			);
		}
		expect(
			participantNavPhase({
				conferenceState: 'PREPARATION',
				assignmentReleased: false,
				seated: true
			})
		).toBe('early');
		expect(
			participantNavPhase({
				conferenceState: 'PREPARATION',
				assignmentReleased: true,
				seated: false
			})
		).toBe('early');
		expect(
			participantNavPhase({
				conferenceState: 'PARTICIPANT_REGISTRATION',
				assignmentReleased: true,
				seated: true
			})
		).toBe('early');
	});

	test('is post once the conference is over, seat or not', () => {
		expect(
			participantNavPhase({ conferenceState: 'POST', assignmentReleased: true, seated: false })
		).toBe('post');
	});
});

describe('participantNavSections', () => {
	test('prepared: every quick link, grouped into what to do and the conference', () => {
		expect(layout({ phase: 'prepared', ctx: everything })).toEqual([
			['todo', ['committeeAssignment', 'payment', 'postalRegistration']],
			[
				'conference',
				[
					'messages',
					'calendar',
					'preparation',
					'paperHub',
					'seats',
					'registrationMode',
					'paperInbox'
				]
			]
		]);
	});

	test('prepared: follows the quick links rules, e.g. paid and no messages for supervisors', () => {
		expect(
			layout({
				phase: 'prepared',
				ctx: { ...everything, userType: 'supervisor', paymentStatus: 'DONE' }
			})
		).toEqual([
			['todo', ['postalRegistration']],
			['conference', ['calendar', 'preparation', 'paperHub', 'seats', 'registrationMode']]
		]);
	});

	test('early: only what needs no role, never payment or postal even when unlocked', () => {
		expect(
			layout({
				phase: 'early',
				ctx: { ...everything, conferenceState: 'PARTICIPANT_REGISTRATION' }
			})
		).toEqual([['conference', ['messages', 'calendar', 'preparation', 'seats']]]);
	});

	test('early: the guide is the external one, as the app guide opens with the roles', () => {
		// Published and released, but the caller holds no role: the menu builds the target from the
		// same context it chose the entry with, so the entry leads to the external guide
		const ctx = participantNavContext({ phase: 'early', ctx: everything });
		const sections = participantNavSections({ phase: 'early', ctx: everything });
		const guide = sections.flatMap((s) => s.links).find((link) => link.id === 'preparation');
		expect(guide?.getHref(ctx)).toEqual({ externalUrl: 'https://example.org/guide' });

		const withoutExternal = layout({
			phase: 'early',
			ctx: { ...everything, linkToPreparationGuide: null }
		});
		expect(withoutExternal).toEqual([['conference', ['messages', 'calendar', 'seats']]]);
	});

	test('a stored link that is no web address is not offered', () => {
		const withScript = layout({
			phase: 'early',
			ctx: { ...everything, linkToPreparationGuide: 'javascript:alert(1)' }
		});
		expect(withScript).toEqual([['conference', ['messages', 'calendar', 'seats']]]);
	});

	test('prepared: the guide inside the app once it is open', () => {
		const ctx = participantNavContext({ phase: 'prepared', ctx: everything });
		const sections = participantNavSections({ phase: 'prepared', ctx });
		const guide = sections.flatMap((s) => s.links).find((link) => link.id === 'preparation');
		expect(guide?.getHref(ctx)).toBe('/dashboard/c1/guide');
	});

	test('early: no messages or seats before the registration opens', () => {
		expect(
			layout({
				phase: 'early',
				ctx: { ...everything, conferenceState: 'PRE', showCalendar: false }
			})
		).toEqual([['conference', ['preparation']]]);
	});

	test('post: messages, papers and the schedule', () => {
		expect(layout({ phase: 'post', ctx: { ...everything, conferenceState: 'POST' } })).toEqual([
			['conference', ['messages', 'calendar', 'paperHub']]
		]);
	});

	test('nothing to show leaves no groups', () => {
		expect(
			layout({
				phase: 'post',
				ctx: {
					...everything,
					userType: 'supervisor',
					conferenceState: 'POST',
					showCalendar: false,
					isOpenPaperSubmission: false
				}
			})
		).toEqual([]);
	});
});
