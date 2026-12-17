import { getLocale } from '#lib/paraglide/runtime';
import { resolve } from '$app/paths';
import type { ResolvedPathname } from '$app/types';
import { m } from '#lib/paraglide/messages';
import type { ConfigEntry, PageEntry } from './pageRegistry';

export interface SearchUser {
	id: string;
	email: string;
	givenName: string;
	familyName: string;
	participationType: string;
}

export interface SearchDelegation {
	id: string;
	school: string | null;
	memberCount: number;
	headDelegateUserId: string | null;
}

/** A school someone in the conference has as their own, or waits with. */
export interface SearchSchool {
	id: string;
	name: string;
	city: string | null;
}

/** A seat - a nation, non-state actor or role - found by name, with whoever holds it. */
export interface SearchSeat {
	id: string;
	title: string;
	subtitle: string | null;
	holderUserId: string | null;
}

/** A committee or one of its agenda items. */
export interface SearchCommittee {
	id: string;
	title: string;
	subtitle: string | null;
	/** The committee, or the agenda item's committee: the one the committees page shows. */
	committeeId: string;
	/** Set for an agenda item: the one the committees page opens. */
	agendaItemId: string | null;
}

export interface SearchForeignUser {
	id: string;
	email: string;
	givenName: string;
	familyName: string;
}

/** Another conference the caller can switch to, with where switching from the open page leads. */
export interface SearchConference {
	id: string;
	title: string;
	startConference: Date;
	href: ResolvedPathname;
}

/** The manual's page about the page on screen; opens in a new tab. */
export interface ManualEntry {
	id: string;
	title: () => string;
	href: string;
}

export interface SearchTransaction {
	id: string;
	amount: number;
	currency: string;
	recievedAt: string | null;
}

export type ResultItem =
	| { type: 'conference'; data: SearchConference }
	| { type: 'page'; data: PageEntry }
	| { type: 'user'; data: SearchUser }
	| { type: 'delegation'; data: SearchDelegation }
	| { type: 'school'; data: SearchSchool }
	| { type: 'config'; data: ConfigEntry }
	| { type: 'foreignUser'; data: SearchForeignUser }
	| { type: 'seat'; data: SearchSeat }
	| { type: 'committee'; data: SearchCommittee }
	| { type: 'transaction'; data: SearchTransaction }
	| { type: 'manual'; data: ManualEntry };

export interface ResultLists {
	conferences: readonly SearchConference[];
	users: readonly SearchUser[];
	delegations: readonly SearchDelegation[];
	schools: readonly SearchSchool[];
	seats: readonly SearchSeat[];
	committees: readonly SearchCommittee[];
	transactions: readonly SearchTransaction[];
	pages: readonly PageEntry[];
	configs: readonly ConfigEntry[];
	foreignUsers: readonly SearchForeignUser[];
	manual: readonly ManualEntry[];
}

/**
 * Every result in one list, in the order the palette shows them and the keyboard walks them:
 * other conferences (found on the client, so they never move once shown), users, schools, delegations, seats, committees, transactions, pages, configuration, foreign users, and
 * the manual last.
 */
export function flattenResults(lists: ResultLists): ResultItem[] {
	return [
		...lists.conferences.map((data) => ({ type: 'conference' as const, data })),
		...lists.users.map((data) => ({ type: 'user' as const, data })),
		...lists.schools.map((data) => ({ type: 'school' as const, data })),
		...lists.delegations.map((data) => ({ type: 'delegation' as const, data })),
		...lists.seats.map((data) => ({ type: 'seat' as const, data })),
		...lists.committees.map((data) => ({ type: 'committee' as const, data })),
		...lists.transactions.map((data) => ({ type: 'transaction' as const, data })),
		...lists.pages.map((data) => ({ type: 'page' as const, data })),
		...lists.configs.map((data) => ({ type: 'config' as const, data })),
		...lists.foreignUsers.map((data) => ({ type: 'foreignUser' as const, data })),
		...lists.manual.map((data) => ({ type: 'manual' as const, data }))
	];
}

/** Where choosing a result leads: a user's card, a page, or the manual in a new tab. */
export type ResultTarget = { userId: string } | { href: ResolvedPathname } | { newTab: string };

// An exhaustive switch over the result types: each case is one line of branching at most.
// fallow-ignore-next-line complexity
export function resultTarget({
	item,
	conferenceId
}: {
	item: ResultItem;
	conferenceId: string;
}): ResultTarget {
	switch (item.type) {
		case 'conference':
		case 'page':
			return { href: item.data.href };
		case 'manual':
			return { newTab: item.data.href };
		case 'user':
		case 'foreignUser':
			return { userId: item.data.id };
		case 'delegation':
			// A delegation opens its head delegate's card, or the participant list without one
			if (item.data.headDelegateUserId) return { userId: item.data.headDelegateUserId };
			return {
				href: resolve('/(authenticated)/dashboard/[conferenceId]/team/participants', {
					conferenceId
				})
			};
		case 'seat':
			// A seat opens its holder's card, or the participant list when nobody holds it yet
			if (item.data.holderUserId) return { userId: item.data.holderUserId };
			return {
				href: resolve('/(authenticated)/dashboard/[conferenceId]/team/participants', {
					conferenceId
				})
			};
		case 'school':
			return {
				href: resolve('/(authenticated)/dashboard/[conferenceId]/team/schools/[schoolId]', {
					conferenceId,
					schoolId: item.data.id
				})
			};
		case 'committee':
			return {
				href: resolve(
					`/(authenticated)/dashboard/[conferenceId]/team/committees?${new URLSearchParams({
						committee: item.data.committeeId,
						...(item.data.agendaItemId ? { item: item.data.agendaItemId } : {})
					})}`,
					{ conferenceId }
				)
			};
		case 'config':
			return {
				href: resolve(
					`/(authenticated)/dashboard/[conferenceId]/team/configuration?tab=${item.data.tab}`,
					{ conferenceId }
				)
			};
		case 'transaction':
			return {
				href: resolve(
					`/(authenticated)/dashboard/[conferenceId]/team/payments?searchValue=${item.data.id}`,
					{ conferenceId }
				)
			};
	}
}

