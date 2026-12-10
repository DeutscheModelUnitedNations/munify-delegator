import {
	getLinksForUserType,
	type ConferenceState,
	type DashboardLink,
	type DashboardLinkContext
} from './dashboardLinks';

/**
 * The side navigation of participants and supervisors: the dashboard's quick links
 * (`dashboardLinks`) as a menu, in every stage of the conference.
 *
 * The quick links themselves only show while a part is being prepared (roles released, the
 * conference in preparation or running, the caller seated or, for supervisors, a student seated).
 * Their rules assume that, so before and after it the menu offers only the links that need no
 * role: `early` (registration, selection, rejected) and `post` (the conference is over).
 */
export type ParticipantNavPhase = 'early' | 'prepared' | 'post';

export function participantNavPhase({
	conferenceState,
	assignmentReleased,
	seated
}: {
	conferenceState: ConferenceState;
	assignmentReleased: boolean;
	/** The caller holds a role; a supervisor: one of their students does. */
	seated: boolean;
}): ParticipantNavPhase {
	if (conferenceState === 'POST') return 'post';
	const preparing = conferenceState === 'PREPARATION' || conferenceState === 'ACTIVE';
	return preparing && assignmentReleased && seated ? 'prepared' : 'early';
}

/** Before a role: talking to the team, the seats, the schedule, the external guide. */
const EARLY_LINKS: readonly string[] = ['messages', 'seats', 'calendar', 'preparation'];
/** After the conference: the chats, the papers and the schedule stay of interest. */
const POST_LINKS: readonly string[] = ['messages', 'paperHub', 'calendar'];

export type ParticipantNavGroup = 'todo' | 'conference';

/** Each group lists its links in this order; what something asks of the caller first. */
const GROUP_ORDER: Record<ParticipantNavGroup, readonly string[]> = {
	todo: ['committeeAssignment', 'payment', 'postalRegistration'],
	conference: [
		'messages',
		'calendar',
		'preparation',
		'paperHub',
		'seats',
		'registrationMode',
		'paperInbox'
	]
};

export interface ParticipantNavSection {
	group: ParticipantNavGroup;
	links: DashboardLink[];
}

/**
 * The quick links' context as the menu sees it in `phase`: the guide inside the app opens with the
 * roles, so before them only the external one counts. Both choosing the links and building their
 * targets go through it, so an entry never leads somewhere else than it was chosen for.
 */
export function participantNavContext({
	phase,
	ctx
}: {
	phase: ParticipantNavPhase;
	ctx: DashboardLinkContext;
}): DashboardLinkContext {
	return phase === 'early' ? { ...ctx, guideOpen: false } : ctx;
}

function visibleLinks({
	phase,
	ctx
}: {
	phase: ParticipantNavPhase;
	ctx: DashboardLinkContext;
}): DashboardLink[] {
	const links = getLinksForUserType({ userType: ctx.userType, ctx });
	if (phase === 'prepared') return links;
	if (phase === 'post') return links.filter((link) => POST_LINKS.includes(link.id));
	// Messages start with the registration, as on the dashboard
	return links.filter(
		(link) =>
			EARLY_LINKS.includes(link.id) && !(link.id === 'messages' && ctx.conferenceState === 'PRE')
	);
}

/**
 * The menu's groups with the links the caller gets now; empty groups are left out. Build the
 * links' targets from `participantNavContext` too.
 */
export function participantNavSections({
	phase,
	ctx
}: {
	phase: ParticipantNavPhase;
	ctx: DashboardLinkContext;
}): ParticipantNavSection[] {
	const links = visibleLinks({ phase, ctx: participantNavContext({ phase, ctx }) });
	const groups: ParticipantNavGroup[] = ['todo', 'conference'];
	return groups
		.map((group) => ({
			group,
			links: GROUP_ORDER[group].flatMap((id) => links.filter((link) => link.id === id))
		}))
		.filter((section) => section.links.length > 0);
}
