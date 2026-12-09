import { faker } from '@faker-js/faker';
import { DOCUMENT_TEMPLATES, TEMPLATE_ID } from '../seed-data/documentTemplates';
import {
	PAPER_RECORD_CONTENT,
	PAPER_RECORD_STATUSES,
	PAPER_RECORD_TITLE,
	paperRecordAnswer,
	paperRecordFieldId
} from '../seed-data/paperRecord';
import type { DevAccountSub } from '../seed-data/devAccounts';
import { publishedFacts } from '#lib/documents/applies';
import { PARTICIPATION_KINDS, type Answers } from '#lib/documents/conditions';
import { versionHash } from '#lib/documents/fingerprint';
import { placeholderValues, type PlaceholderSources } from '#lib/documents/placeholders';
import {
	EMPTY_DOCUMENT_CONTENT,
	fieldsOf,
	linkedDocumentIdsOf,
	mapDocumentLinks,
	type DocumentContent
} from '#lib/documents/schema';
import { STEP_DEFAULTS } from '#lib/documents/steps';
import { DEFAULT_AGE_OF_MAJORITY, ofAgeAtConference } from '#lib/helpers/ageChecker';
import { detailsFingerprint } from '../../../routes/(authenticated)/dashboard/[conferenceId]/documents/postalDetails';
import type * as schema from '../schema';
import type { SeedBatch } from './batch';
import type { ConferenceSeed } from './context';

const DAY = 24 * 60 * 60 * 1000;

/** The global application documents, as the release converting the postal registration inserts them. */
export function addDocumentTemplates(batch: SeedBatch) {
	batch.documentTemplate.push(...DOCUMENT_TEMPLATES);
}

/** A published document to sign, as the people's states need it. */
interface SignedDocument {
	id: string;
	versionId: string;
	/** The version before, which "everyone signs again" replaced (Seed 5's contract). */
	earlierVersionId?: string;
	content: DocumentContent;
	guardians: boolean;
}

/** What `addConferenceDocuments` published: the documents to sign, in order, and when. */
export interface PublishedDocuments {
	signed: SignedDocument[];
	publishedAt: Date;
	/** When the contract's second version took back earlier signatures; absent without one. */
	resignedAt?: Date;
}

/** The latest moment the seed's document story may take place: now, or before the conference. */
const storyEnd = (cs: ConferenceSeed) => Math.min(Date.now(), +cs.startConference) - DAY;

/**
 * Every template copied into the conference, its links on the copies. Where seats are assigned the
 * team has published them (Seed 5's contract a second time, everyone to sign again), so people
 * have something to sign; elsewhere they are unpublished drafts.
 */
