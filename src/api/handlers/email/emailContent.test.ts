// @vitest-environment node
import { describe, expect, test } from 'vitest';
import * as schema from '#api/db/schema/index';
import { renderEmail, NotificationEmail } from './templates/index';
import { overwriteGetLocale } from '#lib/paraglide/runtime';
import { emailContent, recipientName } from './emailContent';
import type { AutomaticEmailKind, DueEmail, EmailSnapshot, SnapshotPerson } from './dueEmails';
import { isAlwaysSent } from '#lib/helpers/emailKinds';

const automaticKinds = schema.emailKind.enumValues.filter(
	(kind): kind is AutomaticEmailKind => !isAlwaysSent(kind)
);

const conference: EmailSnapshot['conference'] = {
	id: 'c1',
	title: 'MUN-SH 2027',
	state: 'PREPARATION',
	assignmentReleased: true,
	unlockPostals: true,
	unlockPayments: true,
	applicationDeadline: new Date('2026-12-01T12:00:00Z'),
	// late in the evening in Berlin: still the 14th there, the 15th in UTC
	paymentDeadline: new Date('2027-02-14T22:30:00Z'),
	postalDeadline: new Date('2027-02-20T10:00:00Z'),
	startConference: new Date('2027-03-01T08:00:00Z'),
	timezone: 'Europe/Berlin',
	certificateAvailable: true,
	chaseUrl: null
};

const person: SnapshotPerson = {
	participantId: 'p1',
	user: {
		id: 'u1',
		email: 'ada@example.org',
		givenName: 'Ada',
		familyName: 'Lovelace',
		locale: 'de',
		birthday: null
	},
	paymentStatus: 'PENDING',
	termsAndConditions: 'PENDING',
	guardianConsent: 'PENDING',
	mediaConsent: 'PENDING',
	didAttend: true,
	delegation: {
		id: 'd1',
		entryCode: 'ABCDEFGH',
		isHeadDelegate: true,
		joinedAt: new Date('2026-10-01T10:00:00Z'),
		applied: true,
		role: {
			id: 'r1',
			kind: 'NATION',
			name: null,
			nationAlpha3Code: 'FRA'
		},
		committee: 'GV',
		committeeId: 'c-gv'
	},
	single: null,
	supervisor: null,
	seatedFromWaitingList: null,
	supervisorIds: []
};

/** A due mail of `kind` with everything any kind may need filled in. */
function dueEmailOf(kind: AutomaticEmailKind): DueEmail {
	const email = baseEmailOf(kind);
	// a review sending the paper back without feedback, with its reason
	if (kind === 'PAPER_NOT_REVIEWED' && email.review) {
		email.review = { ...email.review, statusAfter: 'NOT_REVIEWED', noReviewReason: 'DUPLICATE' };
	}
	return email;
}

function baseEmailOf(kind: AutomaticEmailKind): DueEmail {
	return {
		kind,
		subjectKey: 'test',
		recipient: person.user,
		person,
		teamMember: {
			id: 'tm1',
			role: 'PARTICIPANT_CARE',
			user: person.user,
			inviterName: 'Robin Reviewer'
		},
		students: [person],
		student: person,
		announcement: {
			id: 'a1',
			title: 'Raumwechsel',
			body: 'Die **GV** tagt im [Plenarsaal](https://example.org/plan).\n\n- Einlass ab 9 Uhr',
			signature: 'Eure Orga',
			includesText: true,
			mailRevision: 0,
			attachmentNames: ['Lageplan.pdf']
		},
		field: 'mediaConsent',
		review: {
			id: 'review-1',
			authorParticipantId: 'p1',
			paperId: 'paper-1',
			paperType: 'POSITION_PAPER',
			agendaItem: 'GV: Klimaschutz',
			reviewer: { name: 'Robin Reviewer', email: 'robin@example.org' },
			anonymousAs: null,
			anonymousName: null,
			statusAfter: 'ACCEPTED',
			noReviewReason: null,
			duplicateOfPaperId: null
		},
		survey: {
			id: 'survey-1',
			title: 'Workshop-Wahl',
			deadline: new Date('2027-02-01T17:00:00Z'),
			answeredBy: []
		}
	};
}

type Content = ReturnType<typeof emailContent>;
const bodyOf = (content: Content) => content.paragraphs.join('\n');

/** What a kind's mail has to say beyond having text, per locale. */
const kindChecks: Partial<
	Record<
		AutomaticEmailKind,
		(args: { content: Content; text: string; locale: 'de' | 'en' }) => void
	>
