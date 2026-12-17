import { defaultLayout, withHidden } from '#lib/helpers/documentLayout';
import { SEED_SERIES } from './guide';
import type * as schema from '../schema';

/**
 * The conferences the dev seed creates. Each one pins down one stage of a conference's life, and
 * the ones sharing a state differ in the flags and dates the UI branches on:
 *
 * - the registration window has three distinct moments: open, closed in the UI but still inside
 *   the server's grace period, and closed for good while the team assigns seats;
 * - preparation comes once with every step unlocked and once with nothing unlocked, no fee, no
 *   templates and no announcement - the "not yet possible" and "missing configuration" paths.
 *   The locked one has not released its assignment either, so its participants are still
 *   waiting for their role while the team already sees it.
 */

export type ConferenceKey =
	| 'pre'
	| 'registration'
	| 'grace'
	| 'closed'
	| 'preparation'
	| 'locked'
	| 'active'
	| 'post'
	| 'second'
	| 'elsewhere';

export interface ConferencePlan {
	key: ConferenceKey;
	/** Short summary for the console overview. */
	summary: string;
	conference: Pick<typeof schema.conference.$inferInsert, 'title' | 'longTitle' | 'state'> &
		Partial<typeof schema.conference.$inferInsert>;
	/**
	 * Days from now; negative is in the past. The payment and postal deadlines are left unset
	 * without a number.
	 */
	days: {
		applicationDeadline: number;
		startConference: number;
		endConference: number;
		paymentDeadline?: number;
		postalDeadline?: number;
	};
	/** Whether seats are handed out: delegations hold nations, singles hold roles. */
	assigned: boolean;
	/** Which optional parts of the conference are filled in. */
	with: {
		/** The contract, consent, terms and certificate PDFs. */
		templates: boolean;
		calendar: boolean;
		papers: boolean;
		surveys: boolean;
		attendance: boolean;
		participantStatus: boolean;
		/**
		 * Shape the waiting list to show this status light, with the persona on it; absent = no
		 * hand-made list (`crowd.bulk.waitingList` can still fill one).
		 */
		waitingList?: 'VACANCIES' | 'LONG_LIST';
		invitations: boolean;
		/** An assignment draft in progress: ratings, a split and a few planned roles. */
		assignmentDraft?: boolean;
		/** The automatic mails' settings and a log for the personas (`seed-dev/emails.ts`). */
		emails?: boolean;
		/**
		 * Weeks of anonymous chats around the personas' (`seed-dev/messageVolume.ts`), so the
		 * statistics' messages section has numbers worth reading.
		 */
		messageVolume?: boolean;
		/**
		 * Reviewed crowd papers and their authors' ratings of the reviews, the persona's first
		 * review rated and its second still open (`seed-dev/reviewFeedback.ts`).
		 */
		reviewFeedback?: boolean;
	};
	/** How much anonymous crowd to add around the personas. */
	crowd: {
		committees: number;
		nationsPerCommittee: [number, number];
		nonStateActors: number;
		customRoles: number;
		delegations: number;
		singles: number;
		supervisors: number;
		team: number;
		/**
		 * Anonymous load-test volume (`seed-dev/bulk.ts`): applications without a seat, supervisors
		 * of those applicants, and people on the waiting list.
		 */
		bulk?: { delegations: number; singles: number; supervisors: number; waitingList?: number };
	};
}

export const seedConferenceId = (key: ConferenceKey) => `seed-conference-${key}`;

const fullCrowd: ConferencePlan['crowd'] = {
	committees: 8,
	nationsPerCommittee: [8, 30],
	nonStateActors: 12,
	customRoles: 6,
	delegations: 14,
	singles: 10,
	supervisors: 5,
	team: 6
};

const noExtras: ConferencePlan['with'] = {
	templates: false,
	calendar: false,
	papers: false,
	surveys: false,
	attendance: false,
	participantStatus: false,
	invitations: false
};