export async function addConferenceDocuments(
	cs: ConferenceSeed
): Promise<PublishedDocuments | undefined> {
	const copyId = (templateId: string) => cs.rowId(`document-${templateId}`);
	const templateIds = new Set(DOCUMENT_TEMPLATES.map((t) => t.id));
	const publish = cs.plan.assigned;
	const publishedAt = new Date(storyEnd(cs) - 40 * DAY);
	const resignedAt = cs.plan.key === 'preparation' ? new Date(storyEnd(cs) - 25 * DAY) : undefined;
	const versions = new Map<string, { id: string; hash: string }>();
	const signed: SignedDocument[] = [];

	// references first: the documents to sign pin their versions
	const ordered = [...DOCUMENT_TEMPLATES].sort(
		(a, b) => Number(a.kind === 'SIGNED') - Number(b.kind === 'SIGNED')
	);
	for (const template of ordered) {
		const id = copyId(template.id);
		const content = mapDocumentLinks({
			content: template.content,
			target: (linked) => (templateIds.has(linked) ? copyId(linked) : undefined)
		});
		const row: typeof schema.conferenceDocument.$inferInsert = {
			id,
			conferenceId: cs.id,
			templateId: template.id,
			title: template.title,
			kind: template.kind,
			sortOrder: template.sortOrder,
			guardiansSign: template.guardiansSign,
			draftContent: content
		};
		cs.world.batch.conferenceDocument.push(row);
		if (!publish) continue;

		const facts = publishedFacts({
			content,
			kind: template.kind,
			guardiansSign: template.guardiansSign
		});
		const references = linkedDocumentIdsOf(content).flatMap((linked) => {
			const version = versions.get(linked);
			return version ? [version] : [];
		});
		const publishVersion = async ({
			number,
			versionContent,
			at,
			requiresResign
		}: {
			number: number;
			versionContent: DocumentContent;
			at: Date;
			requiresResign: boolean;
		}) => {
			const versionId = cs.rowId(`document-${template.id}-v${number}`);
			const hash = await versionHash({
				content: versionContent,
				title: template.title,
				referencedHashes: references.map((reference) => reference.hash)
			});
			cs.world.batch.conferenceDocumentVersion.push({
				id: versionId,
				documentId: id,
				number,
				title: template.title,
				content: versionContent,
				hash,
				requiresResign,
				needsGuardianSignature: facts.needsGuardianSignature,
				referencedVersionIds: references.map((reference) => reference.id),
				publishedById: 'dev-team-pm',
				createdAt: at
			});
			return { id: versionId, hash };
		};

		const resigned = resignedAt && template.id === TEMPLATE_ID.contract;
		const first = await publishVersion({
			number: 1,
			versionContent: content,
			at: publishedAt,
			requiresResign: false
		});
		// the second version adds a sentence and has everyone sign again
		const current = resigned
			? await publishVersion({
					number: 2,
					versionContent: {
						...content,
						content: [
							...(content.content ?? []),
							{
								type: 'paragraph',
								content: [
									{
										type: 'text',
										text: 'Ein Rücktritt ist bis vier Wochen vor der Konferenz kostenfrei möglich.'
									}
								]
							}
						]
					},
					at: resignedAt,
					requiresResign: true
				})
			: first;
		versions.set(id, current);
		const publishedContent = resigned
			? cs.world.batch.conferenceDocumentVersion.at(-1)?.content
			: content;
		Object.assign(row, {
			currentVersionId: current.id,
			// the draft is what was published: no unpublished changes
			draftUpdatedAt: resigned ? resignedAt : publishedAt,
			draftUpdatedById: 'dev-team-pm',
			...facts
		});
		if (template.kind === 'SIGNED')
			signed.push({
				id,
				versionId: current.id,
				earlierVersionId: resigned ? first.id : undefined,
				content: isContent(publishedContent) ? publishedContent : content,
				guardians: facts.needsGuardianSignature
			});
	}
	if (!publish) return undefined;
	signed.sort(
		(a, b) =>
			DOCUMENT_TEMPLATES.findIndex((t) => copyId(t.id) === a.id) -
			DOCUMENT_TEMPLATES.findIndex((t) => copyId(t.id) === b.id)
	);
	return { signed, publishedAt, resignedAt };
}

const isContent = (value: unknown): value is DocumentContent =>
	typeof value === 'object' && value !== null && 'type' in value && value.type === 'doc';

/** The rows of the flow's fixed steps, as a new conference gets them. */
export function addStepDocuments(cs: ConferenceSeed) {
	for (const step of STEP_DEFAULTS) {
		cs.world.batch.conferenceDocument.push({
			id: cs.rowId(`document-step-${step.step}`),
			conferenceId: cs.id,
			title: step.title,
			kind: 'REFERENCE',
			audience: [],
			step: step.step,
			sortOrder: step.sortOrder,
			draftContent: EMPTY_DOCUMENT_CONTENT
		});
	}
}

type Reading = 'YES' | 'NO' | 'UNCLEAR';