> = {
	DELEGATION_CREATED: ({ content, text }) => {
		const joinLink = 'https://delegator.example.org/registration/c1/join-delegation?code=ABCDEFGH';
		expect(bodyOf(content)).toContain('ABCDEFGH');
		expect(bodyOf(content)).toContain(`[${joinLink}](${joinLink})`);
		expect(text).toContain(joinLink);
	},
	ASSIGNMENT_ACCEPTED: ({ text, locale }) => {
		expect(text).toContain(locale === 'de' ? 'Frankreich' : 'France');
	},
	SURVEY_REMINDER: ({ content }) => {
		expect(content.subject).toContain('Workshop-Wahl');
		// 17:00 UTC is 18:00 in Berlin, the conference's time zone
		expect(bodyOf(content)).toMatch(/18:00|6:00\s?PM/);
	},
	PAYMENT_DEADLINE_REMINDER: ({ content }) => {
		// 22:30 UTC on the 14th is 23:30 in Berlin, the conference's time zone: still the 14th
		expect(bodyOf(content)).toMatch(/14\. Februar 2027|February 14, 2027/);
		expect(content.button?.url).toBe('https://delegator.example.org/dashboard/c1/payment');
	},
	POSTAL_DEADLINE_REMINDER: ({ content }) => {
		expect(bodyOf(content)).toMatch(/20\. Februar 2027|February 20, 2027/);
		expect(content.button?.url).toBe(
			'https://delegator.example.org/dashboard/c1/postal-registration'
		);
	},
	TEAM_WELCOME: ({ content, locale }) => {
		expect(bodyOf(content)).toContain('Robin Reviewer');
		expect(bodyOf(content)).toContain(
			locale === 'de' ? 'Teilnehmendenbetreuung' : 'Participant Care'
		);
		expect(content.button?.url).toBe('https://delegator.example.org/dashboard/c1');
	},
	PAPER_REVIEWED: ({ content, locale }) => {
		expect(content.subject).toContain('GV: Klimaschutz');
		expect(bodyOf(content)).toContain('Robin Reviewer (robin@example.org)');
		expect(bodyOf(content)).toContain(locale === 'de' ? 'Akzeptiert' : 'Accepted');
		expect(content.button?.url).toBe('https://delegator.example.org/dashboard/c1/paperhub/paper-1');
	},
	PAPER_NOT_REVIEWED: ({ content, locale }) => {
		expect(content.subject).toContain('GV: Klimaschutz');
		expect(bodyOf(content)).toContain('Robin Reviewer (robin@example.org)');
		// the reason, with its standard text
		expect(bodyOf(content)).toContain(
			locale === 'de'
				? 'Doppelt eingereicht: Dieses Papier wurde mehr als einmal'
				: 'Duplicate: This paper'
		);
		expect(content.button?.url).toBe('https://delegator.example.org/dashboard/c1/paperhub/paper-1');
	}
};

describe.each(['de', 'en'] as const)('the automatic mails in %s', (locale) => {
	test.each(automaticKinds)('%s has text and renders', async (kind) => {
		overwriteGetLocale(() => locale);
		const content = emailContent({
			email: dueEmailOf(kind),
			conference,
			origin: 'https://delegator.example.org'
		});
		expect(content.subject).not.toBe('');
		expect(content.paragraphs.length).toBeGreaterThan(0);
		const { html, text } = await renderEmail({
			component: NotificationEmail,
			props: {
				heading: content.heading,
				recipientName: recipientName(person.user),
				paragraphs: content.paragraphs,
				items: content.items,
				closing: content.closing,
				button: content.button,
				conferenceTitle: conference.title
			}
		});
		expect(html).toContain(content.heading);
		expect(text).toContain('Ada Lovelace');
		kindChecks[kind]?.({ content, text, locale });
		// Only a review's mail goes back to someone: the reviewer.
		const aboutReview = kind === 'PAPER_REVIEWED' || kind === 'PAPER_NOT_REVIEWED';
		expect(content.replyTo).toBe(aboutReview ? 'robin@example.org' : undefined);
	});
});

describe.each(['de', 'en'] as const)('an anonymous review in %s', (locale) => {
	test('names the team instead of the reviewer and takes no replies', () => {
		overwriteGetLocale(() => locale);
		const email = dueEmailOf('PAPER_REVIEWED');
		const review = email.review && {
			...email.review,
			reviewer: null,
			anonymousAs: 'RESEARCH_SERVICE' as const
		};
		const content = emailContent({
			email: { ...email, review },
			conference,
			origin: 'https://delegator.example.org'
		});
		expect(bodyOf(content)).toContain(
			locale === 'de' ? 'dem Wissenschaftlichen Dienst' : 'the Research Service'
		);
		expect(bodyOf(content)).not.toContain('Robin');
		expect(content.replyTo).toBeUndefined();
	});

	test('names the custom name the reviewer typed', () => {
		overwriteGetLocale(() => locale);
		const email = dueEmailOf('PAPER_REVIEWED');
		const review = email.review && {
			...email.review,
			reviewer: null,
			anonymousAs: 'CUSTOM' as const,
			anonymousName: 'Vorsitz der Generalversammlung'
		};
		const content = emailContent({
			email: { ...email, review },
			conference,
			origin: 'https://delegator.example.org'
		});
		expect(bodyOf(content)).toContain('Vorsitz der Generalversammlung');
		expect(bodyOf(content)).not.toContain('Robin');
		expect(content.replyTo).toBeUndefined();
	});
});

