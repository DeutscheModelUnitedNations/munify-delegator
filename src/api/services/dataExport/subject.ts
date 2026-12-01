import { and, eq, inArray, or } from 'drizzle-orm';
import { db, schema } from '#api/db/db';

/**
 * What a data export needs to know about its person before it collects their rows: the ids of
 * everything that is theirs, through which the registry (`registry.ts`) finds the rows of every
 * table. Loaded once per export.
 */
export interface ExportSubject {
	userId: string;
	email: string;
	/** Their part in each conference (`conferenceParticipant`). */
	participantIds: string[];
	delegationIds: string[];
	delegationMemberIds: string[];
	singleParticipantIds: string[];
	supervisorIds: string[];
	teamMemberIds: string[];
	/** Papers they wrote, and every version of them. */
	paperIds: string[];
	paperVersionIds: string[];
	/** Payments they pay or that cover them. */
	paymentTransactionIds: string[];
	/** Chats they take part in or wrote in, the team's answers included. */
	chatIds: string[];
	/** Chats they are a party of: as a participant, or as the trusted person of the team. */
	partyChatIds: string[];
	scanDeliveryIds: string[];
	/** Their stored files whose bytes go into the archive (scans of their documents). */
	fileIds: string[];
	/** The conferences they have, or had, a part in, on the team or the waiting list. */
	conferenceIds: string[];
	/**
	 * Ids that are the person themselves: in a pseudonymised column these stay, every other id
	 * becomes a pseudonym (`pseudonyms.ts`).
	 */
	ownIds: Set<string>;
}

const ids = (rows: { id: string }[]) => rows.map((row) => row.id);
const unique = (values: (string | null)[]) => [
	...new Set(values.filter((value) => value !== null))
];

/** Loads what `ExportSubject` holds; undefined when there is no such account. */
export async function loadExportSubject(userId: string): Promise<ExportSubject | undefined> {
	const account = await db.query.user.findFirst({
		where: { id: userId },
		columns: { id: true, email: true }
	});
	if (!account) return undefined;

	const participants = await db
		.select({
			id: schema.conferenceParticipant.id,
			conferenceId: schema.conferenceParticipant.conferenceId
		})
		.from(schema.conferenceParticipant)
		.where(eq(schema.conferenceParticipant.userId, userId));
	const participantIds = ids(participants);

	const [
		members,
		singles,
		supervisors,
		teamMembers,
		waiting,
		papers,
		payerOf,
		coveredBy,
		deliveries,
		scans
	] = await Promise.all([
		db
			.select({
				id: schema.delegationMember.id,
				delegationId: schema.delegationMember.delegationId
			})
			.from(schema.delegationMember)
			.where(inArray(schema.delegationMember.conferenceParticipantId, participantIds)),
		db
			.select({ id: schema.singleParticipant.id })
			.from(schema.singleParticipant)
			.where(inArray(schema.singleParticipant.conferenceParticipantId, participantIds)),
		db
			.select({ id: schema.conferenceSupervisor.id })
			.from(schema.conferenceSupervisor)
			.where(inArray(schema.conferenceSupervisor.conferenceParticipantId, participantIds)),
		db
			.select({ id: schema.teamMember.id, conferenceId: schema.teamMember.conferenceId })
			.from(schema.teamMember)
			.where(eq(schema.teamMember.userId, userId)),
		db
			.select({ conferenceId: schema.waitingListEntry.conferenceId })
			.from(schema.waitingListEntry)
			.where(eq(schema.waitingListEntry.userId, userId)),
		db
			.select({ id: schema.paper.id })
			.from(schema.paper)
			.where(inArray(schema.paper.authorParticipantId, participantIds)),
		db
			.select({ id: schema.paymentTransaction.id })
			.from(schema.paymentTransaction)
			.where(inArray(schema.paymentTransaction.payerParticipantId, participantIds)),
		db
			.select({ id: schema.userReferenceInPaymentTransaction.paymentTransactionId })
			.from(schema.userReferenceInPaymentTransaction)
			.where(
				inArray(schema.userReferenceInPaymentTransaction.conferenceParticipantId, participantIds)
			),
		db
			.select({ id: schema.scanDelivery.id })
			.from(schema.scanDelivery)
			.where(eq(schema.scanDelivery.userId, userId)),
		db
			.select({ fileId: schema.postalScan.fileId })
			.from(schema.postalScan)
			.where(inArray(schema.postalScan.conferenceParticipantId, participantIds))
	]);
	const paperIds = ids(papers);

	const [versions, chats, ownMessages] = await Promise.all([
		db
			.select({ id: schema.paperVersion.id })
			.from(schema.paperVersion)
			.where(inArray(schema.paperVersion.paperId, paperIds)),
		db
			.select({ id: schema.chat.id })
			.from(schema.chat)
			.where(
				or(
					inArray(schema.chat.participantId, participantIds),
					inArray(schema.chat.otherParticipantId, participantIds),
					eq(schema.chat.trustedUserId, userId)
				)
			),
		db
			.selectDistinct({ id: schema.chatMessage.chatId })
			.from(schema.chatMessage)
			.where(
				or(
					inArray(schema.chatMessage.authorParticipantId, participantIds),
					and(
						eq(schema.chatMessage.fromTeam, true),
						eq(schema.chatMessage.teamAuthorUserId, userId)
					)
				)
			)
	]);

	const delegationMemberIds = ids(members);
	const singleParticipantIds = ids(singles);
	const supervisorIds = ids(supervisors);
	const teamMemberIds = ids(teamMembers);
	return {
		userId,
		email: account.email,
		participantIds,
		delegationIds: unique(members.map((member) => member.delegationId)),
		delegationMemberIds,
		singleParticipantIds,
		supervisorIds,
		teamMemberIds,
		paperIds,
		paperVersionIds: ids(versions),
		paymentTransactionIds: unique([...ids(payerOf), ...ids(coveredBy)]),
		chatIds: unique([...ids(chats), ...ids(ownMessages)]),
		partyChatIds: ids(chats),
		scanDeliveryIds: ids(deliveries),
		fileIds: unique(scans.map((scan) => scan.fileId)),
		conferenceIds: unique([
			...participants.map((row) => row.conferenceId),
			...teamMembers.map((row) => row.conferenceId),
			...waiting.map((row) => row.conferenceId)
		]),
		ownIds: new Set([
			userId,
			...participantIds,
			...delegationMemberIds,
			...singleParticipantIds,
			...supervisorIds,
			...teamMemberIds
		])
	};
}
