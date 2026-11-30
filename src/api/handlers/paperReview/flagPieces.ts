/**
 * The flag collection's pieces, the gamified progress display of the reviewer hub, as the review
 * flow sees them: the flag of the reviewed delegation's role is read before and after the review
 * with the overview's own code (`flagOfRole`, `flagModel.ts`), and the piece that turned found is
 * the one the review uncovered.
 */
import { sql } from 'drizzle-orm';
import type { Transaction } from '#api/db/db';
import { flagOfRole, type FlagProgress } from '#api/handlers/flagCollection/flagCollectionService';
import { newlyFoundPiece, pieceLabel } from '#api/handlers/flagCollection/flagModel';

/** The flag piece a review uncovered; mirrors the `UnlockedPieceData` GraphQL object. */
type UnlockedPiece = {
	flagId: string;
	flagName: string;
	flagType: 'NATION' | 'NSA';
	flagAlpha2Code: string | null;
	flagAlpha3Code: string | null;
	icon: string | null;
	pieceName: string;
	foundCount: number;
	totalCount: number;
	isComplete: boolean;
};

/** The role whose flag a paper's review may add to. */
export type FlagRole = { id: string; nationAlpha3Code: string | null };

/**
 * Reads the role's flag before a review is written. Takes a transaction-level lock on the role
 * first, so two reviews of papers of the same flag are counted one after the other: under READ
 * COMMITTED both would otherwise see the piece as not found and both report it.
 */
export async function flagBeforeReview({
	tx,
	conferenceId,
	role
}: {
	tx: Transaction;
	conferenceId: string;
	role: FlagRole;
}) {
	await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`flag:${role.id}`}, 0))`);
	return flagOfRole({ tx, conferenceId, role });
}

/** The piece found in `after` and not in `before`, with the flag's progress after the review. */
export function unlockedPieceOf({
	before,
	after
}: {
	before: FlagProgress | null;
	after: FlagProgress | null;
}): UnlockedPiece | null {
	if (!after) return null;
	const piece = newlyFoundPiece({ before: before?.pieces ?? [], after: after.pieces });
	if (!piece) return null;
	return {
		flagId: after.id,
		flagName: after.name,
		flagType: after.type,
		flagAlpha2Code: after.alpha2Code,
		flagAlpha3Code: after.alpha3Code,
		icon: after.icon,
		pieceName: pieceLabel(piece),
		foundCount: after.foundPieces,
		totalCount: after.totalPieces,
		isComplete: after.isComplete
	};
}
