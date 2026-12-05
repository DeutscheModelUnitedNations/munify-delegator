import { resolve } from '$app/paths';
import type { AdministrativeStatus } from '#lib/helpers/administrativeStatus';
import type { ResolvedPathname } from '$app/types';
import type { Component } from 'svelte';
import { m } from '#lib/paraglide/messages';
import MessagesLinkInfo from '#lib/components/chat/MessagesLinkInfo.svelte';
import generatePaperInboxLinkWithParams from '#lib/helpers/paperInboxLink';

export type UserType = 'delegation' | 'singleParticipant' | 'supervisor';

export type ConferenceState =
	'PRE' | 'PARTICIPANT_REGISTRATION' | 'PREPARATION' | 'ACTIVE' | 'POST';

export interface DashboardLinkContext {
	conferenceId: string;
	userType: UserType;
	conferenceState?: ConferenceState;
	isHeadDelegate?: boolean;
	unlockPayments?: boolean;
	unlockPostals?: boolean;
	linkToPreparationGuide?: string | null;
	/** Whether the guide inside the app is open to the caller: published, roles released. */
	guideOpen?: boolean;
	isOpenPaperSubmission?: boolean;
	showCalendar?: boolean;
	linkToPaperInbox?: string | null;
	hasNationAssigned?: boolean;
	membersLackCommittees?: boolean;
	paymentStatus?: AdministrativeStatus;
	postalRegistrationStatus?: AdministrativeStatus;
	/** Whether the caller owes paperwork of their own (`owesOwnFormalities`); left out, they do. */
	owesOwnFormalities?: boolean;
	user?: { sub: string; email: string };
}

/** Where a dashboard link points: a route of this app, or a URL outside it. */
export type DashboardHref = ResolvedPathname | { externalUrl: string };

export interface DashboardLink {
	id: string;
	icon: string;
	getTitle: () => string;
	getDescription: () => string;
	getHref: (ctx: DashboardLinkContext) => DashboardHref;
	external?: boolean;
	/** Live details shown on the card, given the conference they are for */
	info?: Component<{ conferenceId: string }>;
	showFor: UserType[];
	isVisible: (ctx: DashboardLinkContext) => boolean;
	isDisabled: (ctx: DashboardLinkContext) => boolean;
	getBadge?: (
		ctx: DashboardLinkContext
	) => { value: string | number; type: 'info' | 'warning' | 'success' | 'error' } | undefined;
	isImportant?: (ctx: DashboardLinkContext) => boolean;
}