export const conferencePlans: ConferencePlan[] = [
	{
		key: 'pre',
		summary: 'PRE: registration not open yet',
		conference: {
			title: 'Seed 1 · Pre',
			longTitle: 'Seed-Konferenz in Planung',
			state: 'PRE',
			seriesId: SEED_SERIES.sh
		},
		days: { applicationDeadline: 60, startConference: 120, endConference: 123 },
		assigned: false,
		with: noExtras,
		crowd: { ...fullCrowd, delegations: 0, singles: 0, supervisors: 0 }
	},
	{
		key: 'registration',
		summary: 'PARTICIPANT_REGISTRATION: open, deadline in three weeks',
		conference: {
			title: 'Seed 2 · Registration open',
			longTitle: 'Seed-Konferenz mit offener Bewerbung',
			state: 'PARTICIPANT_REGISTRATION',
			seriesId: SEED_SERIES.sh
		},
		days: { applicationDeadline: 21, startConference: 60, endConference: 63 },
		assigned: false,
		with: noExtras,
		crowd: { ...fullCrowd, bulk: { delegations: 14000, singles: 2000, supervisors: 3500 } }
	},
	{
		key: 'grace',
		summary:
			'PARTICIPANT_REGISTRATION: deadline 5 min ago, 24 h grace - UI says closed, server still accepts',
		conference: {
			title: 'Seed 3 · Registration grace period',
			longTitle: 'Seed-Konferenz in der Kulanzzeit nach Anmeldeschluss',
			state: 'PARTICIPANT_REGISTRATION',
			seriesId: SEED_SERIES.sh,
			registrationDeadlineGracePeriodMinutes: 24 * 60
		},
		days: { applicationDeadline: -5 / (24 * 60), startConference: 45, endConference: 48 },
		assigned: false,
		with: noExtras,
		crowd: {
			...fullCrowd,
			delegations: 6,
			singles: 4,
			bulk: { delegations: 8000, singles: 1000, supervisors: 2000 }
		}
	},
	{
		key: 'closed',
		summary:
			'PARTICIPANT_REGISTRATION: deadline and grace period over, seats being assigned (draft in progress, groups of up to 4 decided together, 2 guaranteed seats per Auslandsschule)',
		conference: {
			title: 'Seed 4 · Registration closed',
			longTitle: 'Seed-Konferenz nach Anmeldeschluss, Zuteilung läuft',
			state: 'PARTICIPANT_REGISTRATION',
			seriesId: SEED_SERIES.sh,
			// Low, so the assignment's school warnings show with the seeded schools and supervisors
			maxCollectiveGroupSize: 4,
			maxGuaranteedSeatsPerForeignSchool: 2
		},
		days: { applicationDeadline: -3, startConference: 40, endConference: 43 },
		assigned: false,
		with: { ...noExtras, assignmentDraft: true },
		crowd: { ...fullCrowd, bulk: { delegations: 20000, singles: 3000, supervisors: 5000 } }
	},
	{
		key: 'preparation',
		summary:
			"PREPARATION: payments, postal and papers unlocked, payment and postal deadlines ahead, scans of the paper from every source with their details (complete, unsigned, unclear, unreadable); surveys, invitations, waiting list (vacancies), email log; reviewed crowd papers with their authors' ratings of the reviews",
		conference: {
			title: 'Seed 5 · Preparation',
			messagingEnabled: true,
			groupChatsEnabled: true,
			longTitle: 'Seed-Konferenz in der Vorbereitung',
			state: 'PREPARATION',
			seriesId: SEED_SERIES.sh,
			guidePublished: true,
			unlockPayments: true,
			unlockPostals: true,
			isOpenPaperSubmission: true,
			// Non-state actors write all three types here (as before the switches); Seed 7 keeps the defaults
			nsaIntroductionPapers: true,
			nsaWorkingPapers: true,
			showCalendar: false,
			linkToPaperInbox: 'https://example.org/paper-inbox',
			linkToTeamWiki: 'https://example.org/team-wiki',
			linkToServicesPage: 'https://example.org/services'
		},
		days: {
			applicationDeadline: -30,
			startConference: 14,
			endConference: 17,
			paymentDeadline: 5,
			postalDeadline: 7
		},
		assigned: true,
		with: {
			templates: true,
			calendar: true,
			papers: true,
			surveys: true,
			attendance: false,
			participantStatus: true,
			waitingList: 'VACANCIES',
			invitations: true,
			emails: true,
			reviewFeedback: true
		},
		crowd: { ...fullCrowd, bulk: { delegations: 8000, singles: 1000, supervisors: 2000 } }
	},
	{
		key: 'locked',
		summary:
			'PREPARATION: nothing unlocked, assignment not released, no fee, no templates, no papers; waiting list is long',
		conference: {
			title: 'Seed 6 · Preparation, locked',
			messagingEnabled: true,
			longTitle: 'Seed-Konferenz in der Vorbereitung ohne Freischaltungen',
			state: 'PREPARATION',
			seriesId: SEED_SERIES.sh,
			// Seats are handed out, but participants are still waiting for the release.
			assignmentReleased: false,
			assignmentReleasedAt: null,
			feeAmount: null,
			linkToPreparationGuide: null
		},
		days: { applicationDeadline: -20, startConference: 28, endConference: 31 },
		assigned: true,
		with: { ...noExtras, waitingList: 'LONG_LIST' },
		crowd: {
			committees: 3,
			nationsPerCommittee: [6, 8],
			nonStateActors: 3,
			customRoles: 3,
			delegations: 5,
			singles: 3,
			supervisors: 2,
			team: 2,
			bulk: { delegations: 4000, singles: 500, supervisors: 1000, waitingList: 3000 }
		}
	},
	{
		key: 'active',
		summary:
			'ACTIVE: started yesterday; calendar, attendance, surveys, registration mode; papers by default types only (non-state actors write position papers, nations no working papers)',
		conference: {
			title: 'Seed 7 · Active',
			messagingEnabled: true,
			groupChatsEnabled: true,
			longTitle: 'Seed-Konferenz, die gerade läuft',
			state: 'ACTIVE',
			seriesId: SEED_SERIES.sh,
			guidePublished: true,
			unlockPayments: true,
			unlockPostals: true,
			isOpenPaperSubmission: true,
			// Nations write position papers only; non-state actors keep the default (position papers)
			nationWorkingPapers: false,
			showCalendar: true
		},
		days: { applicationDeadline: -60, startConference: -1, endConference: 2 },
		assigned: true,
		with: {
			templates: true,
			calendar: true,
			papers: true,
			surveys: true,
			attendance: true,
			participantStatus: true,
			invitations: false,
			messageVolume: true
		},
		crowd: {
			...fullCrowd,
			bulk: { delegations: 8000, singles: 1000, supervisors: 2000, waitingList: 1500 }
		}
	},
	{
		key: 'post',
		summary:
			'POST: ended a month ago; certificates (attended vs. not, a scanner test run left off, plain QR codes), papers read-only, email log',
		conference: {
			title: 'Seed 8 · Post',
			longTitle: 'Seed-Konferenz, die vorbei ist',
			state: 'POST',
			seriesId: SEED_SERIES.sh,
			guidePublished: true,
			// plain black QR codes, the certificates' too; every other conference has the corporate look
			qrCorporateDesign: false,
			unlockPayments: true,
			unlockPostals: true,
			isOpenPaperSubmission: false,
			showCalendar: true
		},
		days: { applicationDeadline: -120, startConference: -30, endConference: -27 },
		assigned: true,
		with: {
			templates: true,
			calendar: true,
			papers: true,
			surveys: false,
			attendance: true,
			participantStatus: true,
			invitations: false,
			emails: true
		},
		crowd: {
			...fullCrowd,
			bulk: { delegations: 6000, singles: 1000, supervisors: 1500, waitingList: 1000 }
		}
	},
	{
		key: 'second',
		summary:
			'PREPARATION: a second, smaller conference - dev-admin takes part in none, so its management dashboard shows without a role; no seat limit per school; the birthday switched off on the guardians’ consent; payment and postal deadlines passed',
		conference: {
			title: 'Seed 9 · Second conference',
			longTitle: 'Zweite Seed-Konferenz',
			state: 'PREPARATION',
			seriesId: SEED_SERIES.bw,
			guidePublished: true,
			unlockPayments: true,
			unlockPostals: true,
			maxCollectiveGroupSize: null,
			maxGuaranteedSeatsPerForeignSchool: null,
			documentLayouts: {
				guardianConsent: {
					birthday: withHidden({
						placement: defaultLayout('guardianConsent').birthday,
						hidden: true
					})
				}
			}
		},
		// Both deadlines passed: the payment and postal pages show them overdue
		days: {
			applicationDeadline: -25,
			startConference: 21,
			endConference: 24,
			paymentDeadline: -3,
			postalDeadline: -1
		},
		assigned: true,
		with: { ...noExtras, templates: true },
		crowd: {
			committees: 3,
			nationsPerCommittee: [6, 10],
			nonStateActors: 3,
			customRoles: 3,
			delegations: 5,
			singles: 3,
			supervisors: 2,
			team: 2,
			bulk: { delegations: 2000, singles: 500, supervisors: 500, waitingList: 2000 }
		}
	},
	{
		key: 'elsewhere',
		summary:
			'POST: another organizer’s conference a year ago - no dev team member took part. The earlier accounts of the duplicate scenarios attended it, so participant care reads them only through the pair',
		conference: {
			title: 'Seed 10 · Other organizers',
			longTitle: 'Konferenz anderer Veranstalter',
			state: 'POST',
			unlockPayments: true,
			unlockPostals: true,
			isOpenPaperSubmission: false
		},
		days: { applicationDeadline: -420, startConference: -380, endConference: -377 },
		assigned: true,
		with: { ...noExtras, templates: true },
		crowd: {
			committees: 0,
			nationsPerCommittee: [0, 0],
			nonStateActors: 0,
			customRoles: 0,
			delegations: 0,
			singles: 0,
			supervisors: 0,
			team: 1
		}
	}
];