/**
 * The index an arrow key moves the selection to, clamped to the list; `undefined` when there is
 * nothing to move through or the key is not an arrow.
 */
export function steppedIndex({
	key,
	activeIndex,
	count
}: {
	key: string;
	activeIndex: number;
	count: number;
}) {
	if (count === 0) return undefined;
	if (key === 'ArrowDown') return Math.min(activeIndex + 1, count - 1);
	if (key === 'ArrowUp') return Math.max(activeIndex - 1, 0);
	return undefined;
}

/** The first role the user holds in the conference, strongest first. */
const PARTICIPATION_ORDER = [
	['teamMember', 'team'],
	['conferenceSupervisor', 'supervisor'],
	['delegationMemberships', 'delegation'],
	['singleParticipant', 'single'],
	['waitingListEntry', 'waitingList']
] as const;

export function userParticipationType(
	user: Record<(typeof PARTICIPATION_ORDER)[number][0], readonly unknown[]>
) {
	return PARTICIPATION_ORDER.find(([key]) => user[key].length > 0)?.[1] ?? 'unknown';
}

const participationTypeLabels = new Map<string, () => string>([
	['delegation', m.delegationMember],
	['single', m.singleParticipant],
	['supervisor', m.supervisor],
	['team', m.teamMember],
	['waitingList', m.waitingList]
]);

export function participationTypeLabel(type: string): string {
	return participationTypeLabels.get(type)?.() ?? type;
}

export function describeTransaction(transaction: SearchTransaction) {
	const { amount, currency } = transaction;
	if (!transaction.recievedAt) {
		return m.commandPalettePaymentNotReceived({ amount, currency });
	}
	return m.commandPalettePaymentReceived({
		amount,
		currency,
		date: new Date(transaction.recievedAt).toLocaleDateString(getLocale(), {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		})
	});
}

/** How one result reads in the list: its icon and its primary and secondary text. */
// fallow-ignore-next-line complexity
export function describeItem(item: ResultItem): {
	icon: string;
	primary: string;
	secondary?: string;
} {
	switch (item.type) {
		case 'user':
			return {
				icon: 'ph-user',
				primary: `${item.data.givenName} ${item.data.familyName}`,
				secondary: `${item.data.email} · ${participationTypeLabel(item.data.participationType)}`
			};
		case 'delegation':
			return {
				// Named "Delegation" first: a delegation found by its members' school is not that school
				icon: 'ph-user-focus',
				primary: `${m.delegation()} · ${item.data.school ?? item.data.id}`,
				secondary: `${item.data.memberCount} ${m.members()}`
			};
		case 'school':
			return {
				icon: 'ph-graduation-cap',
				primary: item.data.name,
				secondary: item.data.city ?? undefined
			};
		case 'transaction':
			return {
				icon: item.data.recievedAt ? 'ph-check-circle' : 'ph-x-circle',
				primary: item.data.id,
				secondary: describeTransaction(item.data)
			};
		case 'conference':
			return {
				icon: 'ph-flag',
				primary: item.data.title,
				secondary: item.data.startConference.toLocaleDateString(getLocale(), {
					year: 'numeric',
					month: 'long',
					day: 'numeric'
				})
			};
		case 'page':
			return { icon: item.data.icon, primary: item.data.title() };
		case 'manual':
			return { icon: 'ph-book', primary: item.data.title() };
		case 'config':
			return { icon: item.data.icon, primary: item.data.title(), secondary: item.data.section() };
		case 'seat':
			return {
				icon: 'ph-chair',
				primary: item.data.title,
				secondary: item.data.subtitle ?? undefined
			};
		case 'committee':
			return {
				icon: 'ph-lectern',
				primary: item.data.title,
				secondary: item.data.subtitle ?? undefined
			};
		case 'foreignUser':
			return {
				icon: 'ph-user-minus',
				primary: `${item.data.givenName} ${item.data.familyName}`,
				secondary: item.data.email
			};
	}
}

/** The note under the results: too short a term, or nothing found for a long enough one. */
export function searchHint({
	searchTerm,
	resultCount,
	searchLoading
}: {
	searchTerm: string;
	resultCount: number;
	searchLoading: boolean;
}) {
	if (searchTerm.length === 1) return m.commandPaletteMinChars();
	if (resultCount === 0 && searchTerm.length >= 2 && !searchLoading) {
		return m.commandPaletteNoResults();
	}
	return undefined;
}