/** Where a person stands with their documents; the statuses follow from these rows. */
interface DocumentsPlan {
	/** How far through the first steps: nothing, the information read, details and age confirmed. */
	flow?: 'none' | 'read' | 'confirmed';
	/** How many of the documents to sign they signed, in order. */
	signed: 'none' | 'first' | 'all';
	/** Answers saved on the first document they have not signed. */
	progress?: boolean;
	/** The contract signed on paper, recorded by participant care. */
	paper?: boolean;
	/** The contract signed on its first version only, which the second took back (Seed 5). */
	resign?: boolean;
	/** The team marks the second document (the media consent) as a problem. */
	problem?: boolean;
	/** A minor's guardian sheet, once everything is signed. */
	sheet?: {
		guardians: 1 | 2;
		post: 'none' | 'sent' | 'arrived';
		/** Days before the story's end it was said to be in the post. */
		sentDaysAgo?: number;
		/** Who said so: the person or a supervisor; the person by default. */
		sentBy?: string;
		/**
		 * Who downloaded it first (which fixes the person's answers): the person or a supervisor;
		 * whoever posted it by default, nobody while it is not posted.
		 */
		downloadedBy?: string;
		/** What was read of each guardian's signature once arrived; all yes without. */
		readings?: Reading[];
	};
}

type Plans = Partial<Record<DevAccountSub, DocumentsPlan>>;

/** Who first downloaded a seeded sheet and when: a day after it was issued, if anybody did. */
function downloadOf({
	sheet,
	createdAt,
	userId
}: {
	sheet: NonNullable<DocumentsPlan['sheet']>;
	createdAt: Date;
	userId: string;
}) {
	const by = sheet.downloadedBy ?? (sheet.post === 'none' ? undefined : (sheet.sentBy ?? userId));
	if (!by) return {};
	return { downloadedAt: new Date(Math.min(Date.now(), +createdAt + DAY)), downloadedById: by };
}

const ALL: DocumentsPlan = { signed: 'all' };
const ALL_DONE_MINOR = (readings: Reading[]): DocumentsPlan => ({
	signed: 'all',
	sheet: { guardians: readings.length === 1 ? 1 : 2, post: 'arrived', readings }
});

/**
 * The personas' documents by conference: every state the flow and the team's views branch on comes
 * up somewhere. Seed 5 has the deadline ahead, Seed 9 behind; Seed 7 and 8 are past it.
 */
const PERSONA_PLANS: Partial<Record<ConferenceSeed['plan']['key'], Plans>> = {
	preparation: {
		// halfway: the contract signed, the media consent started
		'dev-head-delegate': { signed: 'first', progress: true },
		'dev-delegate': ALL,
		// everything signed, the sheet posted by the supervisor, not arrived
		'dev-delegate-minor': {
			signed: 'all',
			sheet: {
				guardians: 2,
				post: 'sent',
				sentDaysAgo: 3,
				sentBy: 'dev-supervisor',
				downloadedBy: 'dev-supervisor'
			}
		},
		// everything signed, the sheet printed for one guardian, not posted
		'dev-single-minor': { signed: 'all', sheet: { guardians: 1, post: 'none' } },
		'dev-nsa-delegate': ALL,
		// the contract to sign again (second version), a problem with the media consent
		'dev-single': {
			signed: 'all',
			resign: true,
			problem: true
		},
		// the contract on paper
		'dev-supervisor': { signed: 'all', paper: true },
		'dev-mixed-supervisor': { flow: 'read', signed: 'none' },
		'dev-mixed-team': { flow: 'none', signed: 'none' }
	},
	second: {
		// the deadline passed: one has not started, one stopped halfway
		'dev-head-delegate': { flow: 'none', signed: 'none' },
		'dev-delegate': ALL,
		// nothing done yet: the whole flow of a minor, guardian sheet included
		'dev-delegate-minor': { flow: 'none', signed: 'none' },
		// posted three weeks ago and not arrived: possibly lost
		'dev-single-minor': {
			signed: 'all',
			sheet: { guardians: 1, post: 'sent', sentDaysAgo: 21 }
		},
		'dev-nsa-delegate': ALL,
		'dev-single': { signed: 'first', progress: true },
		'dev-supervisor': ALL
	},
	active: {
		'dev-head-delegate': ALL,
		'dev-delegate': ALL,
		// arrived, one guardian's signature unclear: the team has to look
		'dev-delegate-minor': ALL_DONE_MINOR(['YES', 'UNCLEAR']),
		'dev-single-minor': ALL_DONE_MINOR(['YES']),
		'dev-nsa-delegate': ALL,
		'dev-single': ALL,
		'dev-supervisor': ALL,
		'dev-mixed-supervisor': ALL
	},
	post: {
		'dev-head-delegate': ALL,
		'dev-delegate': ALL,
		'dev-delegate-minor': ALL_DONE_MINOR(['YES', 'YES']),
		'dev-single-minor': ALL_DONE_MINOR(['YES']),
		'dev-nsa-delegate': ALL,
		'dev-single': ALL,
		'dev-supervisor': ALL,
		'dev-mixed-supervisor': ALL,
		'dev-mixed-team': ALL
	}
};

