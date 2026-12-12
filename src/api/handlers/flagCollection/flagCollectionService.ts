import { db, type Transaction } from '#api/db/db';
import {
	compareFlagsByProgress,
	nationPieces,
	nsaPieces,
	progressOf,
	type FlagModelPaper,
	type FlagPiece,
	type NationAgendaItem
} from './flagModel';

export type { FlagPiece } from './flagModel';

export interface FlagProgress {
	id: string;
	type: 'NATION' | 'NSA';
	alpha2Code: string | null;
	alpha3Code: string | null;
	name: string;
	abbreviation: string | null;
	icon: string | null;
	totalPieces: number;
	foundPieces: number;
	unlockedPieces: number;
	pieces: FlagPiece[];
	isComplete: boolean;
}

export interface FlagCollectionStats {
	totalFlags: number;
	completedFlags: number;
	totalPieces: number;
	foundPieces: number;
	unlockedPieces: number;
}

export interface FlagCollectionData {
	flags: FlagProgress[];
	stats: FlagCollectionStats;
}

/** The client translates alpha3 codes, so the raw code doubles as the name here. */
function getNationName(alpha3Code: string): string {
	return alpha3Code;
}

/**
 * Everything the flags are built from: whether the conference's assignment is released, its committees with their nations and agenda
 * items, its non-state actors, which role each delegation holds, and the papers with when they
 * were first reviewed. With `roleId`, only what one role's flag needs.
 */
async function fetchFlagSources({
	executor,
	conferenceId,
	roleId
}: {
	executor: typeof db | Transaction;
	conferenceId: string;
	roleId?: string;
}) {
	const [conference, committees, nsas, delegations, papers] = await Promise.all([
		executor.query.conference.findFirst({
			where: { id: conferenceId },
			columns: { assignmentReleased: true }
		}),
		executor.query.committee.findMany({
			where: { conferenceId, ...(roleId ? { roles: { id: roleId } } : {}) },
			with: { roles: { with: { nation: true } }, agendaItems: true }
		}),
		executor.query.conferenceRole.findMany({
			where: { conferenceId, kind: 'NON_STATE_ACTOR', ...(roleId ? { id: roleId } : {}) }
		}),
		executor.query.delegation.findMany({
			where: { conferenceId, ...(roleId ? { assignedRoleId: roleId } : {}) },
			columns: { id: true },
			with: { assignedRole: { columns: { id: true, kind: true, nationAlpha3Code: true } } }
		}),
		executor.query.paper.findMany({
			where: {
				conference: { id: conferenceId },
				...(roleId ? { delegation: { assignedRoleId: roleId } } : {})
			},
			columns: { id: true, delegationId: true, agendaItemId: true, type: true, status: true },
			with: {
				versions: {
					columns: { id: true },
					with: {
						// a review without feedback finds no piece (`flagModel.ts`)
						reviews: {
							columns: { createdAt: true },
							where: {
								OR: [{ statusAfter: { isNull: true } }, { statusAfter: { ne: 'NOT_REVIEWED' } }]
							},
							orderBy: { createdAt: 'asc' },
							limit: 1
						}
					}
				}
			}
		})
	]);
	return { conference, committees, nsas, delegations, papers };
}

type FlagSources = Awaited<ReturnType<typeof fetchFlagSources>>;

/** When the paper's first review giving feedback was written, over all its versions. */
function firstReviewedAt(paper: FlagSources['papers'][number]) {
	const times = paper.versions.flatMap((version) =>
		version.reviews.map((review) => review.createdAt.getTime())
	);
	return times.length > 0 ? new Date(Math.min(...times)) : null;
}

/** Each role's papers, in the shape the model takes. */
function papersByRole({ papers, delegations }: FlagSources) {
	const roleOfDelegation = new Map(
		delegations.map((delegation) => [delegation.id, delegation.assignedRole?.id])
	);
	const byRole = new Map<string, FlagModelPaper[]>();
	for (const paper of papers) {
		const roleId = roleOfDelegation.get(paper.delegationId);
		if (!roleId) continue;
		const list = byRole.get(roleId) ?? [];
		list.push({
			id: paper.id,
			type: paper.type,
			status: paper.status,
			agendaItemId: paper.agendaItemId,
			firstReviewedAt: firstReviewedAt(paper)
		});
		byRole.set(roleId, list);
	}
	return byRole;
}

type Nation = { alpha2Code: string; alpha3Code: string };

