import { inArray } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import { conferenceParticipantPubsub } from '#api/pubsub';
import { agreedMeaningsOf, rawAnswersSchema } from '#lib/documents/answers';
import { mediaConsentOf, type MediaConsent } from '#lib/documents/meanings';
import { meaningsOf, parseDocumentContent } from '#lib/documents/schema';
import { logger } from '#lib/logger';

/**
 * Nametags, CHASE, the exports and the media overview read `mediaConsentStatus`. Once a person has
 * signed (or had taken back) a document asking about media, that column follows their valid
 * signatures' meanings (`mediaConsentOf`); people who never signed one keep what the old flow set.
 */

const STATUS_OF: Record<
	MediaConsent | 'UNSIGNED',
	'ALLOWED_ALL' | 'PARTIALLY_ALLOWED' | 'NOT_ALLOWED' | 'NOT_SET'
> = {
	ALL: 'ALLOWED_ALL',
	PARTIAL: 'PARTIALLY_ALLOWED',
	NONE: 'NOT_ALLOWED',
	// a taken back consent counts as none until signed again
	UNSIGNED: 'NOT_SET'
};

type Signature = { invalidatedAt: Date | null; answers: unknown; content: unknown };

/** The column's value for a person's signatures, or undefined when none asks about media. */
export function mediaStatusOfSignatures(signatures: readonly Signature[]) {
	const parsed = signatures.map((signature) => ({
		valid: !signature.invalidatedAt,
		content: parseDocumentContent(signature.content),
		answers: rawAnswersSchema.catch({}).parse(signature.answers)
	}));
	const everAsked = parsed.some(({ content }) =>
		mediaConsentOf({ asked: meaningsOf(content), agreed: [] })
	);
	if (!everAsked) return undefined;
	const valid = parsed.filter(({ valid }) => valid);
	const consent = mediaConsentOf({
		asked: valid.flatMap(({ content }) => meaningsOf(content)),
		agreed: valid.flatMap(({ content, answers }) => agreedMeaningsOf({ content, answers }))
	});
	return STATUS_OF[consent ?? 'UNSIGNED'];
}

/** Writes `mediaConsentStatus` of the given people from their signatures; never fails a write. */
export async function syncMediaConsent(participantIds: readonly string[]) {
	if (participantIds.length === 0) return;
	try {
		await writeMediaConsent(participantIds);
	} catch (error) {
		logger.error('Updating the media consent from signatures failed', error);
	}
}

async function writeMediaConsent(participantIds: readonly string[]) {
	const participants = await db.query.conferenceParticipant.findMany({
		where: { id: { in: [...participantIds] } },
		columns: { id: true, mediaConsentStatus: true },
		with: {
			documentSignatures: {
				columns: { invalidatedAt: true, answers: true },
				with: { version: { columns: { content: true } } }
			}
		}
	});
	const changes = participants.flatMap((participant) => {
		const status = mediaStatusOfSignatures(
			participant.documentSignatures.map((signature) => ({
				invalidatedAt: signature.invalidatedAt,
				answers: signature.answers,
				content: signature.version.content
			}))
		);
		return status && status !== participant.mediaConsentStatus
			? [{ id: participant.id, status }]
			: [];
	});
	for (const status of new Set(changes.map((change) => change.status))) {
		const ids = changes.filter((change) => change.status === status).map(({ id }) => id);
		await db
			.update(schema.conferenceParticipant)
			.set({ mediaConsentStatus: status })
			.where(inArray(schema.conferenceParticipant.id, ids));
	}
	if (changes.length > 0) conferenceParticipantPubsub.updated(changes.map(({ id }) => id));
}
