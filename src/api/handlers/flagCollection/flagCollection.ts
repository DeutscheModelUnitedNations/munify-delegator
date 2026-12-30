import { queryField, enumType, objectType } from '#api/rumble';
import { assertCanReadFlagCollection } from './flagCollectionPermissions';
import { buildFlagCollection } from './flagCollectionService';

/**
 * Gamified view of a conference's paper progress: every nation and non-state actor a delegation holds is a "flag"
 * made of pieces, one per expected paper. A piece unlocks when the paper is submitted and is
 * found once it has been reviewed.
 */

const FlagPieceState = enumType('FlagPieceState', {
	values: ['LOCKED', 'UNLOCKED', 'FOUND'] as const
});

const FlagType = enumType('FlagType', {
	values: ['NATION', 'NSA'] as const
});

const FlagPieceRef = objectType('FlagPiece', {
	fields: {
		id: 'String',
		agendaItemId: { type: 'String', nullable: true },
		agendaItemTitle: { type: 'String', nullable: true },
		committeeAbbreviation: { type: 'String', nullable: true },
		state: {
			type: FlagPieceState,
			description: 'Locked until the paper is submitted, unlocked then, found once it is reviewed.'
		}
	}
});

const FlagProgressRef = objectType('FlagProgress', {
	fields: {
		id: 'String',
		type: FlagType,
		alpha2Code: { type: 'String', nullable: true },
		alpha3Code: { type: 'String', nullable: true },
		name: 'String',
		abbreviation: { type: 'String', nullable: true },
		icon: { type: 'String', nullable: true },
		totalPieces: 'Int',
		foundPieces: 'Int',
		unlockedPieces: 'Int',
		pieces: [FlagPieceRef],
		isComplete: 'Boolean'
	}
});

const FlagCollectionStatsRef = objectType('FlagCollectionStats', {
	fields: {
		totalFlags: 'Int',
		completedFlags: 'Int',
		totalPieces: 'Int',
		foundPieces: 'Int',
		unlockedPieces: 'Int'
	}
});

const FlagCollectionDataRef = objectType('FlagCollectionData', {
	fields: {
		flags: [FlagProgressRef],
		stats: FlagCollectionStatsRef
	}
});

queryField('flagCollection', {
	description:
		'Paper progress as a game for the reviewers: every nation and non-state actor a delegation holds (once the assignment is released) is a flag of pieces, one per expected paper, unlocked when it is submitted and found once it is reviewed. Most complete first (found over total pieces), then most pieces found, then by name. The paper team only (FORBIDDEN otherwise).',
	type: FlagCollectionDataRef,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadFlagCollection({ ctx, conferenceId: args.conferenceId });
		return buildFlagCollection(args.conferenceId);
	}
});
