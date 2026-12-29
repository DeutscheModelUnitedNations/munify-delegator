import { db, schema } from '#api/db/db';
import { whereRows } from '#api/db/whereRows';
import { nametagOpeningPubsub } from '#api/pubsub';
import { NAMETAG_OPENING_VALID_MS } from '#lib/helpers/nametagOpening';

/**
 * Notes that `userId` opened their nametag in the conference now, and drops every opening that is
 * no longer suggested to anybody. False when they have no participant row there (the team, the
 * waiting list, strangers).
 */
export async function recordNametagOpening({
	userId,
	conferenceId,
	now = new Date()
}: {
	userId: string;
	conferenceId: string;
	now?: Date;
}) {
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { userId, conferenceId },
		columns: { id: true }
	});
	if (!participant) return false;

	const { nametagOpening } = schema;
	await db
		.insert(nametagOpening)
		.values({ conferenceParticipantId: participant.id, openedAt: now })
		.onConflictDoUpdate({
			target: nametagOpening.conferenceParticipantId,
			set: { openedAt: now, updatedAt: now }
		});
	await db.delete(nametagOpening).where(
		whereRows({
			table: nametagOpening,
			filter: { openedAt: { lt: new Date(now.getTime() - NAMETAG_OPENING_VALID_MS) } }
		})
	);
	// a list in order of the latest: also a row that was there already moves to its top
	nametagOpeningPubsub.created();
	return true;
}
