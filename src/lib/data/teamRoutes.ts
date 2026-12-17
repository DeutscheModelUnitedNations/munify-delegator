import { m } from '#lib/paraglide/messages';
import type { TeamroleEnum } from '#lib/api/rumbleClient/client';
import { PAGE_SKELETON, type SkeletonLayout } from '#lib/components/navigation/skeletonShapes';
import { TEAM_SKELETONS, teamSubpageSkeleton } from '#lib/data/teamSkeletons';
import { hasAnyRole, isOnTeam, type TeamAccess } from '#lib/helpers/teamAccess';
import {
	CONFERENCE_CONTENT_ROLES,
	GUIDE_ROLES,
	PARTICIPANT_CARE_ROLES,
	PROJECT_MANAGEMENT_ROLES,
	SEAT_PLANNING_ROLES,
	TEAM_ADMIN_ROLES
} from '#lib/helpers/teamRoles';

/**
 * Every page of a conference's team area, once. The conference's side navigation (after its
 * overview), the command palette and the route guard are all read from this list, so a page cannot be in one and
 * missing from another, and who may open it is stated in one place (and is the same answer
 * everywhere).
 *
 * Paths are relative to `/dashboard/[conferenceId]/`. The guard in `team/+layout.ts` finds the
 * entry owning the requested path; a path no entry owns needs any team role.
 */

/** The sections of the navigation, in the order they appear. */
const TEAM_ROUTE_GROUPS = ['main', 'workflows', 'info', 'maintenance'] as const;
export type TeamRouteGroup = (typeof TEAM_ROUTE_GROUPS)[number];

export const teamRouteGroupTitle: Record<TeamRouteGroup, () => string> = {
	main: () => m.team(),
	workflows: () => m.navWorkflows(),
	info: () => m.navInfo(),
	maintenance: () => m.navMaintenance()
};

export interface TeamRoute {
	id: string;
	/** Where it links to, relative to the conference's dashboard */
	path: string;
	/** Further paths this entry owns, for the guard and for highlighting the open entry */
	owns?: readonly string[];
	title: () => string;
	description?: () => string;
	/** Phosphor name, with the `ph-` prefix */
	icon: string;
	group: TeamRouteGroup;
	/** Command palette category and search words */
	category: 'management' | 'tables' | 'workflows' | 'communication' | 'maintenance';
	keywords: readonly string[];
	/** Team roles that may open it. Absent: any team role. System admins always may. */
	roles?: readonly TeamroleEnum[];
	/** Needs more than roles, such as the paper hub, which participants use too */
	extraAccess?: (access: TeamAccess & { canSeePaperHub?: boolean }) => boolean;
	/** What the page looks like, for the skeleton shown while it loads (`#lib/data/teamSkeletons`) */
	skeleton: SkeletonLayout;
}

const teamPath = (page: string) => `team/${page}`;