/** Codes a fresh account can type to join seeded delegations or link to a supervisor. */
export const joinCodes = {
	/** "Registration open": the delegation that was just created (dev-reg-head-new). */
	newDelegation: 'DLG666',
	/** "Registration open": the delegation that is ready to apply (dev-reg-head-ready). */
	readyDelegation: 'DLG777',
	/** "Registration open": the applied delegation; joining is refused. */
	appliedDelegation: 'DLG888',
	/** "Grace" and "Closed": dev-reg-late's delegation. */
	lateDelegation: 'DLG999',
	/** Assigned conferences: the German delegation. */
	germanDelegation: 'DLGBRD',
	/**
	 * Supervisors; connection codes are unique across conferences. "Registration open":
	 * dev-reg-supervisor.
	 */
	supervisor: 'TCH777',
	/** "Preparation": dev-supervisor-absent. */
	supervisorAbsent: 'TCH888',
	/** "Preparation": dev-supervisor-rejected. */
	supervisorRejected: 'TCH999'
} as const;

/**
 * Plaintext invitation tokens for "Preparation". The database holds only their SHA-256 hash; the
 * seed prints the accept links. Each is 32 characters, like a real one.
 */
export const invitationTokens = {
	pending: 'DevSeedPendingInvitation00000001',
	expired: 'DevSeedExpiredInvitation00000001',
	revoked: 'DevSeedRevokedInvitation00000001',
	used: 'DevSeedUsedInvitation00000000001'
} as const;