/** A crowd member's documents: most signed once the conference runs, a spread before it. */
function crowdPlan({ running, minor }: { running: boolean; minor: boolean }): DocumentsPlan {
	if (running) {
		if (faker.datatype.boolean(0.05)) return { signed: 'first' };
		if (!minor) return ALL;
		return faker.datatype.boolean(0.9)
			? ALL_DONE_MINOR(['YES', 'YES'])
			: { signed: 'all', sheet: { guardians: 2, post: 'sent', sentDaysAgo: 5 } };
	}
	const roll = faker.number.float();
	if (roll < 0.2) return { flow: 'none', signed: 'none' };
	if (roll < 0.3)
		return { flow: faker.helpers.arrayElement(['read', 'confirmed']), signed: 'none' };
	if (roll < 0.45) return { signed: 'first', progress: faker.datatype.boolean(0.6) };
	if (roll < 0.48) return { signed: 'all', resign: true };
	const plan: DocumentsPlan = {
		signed: 'all',
		paper: faker.datatype.boolean(0.05),
		problem: faker.datatype.boolean(0.03)
	};
	if (!minor) return plan;
	const post = faker.helpers.arrayElement(['issue-later', 'none', 'sent', 'arrived'] as const);
	if (post === 'issue-later') return plan;
	const guardians = faker.helpers.arrayElement([1, 2] as const);
	const readings = (): Reading[] =>
		Array.from({ length: guardians }, (_unused, index) =>
			index === guardians - 1
				? faker.helpers.weightedArrayElement<Reading>([
						{ weight: 8, value: 'YES' },
						{ weight: 1, value: 'UNCLEAR' },
						{ weight: 1, value: 'NO' }
					])
				: 'YES'
		);
	return {
		...plan,
		sheet: {
			guardians,
			post,
			// now and then long ago: possibly lost
			sentDaysAgo: faker.helpers.arrayElement([1, 2, 4, 6, 9, 20]),
			readings: post === 'arrived' ? readings() : undefined
		}
	};
}

/** Answers that pass the document: required boxes ticked, the others now and then. */
function answersOf(content: DocumentContent): Answers {
	return Object.fromEntries(
		fieldsOf(content).flatMap((field) =>
			field.fieldType === 'checkbox'
				? [[field.fieldId, field.required || faker.datatype.boolean(0.7)]]
				: []
		)
	);
}

/** A moment between `from` and `to` (milliseconds), never in the future. */
const between = (from: number, to: number) =>
	new Date(Math.min(Date.now(), faker.number.int({ min: from, max: Math.max(from, to) })));

/**
 * The signatures, saved answers, reviews and guardian sheets of the people in a conference whose
 * documents are published and unlocked: the personas as `PERSONA_PLANS` says, the crowd spread out.
 */