describe.each(['de', 'en'] as const)('the CHASE introduction in %s', (locale) => {
	const linked = { ...conference, chaseUrl: 'https://chase.example.org/' };

	test('sends the button to the conference selection and links the manual', async () => {
		overwriteGetLocale(() => locale);
		const content = emailContent({
			email: dueEmailOf('CHASE_INTRO_REMINDER'),
			conference: linked,
			origin: 'https://delegator.example.org'
		});
		expect(content.button?.url).toBe('https://chase.example.org/app');
		// the button is the way there: no CHASE address pasted into the text
		expect(bodyOf(content)).not.toContain('https://chase.example.org/app');

		const { html, text } = await renderEmail({
			component: NotificationEmail,
			props: {
				heading: content.heading,
				recipientName: recipientName(person.user),
				paragraphs: content.paragraphs,
				button: content.button,
				conferenceTitle: conference.title
			}
		});
		const manual = 'https://chase.example.org/docs/user-manual/participant/getting-started';
		expect(html).toMatch(
			new RegExp(`<a [^>]*href="${manual}"[^>]*>${locale === 'de' ? 'Handbuch' : 'manual'}</a>`)
		);
		expect(html).not.toContain('](');
		expect(text).toContain(manual);
	});
});

describe('the announcement mail', () => {
	test('carries the announcement itself: title, text, signature and the names of its files', async () => {
		overwriteGetLocale(() => 'de');
		const content = emailContent({
			email: dueEmailOf('ANNOUNCEMENT'),
			conference,
			origin: 'https://delegator.example.org'
		});
		expect(content.subject).toBe('Raumwechsel | MUN-SH 2027');
		expect(content.heading).toBe('Raumwechsel');
		expect(content.blocks).toEqual([
			{ type: 'paragraph', text: 'Die GV tagt im [Plenarsaal](https://example.org/plan).' },
			{ type: 'list', ordered: false, items: ['Einlass ab 9 Uhr'] },
			{ type: 'paragraph', text: 'Eure Orga' },
			{ type: 'paragraph', text: expect.stringContaining('Anhänge') },
			{ type: 'list', ordered: false, items: ['Lageplan.pdf'] }
		]);
		expect(content.button?.url).toBe('https://delegator.example.org/dashboard/c1/announcements');

		const { html, text } = await renderEmail({
			component: NotificationEmail,
			props: {
				heading: content.heading,
				recipientName: recipientName(person.user),
				paragraphs: content.paragraphs,
				blocks: content.blocks,
				button: content.button,
				conferenceTitle: conference.title
			}
		});
		expect(html).toContain('href="https://example.org/plan"');
		expect(text).toContain('Einlass ab 9 Uhr');
		expect(text).toContain('Lageplan.pdf');
		// the Markdown's emphasis is dropped, not shown as asterisks
		expect(text).not.toContain('**');
	});

	test('without its text names only the title and sends to the dashboard', () => {
		overwriteGetLocale(() => 'de');
		const email = dueEmailOf('ANNOUNCEMENT');
		const content = emailContent({
			email: {
				...email,
				announcement: email.announcement && { ...email.announcement, includesText: false }
			},
			conference,
			origin: 'https://delegator.example.org'
		});
		expect(content.subject).toBe('Raumwechsel | MUN-SH 2027');
		expect(content.heading).toBe('Raumwechsel');
		expect(content.blocks).toEqual([
			{ type: 'paragraph', text: 'Du findest sie auf deinem Dashboard.' }
		]);
		const shown = JSON.stringify(content);
		for (const hidden of ['Plenarsaal', 'Eure Orga', 'Lageplan.pdf'])
			expect(shown).not.toContain(hidden);
		expect(content.button?.url).toBe('https://delegator.example.org/dashboard/c1/announcements');
	});
});

describe.each(['de', 'en'] as const)('a bundle of mails in %s', (locale) => {
	const origin = 'https://delegator.example.org';
	const withName = (givenName: string): SnapshotPerson => ({
		...person,
		participantId: givenName,
		user: { ...person.user, id: givenName, givenName, familyName: 'Test' }
	});

	test('names every student linked at once', () => {
		overwriteGetLocale(() => locale);
		const [first, ...rest] = ['Ada', 'Ben', 'Cleo'].map((name) => ({
			...dueEmailOf('SUPERVISOR_STUDENT_LINKED'),
			student: withName(name)
		}));
		const content = emailContent({ email: first, bundle: [first, ...rest], conference, origin });
		const names =
			locale === 'de' ? 'Ada Test, Ben Test und Cleo Test' : 'Ada Test, Ben Test, and Cleo Test';
		expect(content.subject).toContain(names);
		expect(bodyOf(content)).toContain(names);
	});

	test('names every survey with their shared deadline', () => {
		overwriteGetLocale(() => locale);
		const first = dueEmailOf('SURVEY_PUBLISHED');
		const deadline = new Date('2027-02-01T17:00:00Z');
		const second = {
			...first,
			survey: { id: 'survey-2', title: 'Essen', deadline, answeredBy: [] }
		};
		const content = emailContent({ email: first, bundle: [first, second], conference, origin });
		expect(content.subject).toContain(
			locale === 'de' ? '„Workshop-Wahl“ und „Essen“' : '“Workshop-Wahl” and “Essen”'
		);
	});
});