/** A nation gets one piece per agenda item of every committee it sits in. */
function nationsWithAgendaItems(committees: FlagSources['committees']) {
	const nations = new Map<
		string,
		{ roleId: string; nation: Nation; agendaItems: NationAgendaItem[] }
	>();
	for (const committee of committees) {
		const items = committee.agendaItems.map((agendaItem) => ({
			agendaItemId: agendaItem.id,
			agendaItemTitle: agendaItem.title,
			committeeAbbreviation: committee.abbreviation
		}));
		for (const role of committee.roles) {
			if (!role.nation) continue;
			const existing = nations.get(role.nation.alpha3Code) ?? {
				roleId: role.id,
				nation: role.nation,
				agendaItems: []
			};
			existing.agendaItems.push(...items);
			nations.set(role.nation.alpha3Code, existing);
		}
	}
	return nations;
}

function nationFlagsOf({
	committees,
	papers,
	held
}: {
	committees: FlagSources['committees'];
	papers: Map<string, FlagModelPaper[]>;
	held: Set<string>;
}): FlagProgress[] {
	return [...nationsWithAgendaItems(committees).values()]
		.filter(({ roleId, agendaItems }) => held.has(roleId) && agendaItems.length > 0)
		.map(({ roleId, nation, agendaItems }) => {
			const pieces = nationPieces({
				alpha3Code: nation.alpha3Code,
				agendaItems,
				papers: papers.get(roleId) ?? []
			});
			return {
				id: nation.alpha3Code,
				type: 'NATION',
				alpha2Code: nation.alpha2Code,
				alpha3Code: nation.alpha3Code,
				name: getNationName(nation.alpha3Code),
				abbreviation: null,
				icon: null,
				pieces,
				...progressOf(pieces)
			};
		});
}

function nsaFlagsOf({
	nsas,
	papers
}: {
	nsas: FlagSources['nsas'];
	papers: Map<string, FlagModelPaper[]>;
}): FlagProgress[] {
	return nsas.map((nsa) => {
		const pieces = nsaPieces({ nsaId: nsa.id, papers: papers.get(nsa.id) ?? [] });
		return {
			id: nsa.id,
			type: 'NSA',
			alpha2Code: null,
			alpha3Code: null,
			name: nsa.name ?? '',
			abbreviation: nsa.abbreviation,
			icon: nsa.icon,
			pieces,
			...progressOf(pieces)
		};
	});
}

/**
 * The roles that get a flag: those a delegation holds, once the assignment is released. Before
 * that nobody can write papers (`paperWriteRefusal`), and a role nobody holds never gets one, so
 * its flag could never be completed and would keep the collection from reaching 100 %.
 */
function heldRoleIds({ conference, delegations }: FlagSources) {
	if (!conference?.assignmentReleased) return new Set<string>();
	return new Set(delegations.flatMap((delegation) => delegation.assignedRole?.id ?? []));
}

function flagsOf(sources: FlagSources) {
	const papers = papersByRole(sources);
	const held = heldRoleIds(sources);
	return [
		...nationFlagsOf({ committees: sources.committees, papers, held }),
		...nsaFlagsOf({ nsas: sources.nsas.filter((nsa) => held.has(nsa.id)), papers })
	];
}

function statsOf(flags: FlagProgress[]): FlagCollectionStats {
	return {
		totalFlags: flags.length,
		completedFlags: flags.filter((flag) => flag.isComplete).length,
		totalPieces: flags.reduce((sum, flag) => sum + flag.totalPieces, 0),
		foundPieces: flags.reduce((sum, flag) => sum + flag.foundPieces, 0),
		unlockedPieces: flags.reduce((sum, flag) => sum + flag.unlockedPieces, 0)
	};
}

/**
 * One role's flag, read inside `tx` (the review flow reads it before and after a review). Null
 * when the role has no flag: a nation in no committee with agenda items, a custom role, or a role
 * no delegation holds (`heldRoleIds`).
 */
export async function flagOfRole({
	tx,
	conferenceId,
	role
}: {
	tx: Transaction;
	conferenceId: string;
	role: { id: string; nationAlpha3Code: string | null };
}) {
	const sources = await fetchFlagSources({ executor: tx, conferenceId, roleId: role.id });
	const flagId = role.nationAlpha3Code ?? role.id;
	return flagsOf(sources).find((flag) => flag.id === flagId) ?? null;
}

/** Computes every flag's progress for a conference, in `compareFlagsByProgress` order. */
export async function buildFlagCollection(conferenceId: string): Promise<FlagCollectionData> {
	const allFlags = flagsOf(await fetchFlagSources({ executor: db, conferenceId }));

	allFlags.sort(compareFlagsByProgress);

	return { flags: allFlags, stats: statsOf(allFlags) };
}