export function addDocumentStates({
	cs,
	published
}: {
	cs: ConferenceSeed;
	published: PublishedDocuments | undefined;
}) {
	if (!published || !cs.conference.unlockDocuments) return;
	const batch = cs.batch;
	const users = new Map(batch.user.map((user) => [user.id, user]));
	const userOf = new Map(
		batch.conferenceParticipant
			.filter((participant) => participant.conferenceId === cs.id)
			.map((participant) => [participant.id, participant.userId])
	);
	const taking = new Set([
		...batch.delegationMember.map((row) => row.conferenceParticipantId),
		...batch.singleParticipant.map((row) => row.conferenceParticipantId),
		...batch.conferenceSupervisor
			.filter((row) => row.plansOwnAttendenceAtConference)
			.map((row) => row.conferenceParticipantId)
	]);
	const personaPlans = PERSONA_PLANS[cs.plan.key] ?? {};
	const running = cs.plan.conference.state !== 'PREPARATION';
	const people = new Set([
		...cs.acceptedUsers,
		...batch.conferenceSupervisor.flatMap((row) => {
			const userId = row.plansOwnAttendenceAtConference && userOf.get(row.conferenceParticipantId);
			return userId ? [userId] : [];
		})
	]);
	const c = cs.conference;
	const conference: PlaceholderSources['conference'] = {
		title: c.title,
		longTitle: c.longTitle ?? null,
		startConference: cs.startConference,
		endConference: new Date(c.endConference),
		timezone: c.timezone ?? 'Europe/Berlin',
		feeAmount: c.feeAmount ?? null,
		currency: c.currency ?? 'EUR',
		bankAccountHolder: c.bankAccountHolder ?? null,
		bankName: c.bankName ?? null,
		iban: c.iban ?? null,
		bic: c.bic ?? null,
		postalName: c.postalName ?? null,
		postalStreet: c.postalStreet ?? null,
		postalApartment: c.postalApartment ?? null,
		postalZip: c.postalZip ?? null,
		postalCity: c.postalCity ?? null,
		postalCountry: c.postalCountry ?? null
	};

	for (const userId of people) {
		const user = users.get(userId);
		const row = cs.participant(userId);
		if (!user || !taking.has(row.id)) continue;
		const minor = !ofAgeAtConference({
			startConference: cs.startConference,
			dateOfBirth: user.birthday,
			ageOfMajority: DEFAULT_AGE_OF_MAJORITY
		});
		const persona = userId.startsWith('dev-');
		const plan = persona
			? Object.entries(personaPlans).find(([sub]) => sub === userId)?.[1]
			: crowdPlan({ running, minor });
		if (!plan) continue;
		applyPlan({ cs, published, row, user, minor, plan, conference });
	}
}

function applyPlan({
	cs,
	published,
	row,
	user,
	minor,
	plan,
	conference
}: {
	cs: ConferenceSeed;
	published: PublishedDocuments;
	row: ReturnType<ConferenceSeed['participant']>;
	user: typeof schema.user.$inferInsert;
	minor: boolean;
	plan: DocumentsPlan;
	conference: PlaceholderSources['conference'];
}) {
	const details: PlaceholderSources['user'] = {
		givenName: user.givenName,
		familyName: user.familyName,
		birthday: user.birthday ?? null,
		street: user.street ?? null,
		apartment: user.apartment ?? null,
		zip: user.zip ?? null,
		city: user.city ?? null,
		country: user.country ?? null
	};
	const batch = cs.batch;
	const end = storyEnd(cs);
	const flow = plan.signed === 'none' ? (plan.flow ?? 'none') : 'confirmed';
	if (flow !== 'none') row.postalInfoRead = true;
	if (flow === 'confirmed') {
		row.postalConfirmedDetails = detailsFingerprint(details) ?? null;
		row.postalConfirmedOfAge = !minor;
	}
	const snapshot = { placeholders: placeholderValues({ user: details, conference }), minor };
	const signerName = `${user.givenName} ${user.familyName}`;
	// the sheet goes out a while before the story ends, the signatures before it
	const sentAt = new Date(end - (plan.sheet?.sentDaysAgo ?? 2) * DAY);
	const signedBy = +sentAt - 2 * DAY;
	const count = plan.signed === 'all' ? published.signed.length : plan.signed === 'first' ? 1 : 0;

	const signatureIds = seedSignatures({
		cs,
		published,
		row,
		plan,
		count,
		signedBy,
		snapshot,
		signerName
	});

	const reviewed = published.signed[1];
	if (plan.problem && reviewed)
		batch.participantDocumentReview.push({
			participantId: row.id,
			documentId: reviewed.id,
			review: 'PROBLEM',
			reviewedById: 'dev-team-care'
		});

	seedGuardianSheet({ cs, published, row, user, minor, plan, signatureIds, signedBy, sentAt });
}