/** A scanner's login of `dev-team-care`, to deliver scans with over WebDAV. */
export const scannerLogin = { username: 'scan-seedcare', password: 'seedscannerpass2' } as const;

export const COMMITTEE_CATALOG = [
	{ name: 'Generalversammlung', abbreviation: 'GV' },
	{ name: 'Sicherheitsrat', abbreviation: 'SR' },
	{ name: 'Menschenrechtsrat', abbreviation: 'MRR' },
	{ name: 'Wirtschafts- und Sozialrat', abbreviation: 'WiSo' },
	{ name: 'Weltgesundheitsversammlung', abbreviation: 'WHA' },
	{ name: 'Umweltversammlung', abbreviation: 'UNEA' },
	{ name: 'Internationale Seeschifffahrtsorganisation', abbreviation: 'IMO' },
	{ name: 'Abrüstungsausschuss', abbreviation: 'AA' }
] as const;

export const NSA_CATALOG = [
	{ name: 'Amnesty International', abbreviation: 'AI', icon: 'fire-simple' },
	{ name: 'Ärzte ohne Grenzen', abbreviation: 'MSF', icon: 'first-aid-kit' },
	{ name: 'Greenpeace', abbreviation: 'GP', icon: 'leaf' },
	{ name: 'Internationales Komitee vom Roten Kreuz', abbreviation: 'IKRK', icon: 'plus' },
	{ name: 'Human Rights Watch', abbreviation: 'HRW', icon: 'eye' },
	{ name: 'Oxfam', abbreviation: 'OXF', icon: 'hand-heart' },
	{ name: 'Weltwirtschaftsforum', abbreviation: 'WEF', icon: 'chart-line' },
	{ name: 'Reporter ohne Grenzen', abbreviation: 'RSF', icon: 'newspaper' },
	{ name: 'Transparency International', abbreviation: 'TI', icon: 'magnifying-glass' },
	{ name: 'World Wide Fund for Nature', abbreviation: 'WWF', icon: 'paw-print' },
	{ name: 'Save the Children', abbreviation: 'STC', icon: 'baby' },
	{ name: 'Internationaler Gewerkschaftsbund', abbreviation: 'IGB', icon: 'users-three' }
] as const;

export const CUSTOM_ROLE_CATALOG = [
	{ name: 'Presse', description: 'Berichtet für die Konferenzzeitung.', icon: 'newspaper' },
	{
		name: 'Internationaler Gerichtshof',
		description: 'Richter*in am Internationalen Gerichtshof.',
		icon: 'scales'
	},
	{
		name: 'Generalsekretariat',
		description: 'Unterstützt den Generalsekretär.',
		icon: 'briefcase'
	},
	{ name: 'Fotografie', description: 'Dokumentiert die Konferenz.', icon: 'camera' },
	{ name: 'Dolmetschen', description: 'Übersetzt in den Ausschüssen.', icon: 'translate' },
	{ name: 'Logistik', description: 'Sorgt für einen reibungslosen Ablauf.', icon: 'truck' }
] as const;
