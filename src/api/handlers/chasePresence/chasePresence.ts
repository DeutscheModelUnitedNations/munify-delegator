import { queryField, objectType } from '#api/rumble';
import { fetchChasePresence } from '#api/handlers/chaseLink/presenceMirror';
import { assertCanReadChasePresence } from './chasePresencePermissions';

/**
 * What the linked CHASE recorded about a conference's presence (`docs/plans/chase-link.md`), asked
 * of CHASE when called, nothing kept here. The shape of CHASE's presence export, so the attendance
 * import page scores it like an uploaded file.
 */

const Representation = objectType('ChasePresenceRepresentation', {
	fields: {
		id: 'ID',
		type: { type: 'String', description: '`DELEGATION`, `NSA` or `UN`' },
		alpha2Code: { type: 'String', nullable: true },
		alpha3Code: { type: 'String', nullable: true },
		icon: { type: 'String', nullable: true },
		name: { type: 'String', nullable: true }
	}
});

const PresenceEvent = objectType('ChasePresenceEvent', {
	fields: {
		id: 'ID',
		committeeId: 'ID',
		present: 'Boolean',
		type: 'String',
		timestamp: { type: 'String', description: 'ISO 8601' }
	}
});

const Participant = objectType('ChasePresenceParticipant', {
	fields: {
		email: 'String',
		kind: { type: 'String', description: '`DELEGATE` or `NSA`' },
		committeeId: { type: 'ID', nullable: true },
		representation: { type: Representation, nullable: true },
		events: [PresenceEvent]
	}
});

const ChasePresence = objectType('ChasePresence', {
	fields: {
		exportedAt: { type: 'String', description: 'When CHASE was asked, ISO 8601' },
		conferenceId: 'ID',
		participants: [Participant]
	}
});

queryField('chasePresence', {
	description:
		"The linked CHASE's presence records of the conference, asked of CHASE now (participant care); null while no CHASE is linked.",
	type: ChasePresence,
	nullable: true,
	args: { conferenceId: 'ID' },
	resolve: async ({ args: { conferenceId }, context: ctx }) => {
		await assertCanReadChasePresence({ ctx, conferenceId });
		return fetchChasePresence({ conferenceId: String(conferenceId) });
	}
});