/** The documents the plan has the person sign (`count` of them), by id of the document. */
function seedSignatures({
	cs,
	published,
	row,
	plan,
	count,
	signedBy,
	snapshot,
	signerName
}: {
	cs: ConferenceSeed;
	published: PublishedDocuments;
	row: ReturnType<ConferenceSeed['participant']>;
	plan: DocumentsPlan;
	count: number;
	signedBy: number;
	snapshot: (typeof schema.documentSignature.$inferInsert)['detailsSnapshot'];
	signerName: string;
}) {
	const signatureIds = new Map<string, string>();
	for (const [index, document] of published.signed.slice(0, count).entries()) {
		const signature = signatureRow({
			cs,
			published,
			row,
			plan,
			first: index === 0,
			document,
			signedBy,
			snapshot,
			signerName
		});
		cs.batch.documentSignature.push(signature);
		if (!signature.invalidatedAt) signatureIds.set(document.id, signature.id);
	}
	// the next document is begun, its first answers saved
	const next = published.signed[count];
	if (next && plan.progress)
		cs.batch.documentProgress.push({
			participantId: row.id,
			documentId: next.id,
			versionId: next.versionId,
			answers: Object.fromEntries(Object.entries(answersOf(next.content)).slice(0, 2))
		});
	return signatureIds;
}

/** One signature of the person's: the first document re-signed or on paper if the plan says so. */
function signatureRow({
	cs,
	published,
	row,
	plan,
	first,
	document,
	signedBy,
	snapshot,
	signerName
}: {
	cs: ConferenceSeed;
	published: PublishedDocuments;
	row: ReturnType<ConferenceSeed['participant']>;
	plan: DocumentsPlan;
	first: boolean;
	document: PublishedDocuments['signed'][number];
	signedBy: number;
	snapshot: (typeof schema.documentSignature.$inferInsert)['detailsSnapshot'];
	signerName: string;
}) {
	const start = +published.publishedAt + DAY;
	const resignedAt = first && document.earlierVersionId ? published.resignedAt : undefined;
	const resign = plan.resign && resignedAt ? resignedAt : undefined;
	const paper = plan.paper && first;
	const signer = paper
		? {
				via: 'PAPER' as const,
				signerName: null,
				ip: null,
				userAgent: null,
				recordedById: 'dev-team-care'
			}
		: {
				via: 'DIGITAL' as const,
				signerName,
				ip: faker.internet.ipv4(),
				userAgent: faker.internet.userAgent(),
				recordedById: null
			};
	return {
		id: cs.rowId(`signature-${row.id}-${document.id}`),
		participantId: row.id,
		documentId: document.id,
		versionId: resign ? (document.earlierVersionId ?? document.versionId) : document.versionId,
		answers: answersOf(document.content),
		signedAt: resign
			? between(start, +resign - DAY)
			: between(Math.max(start, +(published.resignedAt ?? 0) + DAY), signedBy),
		detailsSnapshot: snapshot,
		...signer,
		...(resign ? { invalidatedAt: resign, invalidatedReason: 'NEW_VERSION' as const } : {})
	};
}

