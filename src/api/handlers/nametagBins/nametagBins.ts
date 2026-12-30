import { validated } from '#api/services/argSchemas';
import { queryField, objectType } from '#api/rumble';
import { assertCanReadNametagBins, assertCanReadOwnNametagTable } from './nametagBinsPermissions';
import {
	loadNametagBinGroups,
	loadNametagBins,
	nametagConference,
	ownNametagTableIn
} from './nametagBinsService';
import { binCountSchema } from './bins';
import { z } from 'zod';
import { m } from '#lib/paraglide/messages';

const NametagBin = objectType('NametagBin', {
	description:
		'One table of the nametag handout: a run of consecutive letters of the nation names. Bins nobody is sent to have no range.',
	fields: {
		index: 'Int',
		letters: ['String'],
		fromLetter: { type: 'String', nullable: true },
		toLetter: { type: 'String', nullable: true },
		nationParticipants: 'Int',
		otherParticipants: 'Int',
		participants: 'Int'
	}
});

const NametagBinGroup = objectType('NametagBinGroup', {
	fields: {
		nationAlpha3Code: { type: 'String', nullable: true },
		roleName: { type: 'String', nullable: true },
		sortName: 'String',
		nationAlpha2Code: { type: 'String', nullable: true },
		icon: { type: 'String', nullable: true },
		participants: 'Int'
	}
});

const OwnNametagTable = objectType('OwnNametagTable', {
	description: 'The table the caller fetches their nametag at.',
	fields: {
		index: 'Int',
		fromLetter: { type: 'String', nullable: true },
		toLetter: { type: 'String', nullable: true },
		others: 'Boolean'
	}
});

/** A bin's position in the split, from zero. */
const binIndexSchema = z
	.number()
	.int({ error: () => m.nametagBinIndexInvalid() })
	.min(0, { error: () => m.nametagBinIndexInvalid() });

queryField('nametagBins', {
	description:
		"How the seated participants split into the conference's nametag bins. Computed on request: it only moves when the assignment does, and the team reads it while handing out nametags. Participant care only (FORBIDDEN otherwise).",
	type: [NametagBin],
	args: {
		conferenceId: 'ID',
		binCount: {
			type: 'Int',
			nullable: true,
			description: "A count to preview before it is saved; left out uses the conference's setting."
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { binCount: binCountSchema.nullish() } });
		await assertCanReadNametagBins({ ctx, conferenceId: args.conferenceId });
		const conference = await nametagConference(args.conferenceId);

		const bins = await loadNametagBins({
			conferenceId: args.conferenceId,
			binCount: args.binCount ?? conference.nametagBinCount,
			language: conference.language
		});
		return bins.map((bin, index) => ({
			index,
			...bin,
			participants: bin.nationParticipants + bin.otherParticipants
		}));
	}
});

queryField('ownNametagTable', {
	description:
		'The table the caller picks up their nametag at; `null` while they hold no visible seat. The seat stays hidden until the assignment is released, like everywhere else.',
	type: OwnNametagTable,
	nullable: true,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const { callerId } = assertCanReadOwnNametagTable(ctx);
		return ownNametagTableIn({ conferenceId: args.conferenceId, userId: callerId });
	}
});

queryField('nametagBinGroups', {
	description:
		"The nations (named in the conference's language), non-state actors and roles sent to one bin, read when the team opens it. Participant care only (FORBIDDEN otherwise).",
	type: [NametagBinGroup],
	args: {
		conferenceId: 'ID',
		binCount: { type: 'Int', description: 'The count the bins were split into.' },
		index: { type: 'Int', description: 'The bin, from zero; one past the last has none.' }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { binCount: binCountSchema, index: binIndexSchema }
		});
		await assertCanReadNametagBins({ ctx, conferenceId: args.conferenceId });
		const conference = await nametagConference(args.conferenceId);
		return loadNametagBinGroups({
			conferenceId: args.conferenceId,
			binCount: args.binCount,
			index: args.index,
			language: conference.language
		});
	}
});