export const teamRoutes: readonly TeamRoute[] = [
	{
		id: 'stats',
		skeleton: TEAM_SKELETONS.stats,
		path: teamPath('stats'),
		title: () => m.adminStats(),
		icon: 'ph-chart-pie',
		group: 'main',
		category: 'management',
		keywords: ['statistik', 'statistics', 'übersicht', 'overview', 'zahlen', 'numbers']
	},
	{
		id: 'settings',
		skeleton: TEAM_SKELETONS.settings,
		path: teamPath('configuration'),
		title: () => m.settings(),
		description: () => m.manageConference(),
		icon: 'ph-gear-six',
		group: 'main',
		category: 'management',
		keywords: [
			'einstellungen',
			'settings',
			'konfiguration',
			'configuration',
			'konferenz',
			'conference'
		],
		// Everyone who can change something in there: the settings (project management) and the
		// content (+ participant care, content lead).
		roles: CONFERENCE_CONTENT_ROLES
	},
	{
		id: 'seats',
		skeleton: TEAM_SKELETONS.seats,
		path: teamPath('seats'),
		title: () => m.seats(),
		icon: 'ph-chair',
		group: 'main',
		category: 'management',
		keywords: ['plätze', 'seats', 'gremien', 'committees', 'nationen', 'nations'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'participants',
		skeleton: TEAM_SKELETONS.participants,
		path: teamPath('participants'),
		owns: [teamPath('user')],
		title: () => m.adminUsers(),
		icon: 'ph-users',
		group: 'main',
		category: 'tables',
		keywords: ['teilnehmende', 'participants', 'nutzer', 'users', 'personen'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'waitingList',
		skeleton: TEAM_SKELETONS.waitingList,
		path: teamPath('waiting-list'),
		title: () => m.waitingList(),
		icon: 'ph-clock-user',
		group: 'main',
		category: 'tables',
		keywords: ['warteliste', 'waiting list', 'nachrücker', 'wartend'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'schools',
		skeleton: TEAM_SKELETONS.schools,
		path: teamPath('schools'),
		title: () => m.schools(),
		icon: 'ph-graduation-cap',
		group: 'main',
		category: 'tables',
		keywords: [
			'schulen',
			'schools',
			'schule',
			'school',
			'institution',
			'zusammenführen',
			'merge',
			'aufräumen',
			'cleanup'
		],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'members',
		skeleton: TEAM_SKELETONS.members,
		path: teamPath('members'),
		owns: [teamPath('invitations')],
		title: () => m.teamManagement(),
		description: () => m.teamCoordinationDescription(),
		icon: 'ph-users',
		group: 'main',
		category: 'management',
		keywords: ['team', 'verwaltung', 'management', 'mitglieder', 'members'],
		roles: TEAM_ADMIN_ROLES
	},
	{
		// The paper hub is shared with participants and supervisors, so it stays at its own path
		// and has its own rule on top of the team roles.
		id: 'paperHub',
		skeleton: TEAM_SKELETONS.paperHub,
		path: 'paperhub',
		title: () => m.paperHub(),
		description: () => m.reviewPapers(),
		icon: 'ph-files',
		group: 'main',
		category: 'management',
		keywords: ['paper', 'papiere', 'resolution', 'resolutionen', 'review'],
		extraAccess: (access) => !!access.canSeePaperHub
	},
	{
		id: 'seatPlanning',
		skeleton: TEAM_SKELETONS.seatPlanning,
		path: teamPath('seat-planning'),
		title: () => m.seatPlanning(),
		description: () => m.seatPlanningDescription(),
		icon: 'ph-table',
		group: 'workflows',
		category: 'management',
		keywords: ['sitzplanung', 'seat planning', 'sitzverteilung', 'matrix', 'gremien', 'staaten'],
		roles: SEAT_PLANNING_ROLES
	},
	{
		id: 'committees',
		skeleton: TEAM_SKELETONS.committees,
		path: teamPath('committees'),
		title: () => m.committeesAndAgendaItems(),
		description: () => m.committeesPageDescription(),
		icon: 'ph-lectern',
		group: 'workflows',
		category: 'management',
		keywords: [
			'gremien',
			'committees',
			'themen',
			'tagesordnungspunkte',
			'agenda items',
			'diskussionspunkte'
		],
		// Project management and the content lead edit them, participant care reads along
		roles: CONFERENCE_CONTENT_ROLES
	},
	{
		id: 'assignment',
		// the sighting's; every tab has its own (`teamSkeletonForPath`)
		skeleton: TEAM_SKELETONS.assignment,
		// The assignment has no page of its own; the sighting is where the work starts.
		path: teamPath('assignment/sighting'),
		owns: [teamPath('assignment')],
		title: () => m.adminAssignment(),
		icon: 'ph-shuffle',
		group: 'workflows',
		category: 'workflows',
		keywords: ['zuweisung', 'assignment', 'zuteilen', 'verteilen', 'assign'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'checkIn',
		skeleton: TEAM_SKELETONS.checkIn,
		path: teamPath('check-in'),
		title: () => m.onSiteCheckIn(),
		icon: 'ph-identification-badge',
		group: 'workflows',
		category: 'workflows',
		keywords: ['anmeldung', 'check-in', 'namensschild', 'nametag', 'einlass', 'tische'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'postalRegistration',
		skeleton: TEAM_SKELETONS.postalRegistration,
		path: teamPath('postal-registration'),
		title: () => m.postalRegistration(),
		icon: 'ph-envelope',
		group: 'workflows',
		category: 'workflows',
		keywords: ['postalische anmeldung', 'postal registration', 'brief', 'post', 'dokumente'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'payments',
		skeleton: TEAM_SKELETONS.payments,
		path: teamPath('payments'),
		title: () => m.payment(),
		icon: 'ph-money-wavy',
		group: 'workflows',
		category: 'workflows',
		keywords: ['zahlung', 'payment', 'geld', 'money', 'überweisung', 'transfer', 'bezahlung'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'attendance',
		skeleton: TEAM_SKELETONS.attendance,
		path: teamPath('attendance'),
		title: () => m.attendanceScanner(),
		description: () => m.attendanceScannerDescription(),
		icon: 'ph-barcode',
		group: 'workflows',
		category: 'workflows',
		keywords: [
			'anwesenheit',
			'attendance',
			'scanner',
			'scan',
			'badge',
			'barcode',
			'zugang',
			'access',
			'einlass',
			'check-in',
			'zugangskontrolle',
			'ausweis'
		]
	},
	{
		id: 'announcement',
		skeleton: TEAM_SKELETONS.announcement,
		path: teamPath('announcement'),
		title: () => m.announcementSectionTitle(),
		icon: 'ph-megaphone',
		group: 'info',
		category: 'communication',
		keywords: ['ankündigungen', 'announcements', 'nachrichten', 'messages', 'mitteilungen'],
		roles: CONFERENCE_CONTENT_ROLES
	},
	{
		id: 'guide',
		skeleton: TEAM_SKELETONS.guide,
		path: teamPath('guide'),
		owns: [teamPath('guide/page')],
		title: () => m.guideTeamPages(),
		description: () => m.guideTeamPagesDescription(),
		icon: 'ph-book-open-text',
		group: 'info',
		category: 'communication',
		keywords: [
			'leitfaden',
			'guide',
			'vorbereitung',
			'preparation',
			'seiten',
			'pages',
			'wiki',
			'gremientext',
			'navigation',
			'sidebar',
			'gliederung',
			'sichtbarkeit',
			'gremien'
		],
		roles: GUIDE_ROLES
	},
	{
		id: 'messages',
		skeleton: TEAM_SKELETONS.messages,
		path: teamPath('messages'),
		title: () => m.chatMessages(),
		description: () => m.chatTeamPageDescription(),
		icon: 'ph-chats-circle',
		group: 'info',
		category: 'communication',
		keywords: [
			'nachrichten',
			'messages',
			'chat',
			'chats',
			'postfach',
			'inbox',
			'meldungen',
			'reports'
		]
		// Any team role: the page shows the inboxes the caller answers, which follow committee
		// functions as much as team roles.
	},
	{
		id: 'calendar',
		skeleton: TEAM_SKELETONS.calendar,
		path: teamPath('calendar'),
		title: () => m.calendar(),
		icon: 'ph-calendar-dots',
		group: 'info',
		category: 'communication',
		keywords: ['kalender', 'calendar', 'zeitplan', 'schedule', 'termine', 'events'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'survey',
		skeleton: TEAM_SKELETONS.survey,
		path: teamPath('survey'),
		title: () => m.survey(),
		icon: 'ph-chart-pie',
		group: 'info',
		category: 'communication',
		keywords: ['umfrage', 'survey', 'abstimmung', 'poll', 'fragebogen'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'emails',
		skeleton: TEAM_SKELETONS.emails,
		path: teamPath('emails'),
		title: () => m.emailSettingsTab(),
		icon: 'ph-envelope',
		group: 'info',
		category: 'communication',
		keywords: [
			'e-mails',
			'emails',
			'mails',
			'automatisch',
			'automatic',
			'benachrichtigung',
			'benachrichtigungen',
			'notification',
			'versand',
			'sending',
			'protokoll',
			'log',
			'fußzeile',
			'footer'
		],
		// the switches, texts and pace of the automatic mails (`canManageEmails`)
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'plausibility',
		skeleton: TEAM_SKELETONS.plausibility,
		path: teamPath('plausibility'),
		title: () => m.adminPlausibility(),
		icon: 'ph-shield-check',
		group: 'maintenance',
		category: 'maintenance',
		keywords: ['plausibilität', 'plausibility', 'prüfung', 'check', 'validierung'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'helper',
		skeleton: TEAM_SKELETONS.helper,
		path: teamPath('helper'),
		title: () => m.helper(),
		icon: 'ph-gear-fine',
		group: 'maintenance',
		category: 'maintenance',
		keywords: ['helfer', 'helper', 'werkzeuge', 'tools', 'hilfsmittel'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'import',
		skeleton: TEAM_SKELETONS.import,
		path: teamPath('import'),
		title: () => m.import(),
		icon: 'ph-file-arrow-up',
		group: 'maintenance',
		category: 'maintenance',
		keywords: ['import', 'importieren', 'daten', 'data', 'hochladen', 'upload'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'downloads',
		skeleton: TEAM_SKELETONS.downloads,
		path: teamPath('downloads'),
		title: () => m.downloads(),
		icon: 'ph-download-simple',
		group: 'maintenance',
		category: 'maintenance',
		keywords: ['downloads', 'herunterladen', 'export', 'exportieren'],
		roles: PARTICIPANT_CARE_ROLES
	},
	{
		id: 'aiLog',
		skeleton: TEAM_SKELETONS.aiLog,
		path: teamPath('ai-log'),
		title: () => m.aiLog(),
		description: () => m.aiLogDescription(),
		icon: 'ph-robot',
		group: 'maintenance',
		category: 'management',
		keywords: [
			'ki',
			'ai',
			'mcp',
			'claude',
			'chatgpt',
			'assistent',
			'assistant',
			'protokoll',
			'log',
			'zugang',
			'access'
		],
		roles: PROJECT_MANAGEMENT_ROLES
	}
];

/**
 * The participants' views of what the team's pages edit, which those pages link to: a participant
 * page, relative to the conference's dashboard, per team page. The team reads the participants'
 * schedule whatever the conference's calendar switch says.
 */
export const participantViewOf = {
	seats: 'seats',
	calendar: 'calendar',
	guide: 'guide'
} as const satisfies Partial<Record<string, string>>;

/** Whether the caller may open one page */
export function mayOpenTeamRoute({
	route,
	access
}: {
	route: TeamRoute;
	access: TeamAccess & { canSeePaperHub?: boolean };
}): boolean {
	if (access.isAdmin) return true;
	if (route.extraAccess) return route.extraAccess(access);
	if (route.roles) return hasAnyRole({ access, roles: route.roles });
	return isOnTeam(access);
}

/** The pages the caller may open, in navigation order */
export function teamRoutesFor(access: TeamAccess & { canSeePaperHub?: boolean }): TeamRoute[] {
	return teamRoutes.filter((route) => mayOpenTeamRoute({ route, access }));
}

/** The visible pages grouped into the navigation's sections, empty sections left out */
export function groupedTeamRoutes(
	access: TeamAccess & { canSeePaperHub?: boolean }
): { group: TeamRouteGroup; routes: TeamRoute[] }[] {
	const visible = teamRoutesFor(access);
	return TEAM_ROUTE_GROUPS.map((group) => ({
		group,
		routes: visible.filter((route) => route.group === group)
	})).filter((section) => section.routes.length > 0);
}

/**
 * A URL's path relative to the conference's dashboard: `team/stats` for
 * `/dashboard/<id>/team/stats`, and for `/en/dashboard/<id>/team/stats` too - Paraglide keeps the
 * locale prefix on `page.url`, which a plain `replace` of the dashboard prefix left in front.
 * An empty string for the dashboard itself, and for a path of another conference.
 */
export function teamRelativePath({
	pathname,
	conferenceId
}: {
	pathname: string;
	conferenceId: string;
}): string {
	const base = `/dashboard/${conferenceId}`;
	const start = pathname.indexOf(base);
	if (start === -1) return '';
	const rest = pathname.slice(start + base.length);
	if (rest !== '' && !rest.startsWith('/')) return '';
	return rest.replace(/^\/+|\/+$/g, '');
}

/**
 * The entry owning a path (`pathname` relative to `/dashboard/[conferenceId]/`, so `team/stats`
 * or `team/user/abc`). The most specific match wins; `undefined` for a path no entry owns.
 */
export function teamRouteForPath(relativePath: string): TeamRoute | undefined {
	const normalized = relativePath.replace(/^\/+|\/+$/g, '');
	let best: { route: TeamRoute; length: number } | undefined;
	for (const route of teamRoutes) {
		for (const owned of [route.path, ...(route.owns ?? [])]) {
			const matches = normalized === owned || normalized.startsWith(`${owned}/`);
			if (matches && (!best || owned.length > best.length)) best = { route, length: owned.length };
		}
	}
	return best?.route;
}

/**
 * What a conference's page is called in the browser tab, for a path relative to its dashboard: the
 * overview, else the owning team page's title; `undefined` for a page no entry owns. The conference
 * layout sets it on every navigation, so a page without a `<title>` of its own no longer keeps the
 * one of the page before it. Pages with their own still override it.
 */
export function conferencePageTitle(relativePath: string): string | undefined {
	if (relativePath === '') return m.overview();
	return teamRouteForPath(relativePath)?.title();
}

/**
 * The skeleton for a path relative to the conference's dashboard: the page's own where it has one
 * (a detail page, an assignment tab), else its entry's, else the generic one.
 */
export function teamSkeletonForPath(relativePath: string): SkeletonLayout {
	const normalized = relativePath.replace(/^\/+|\/+$/g, '');
	return teamSubpageSkeleton(normalized) ?? teamRouteForPath(normalized)?.skeleton ?? PAGE_SKELETON;
}

/**
 * Team pages about one row of their conference (a school, a survey, …) and the page they lead to
 * in another conference, where that row does not exist. `''` is the conference's overview.
 * `teamRoutes.test.ts` fails for a parameter folder under `team/` missing here.
 */
const TEAM_DETAIL_PAGES: readonly { prefix: string; parent: string }[] = [
	{ prefix: 'team/schools/', parent: 'team/schools' },
	{ prefix: 'team/survey/', parent: 'team/survey' },
	{ prefix: 'team/guide/page/', parent: 'team/guide' },
	{ prefix: 'team/user/', parent: '' }
];

/**
 * Where switching to another conference leads, relative to its dashboard: the same team page
 * when the caller may open it there (a detail page's list instead of the detail page), else the
 * overview (`''`). Pages outside the team area always lead to the overview.
 */
export function pathInOtherConference({
	relativePath,
	access
}: {
	/** The open page, relative to its conference's dashboard (`teamRelativePath`) */
	relativePath: string;
	/** The caller's team access in the target conference */
	access: TeamAccess;
}): string {
	const normalized = relativePath.replace(/^\/+|\/+$/g, '');
	if (!normalized.startsWith('team/')) return '';
	const detail = TEAM_DETAIL_PAGES.find(({ prefix }) => normalized.startsWith(prefix));
	const target = detail ? detail.parent : normalized;
	if (target === '' || !isOnTeam(access)) return '';
	const route = teamRouteForPath(target);
	return !route || mayOpenTeamRoute({ route, access }) ? target : '';
}

/**
 * Where switching to `targetId` leads from the open page, relative to the app's root:
 * `pathInOtherConference` with the caller's roles in that conference.
 */
export function conferenceSwitchPath({
	targetId,
	relativePath,
	teamRoles,
	isAdmin
}: {
	targetId: string;
	/** The open page, relative to its conference's dashboard (`teamRelativePath`) */
	relativePath: string;
	/** The caller's team roles in every conference */
	teamRoles: readonly { conferenceId: string; role: TeamroleEnum }[];
	isAdmin: boolean;
}): `dashboard/${string}` {
	const roles = teamRoles.filter((row) => row.conferenceId === targetId).map((row) => row.role);
	const path = pathInOtherConference({ relativePath, access: { isAdmin, roles } });
	return path ? `dashboard/${targetId}/${path}` : `dashboard/${targetId}`;
}