/** A minor's guardian sheet once every guardian document is signed: posted and read as planned. */
function seedGuardianSheet({
	cs,
	published,
	row,
	user,
	minor,
	plan,
	signatureIds,
	signedBy,
	sentAt
}: {
	cs: ConferenceSeed;
	published: PublishedDocuments;
	row: ReturnType<ConferenceSeed['participant']>;
	user: typeof schema.user.$inferInsert;
	minor: boolean;
	plan: DocumentsPlan;
	signatureIds: ReadonlyMap<string, string>;
	signedBy: number;
	sentAt: Date;
}) {
	const batch = cs.batch;
	const guardianDocuments = published.signed.filter((document) => document.guardians);
	const sheet = plan.sheet;
	if (!minor || !sheet || !guardianDocuments.every((document) => signatureIds.has(document.id)))
		return;
	const sheetId = cs.rowId(`guardian-sheet-${row.id}`);
	const createdAt = new Date(signedBy + DAY);
	batch.guardianSheet.push({
		id: sheetId,
		participantId: row.id,
		guardianNames: Array.from(
			{ length: sheet.guardians },
			() => `${faker.person.firstName()} ${user.familyName}`
		),
		createdAt,
		...downloadOf({ sheet, createdAt, userId: row.userId })
	});
	for (const document of guardianDocuments)
		batch.guardianSheetSignature.push({ sheetId, signatureId: signatureIds.get(document.id)! });
	if (sheet.post === 'none') return;
	row.postalSentAt = sentAt;
	row.postalSentById = sheet.sentBy ?? row.userId;
	if (sheet.post !== 'arrived') return;
	const arrivedAt = new Date(Math.min(Date.now(), +sentAt + 2 * DAY));
	row.postalArrivedAt = arrivedAt;
	const readings = sheet.readings ?? Array.from({ length: sheet.guardians }, () => 'YES' as const);
	for (const document of guardianDocuments)
		for (const [guardianIndex, signed] of readings.entries())
			batch.guardianSheetReading.push({
				sheetId,
				documentId: document.id,
				guardianIndex,
				signed,
				placeDate: signed === 'NO' ? 'NO' : 'YES',
				source: 'MANUAL',
				readById: 'dev-team-care',
				createdAt: arrivedAt,
				updatedAt: arrivedAt
			});
}

/**
 * The paper registration's record (`seed-data/paperRecord.ts`), as the migration leaves it in a
 * conference that ran the paper flow: a paper-only document asking everyone; most people's paper
 * registration was complete (a PAPER signature), every fourth one's was not (saved answers, every
 * second of those a problem). The team records the rest on the user card.
 */
export async function addPaperRecord(cs: ConferenceSeed) {
	const batch = cs.batch;
	const documentId = cs.rowId('document-paper-record');
	const versionId = cs.rowId('document-paper-record-v1');
	const at = new Date(storyEnd(cs) - 60 * DAY);
	batch.conferenceDocument.push({
		id: documentId,
		conferenceId: cs.id,
		title: PAPER_RECORD_TITLE,
		kind: 'SIGNED',
		audience: [...PARTICIPATION_KINDS],
		paperOnly: true,
		sortOrder: 1000,
		draftContent: PAPER_RECORD_CONTENT,
		currentVersionId: versionId
	});
	batch.conferenceDocumentVersion.push({
		id: versionId,
		documentId,
		number: 1,
		title: PAPER_RECORD_TITLE,
		content: PAPER_RECORD_CONTENT,
		hash: await versionHash({
			content: PAPER_RECORD_CONTENT,
			title: PAPER_RECORD_TITLE,
			referencedHashes: []
		}),
		requiresResign: false,
		createdAt: at
	});
	const status = (n: number, value: string) => {
		const field = PAPER_RECORD_STATUSES[n];
		return [paperRecordFieldId(field.n), paperRecordAnswer({ field, value })] as const;
	};
	const accepted = new Set(cs.acceptedUsers);
	const participants = batch.conferenceParticipant.filter(
		(participant) => participant.conferenceId === cs.id && accepted.has(participant.userId)
	);
	participants.forEach((participant, index) => {
		const participantId = participant.id;
		if (!participantId) return;
		const complete = index % 4 !== 3;
		const problem = !complete && index % 8 === 7;
		const answers = Object.fromEntries([
			status(0, problem ? 'PROBLEM' : 'DONE'),
			status(1, 'DONE'),
			status(2, complete ? 'DONE' : 'PENDING')
		]);
		if (complete) {
			batch.documentSignature.push({
				participantId,
				documentId,
				versionId,
				via: 'PAPER',
				answers,
				signedAt: at,
				detailsSnapshot: { placeholders: {}, minor: false }
			});
			return;
		}
		batch.documentProgress.push({ participantId, documentId, versionId, answers });
		if (problem)
			batch.participantDocumentReview.push({ participantId, documentId, review: 'PROBLEM' });
	});
}