const dashboardLinks: DashboardLink[] = [
	{
		id: 'committeeAssignment',
		icon: 'arrows-split',
		getTitle: () => m.committeeAssignment(),
		getDescription: () => m.committeeAssignmentLinkDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/committee-assignment', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation'],
		isVisible: (ctx) =>
			!!ctx.isHeadDelegate && !!ctx.hasNationAssigned && !!ctx.membersLackCommittees,
		isDisabled: () => false,
		// Only shown while members still lack a committee, so it always has something left to do.
		getBadge: () => ({ value: '!', type: 'warning' }),
		isImportant: () => true
	},
	{
		id: 'registrationMode',
		icon: 'identification-badge',
		getTitle: () => m.registrationMode(),
		getDescription: () => m.registrationModeLinkDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/registration-mode', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation', 'singleParticipant', 'supervisor'],
		// Already in preparation, so everybody can try it on their phone before they arrive.
		isVisible: (ctx) => ctx.conferenceState === 'PREPARATION' || ctx.conferenceState === 'ACTIVE',
		isDisabled: () => false
	},
	{
		id: 'payment',
		icon: 'hand-coins',
		getTitle: () => m.payment(),
		getDescription: () => m.paymentLinkDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/payment', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation', 'singleParticipant', 'supervisor'],
		isVisible: (ctx) => ctx.paymentStatus !== 'DONE',
		isDisabled: (ctx) => !ctx.unlockPayments,
		getBadge: (ctx) => (!ctx.unlockPayments ? undefined : { value: '!', type: 'warning' }),
		isImportant: () => true
	},
	{
		id: 'documents',
		icon: 'signature',
		getTitle: () => m.documentsTitle(),
		getDescription: () => m.documentsLinkDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/documents', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation', 'singleParticipant', 'supervisor'],
		// signed in the app; who has nothing to sign of their own is told so on the page
		isVisible: (ctx) => ctx.owesOwnFormalities !== false,
		isDisabled: (ctx) => !ctx.unlockPostals,
		isImportant: () => true
	},
	{
		id: 'postalRegistration',
		icon: 'envelope-simple',
		getTitle: () => m.postalRegistration(),
		getDescription: () => m.postalRegistrationLinkDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/postal-registration', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation', 'singleParticipant', 'supervisor'],
		// Supervisors also say there when their students' documents went
		isVisible: (ctx) =>
			ctx.userType === 'supervisor' ||
			(ctx.owesOwnFormalities !== false && ctx.postalRegistrationStatus !== 'DONE'),
		isDisabled: (ctx) => !ctx.unlockPostals,
		getBadge: (ctx) => (!ctx.unlockPostals ? undefined : { value: '!', type: 'warning' }),
		isImportant: () => true
	},
	{
		id: 'messages',
		icon: 'chats-circle',
		getTitle: () => m.chatMessages(),
		getDescription: () => m.chatLinkDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/messages', {
				conferenceId: ctx.conferenceId
			}),
		info: MessagesLinkInfo,
		// Supervisors take no part in the chats; everybody else reaches the team at any time
		showFor: ['delegation', 'singleParticipant'],
		isVisible: () => true,
		isDisabled: () => false
	},
	{
		id: 'preparation',
		icon: 'book-bookmark',
		getTitle: () => m.preparation(),
		getDescription: () => m.preparationDescription(),
		// the guide inside the app once it is open, the old external guide until then
		getHref: (ctx) =>
			ctx.guideOpen
				? resolve('/(authenticated)/dashboard/[conferenceId]/guide', {
						conferenceId: ctx.conferenceId
					})
				: { externalUrl: ctx.linkToPreparationGuide ?? '' },
		showFor: ['delegation', 'singleParticipant', 'supervisor'],
		isVisible: (ctx) => !!ctx.guideOpen || !!ctx.linkToPreparationGuide,
		isDisabled: () => false
	},
	{
		id: 'paperHub',
		icon: 'files',
		getTitle: () => m.paperHub(),
		getDescription: () => m.paperHubDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/paperhub', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation', 'supervisor', 'singleParticipant'],
		isVisible: (ctx) => !!ctx.isOpenPaperSubmission,
		isDisabled: () => false
	},
	{
		id: 'paperInbox',
		icon: 'file-plus',
		getTitle: () => m.paperInbox(),
		getDescription: () => m.paperInboxDescription(),
		getHref: (ctx) => ({
			externalUrl:
				ctx.user && ctx.linkToPaperInbox
					? generatePaperInboxLinkWithParams({ baseLink: ctx.linkToPaperInbox, user: ctx.user })
					: ''
		}),
		external: true,
		showFor: ['delegation', 'singleParticipant'],
		isVisible: (ctx) => !!ctx.linkToPaperInbox && !!ctx.user,
		isDisabled: () => false
	},
	{
		id: 'seats',
		icon: 'chair',
		getTitle: () => m.conferenceSeats(),
		getDescription: () => m.seatsLinkDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/seats', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation', 'singleParticipant', 'supervisor'],
		// The seats are known - and of interest to everyone deciding where to apply - from the
		// moment registration opens
		isVisible: (ctx) => !!ctx.conferenceState && ctx.conferenceState !== 'PRE',
		isDisabled: () => false
	},
	{
		id: 'calendar',
		icon: 'calendar-dots',
		getTitle: () => m.calendarSectionTitle(),
		getDescription: () => m.calendarSectionDescription(),
		getHref: (ctx) =>
			resolve('/(authenticated)/dashboard/[conferenceId]/calendar', {
				conferenceId: ctx.conferenceId
			}),
		showFor: ['delegation', 'singleParticipant', 'supervisor'],
		// Shown once the team has switched the schedule on
		isVisible: (ctx) => !!ctx.showCalendar,
		isDisabled: () => false
	}
];

export function getLinksForUserType({
	userType,
	ctx
}: {
	userType: UserType;
	ctx: DashboardLinkContext;
}): DashboardLink[] {
	return dashboardLinks.filter((link) => link.showFor.includes(userType) && link.isVisible(ctx));
}
