import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import { apiError } from '#api/services/errors';
import { runWithLocale } from '#api/services/requestLocale';
import { compileTypst, copyBrandLogo } from '#api/services/typst';
import { letterTemplatePubsub } from '#api/pubsub';
import { typstBrandingOf } from '#api/services/typstBranding';
import { countOfferedSeats } from '#api/handlers/conference/conferenceService';
import { issueInvitationLetterCode } from '#api/handlers/signedCode/signedCodeService';
import { addressFacts } from '#lib/components/userCard/personFacts';
import { m } from '#lib/paraglide/messages';
import { locales, type Locale } from '#lib/paraglide/runtime';
import { LETTER_KINDS, type LetterKind } from '#lib/helpers/letterKinds';
import {
	customAddressLines,
	effectiveAddressSource,
	type AddressSource
} from '#lib/helpers/letterAddress';
import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
import { translateTeamRole } from '#lib/utils/enumTranslations';
import { signedCodeLink } from '#lib/signedCode/signedCode';
import {
	fullName,
	generatedBody,
	letterText,
	type LetterFacts,
	type LetterPerson
} from './invitationLetterText';
import { defaultLetterLocale, letterClaim, roleOf } from './letterFacts';
import { invitationLetterTypst } from './invitationLetterTypst';
import { letterQrSvg } from './letterQr';

/**
 * Invitation letters (`docs/architecture/invitation-letters.md`): what the team picks from on a
 * person's card, and the signed PDF. Nothing is stored; the QR code carries what the letter says.
 */

const addressColumns = {
	street: true,
	apartment: true,
	zip: true,
	city: true,
	region: true,
	country: true
} as const;

const roleColumns = { kind: true, name: true, nationAlpha3Code: true } as const;

/** A person's part in the conference with what the letter says about them. */
async function participantsOf({
	conferenceId,
	userIds
}: {
	conferenceId: string;
	userIds: readonly string[];
}) {
	if (userIds.length === 0) return [];
	return db.query.conferenceParticipant.findMany({
		where: { conferenceId, userId: { in: [...userIds] } },
		columns: { id: true, userId: true },
		with: {
			user: {
				columns: {
					givenName: true,
					familyName: true,
					birthday: true,
					gender: true,
					...addressColumns
				}
			},
			school: { columns: { name: true, ...addressColumns } },
			delegationMember: {
				columns: { id: true },
				with: {
					assignedCommittee: { columns: { name: true } },
					delegation: { columns: {}, with: { assignedRole: { columns: roleColumns } } }
				}
			},
			singleParticipant: {
				columns: { id: true },
				with: { assignedRole: { columns: roleColumns } }
			},
			conferenceSupervisor: { columns: { id: true } }
		}
	});
}

type Participant = Awaited<ReturnType<typeof participantsOf>>[number];

/**
 * The address the letter goes to: the school's (with its name), the person's own, or the head of
 * their school, in the current locale.
 */
function addressOf({
	participant,
	source
}: {
	participant: Participant;
	source: Exclude<AddressSource, 'CUSTOM'>;
}) {
	const name = source === 'SCHOOL_HEAD' ? m.letterPdfToSchoolHead() : fullName(participant.user);
	const countryName = getFullTranslatedCountryNameFromISO3Code;
	if (source !== 'PERSONAL') {
		const school = participant.school;
		if (!school) return { lines: [name], missing: true };
		const { lines, missing } = addressFacts({ address: school, countryName });
		return { lines: [name, school.name, ...lines], missing: missing.length > 0 };
	}
	const { lines, missing } = addressFacts({ address: participant.user, countryName });
	return { lines: [name, ...lines], missing: missing.length > 0 };
}

/** The people a letter to `userId` would usually name, ticked, and others it could, not ticked. */
async function relatedPeople({ conferenceId, userId }: { conferenceId: string; userId: string }) {
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId, userId },
		columns: { id: true },
		with: {
			conferenceSupervisor: {
				columns: {},
				with: { supervised: { columns: { userId: true } } }
			},
			delegationMember: {
				columns: {},
				with: {
					delegation: {
						columns: {},
						with: {
							members: { columns: {}, with: { participant: { columns: { userId: true } } } }
						}
					}
				}
			},
			supervisors: { columns: {}, with: { participant: { columns: { userId: true } } } }
		}
	});
	if (!participant) {
		throw apiError({ code: 'NOT_FOUND', message: m.invitationLetterUnknownPeople() });
	}
	const ticked = [
		userId,
		...(participant.conferenceSupervisor?.supervised.map((row) => row.userId) ?? []),
		...(participant.delegationMember?.delegation.members.map((row) => row.participant.userId) ?? [])
	];
	const offered = participant.supervisors.map((row) => row.participant.userId);
	return { ticked: new Set(ticked), all: [...new Set([...ticked, ...offered])] };
}

async function conferenceOf(conferenceId: string) {
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: {
			title: true,
			longTitle: true,
			location: true,
			website: true,
			startConference: true,
			endConference: true,
			timezone: true,
			language: true,
			participantMinAge: true,
			participantMaxAge: true,
			assignmentReleased: true
		}
	});
	if (!conference) throw apiError({ code: 'NOT_FOUND', message: m.conferenceNotFound() });
	return conference;
}

/**
 * What the dialog on a person's card offers: the people a letter to them could name (their
 * supervised students or co-delegates ticked, their supervisors not), both addresses, and the
 * conference's language.
 */
export async function invitationLetterOptions({
	conferenceId,
	userId,
	signerUserId
}: {
	conferenceId: string;
	userId: string;
	signerUserId: string;
}) {
	const conference = await conferenceOf(conferenceId);
	const related = await relatedPeople({ conferenceId, userId });
	const texts = await letterTexts({
		conferenceId,
		recipientUserId: userId,
		userIds: [...related.ticked],
		signerUserId
	});
	const participants = await participantsOf({ conferenceId, userIds: related.all });
	const recipient = participants.find((participant) => participant.userId === userId);
	if (!recipient) {
		throw apiError({ code: 'NOT_FOUND', message: m.invitationLetterUnknownPeople() });
	}
	const school = addressOf({ participant: recipient, source: 'SCHOOL' });
	const personal = addressOf({ participant: recipient, source: 'PERSONAL' });
	const schoolHead = addressOf({ participant: recipient, source: 'SCHOOL_HEAD' });
	// a teacher writes on behalf of their school; a student gets it at home
	const defaultAddressSource: AddressSource =
		recipient.conferenceSupervisor && recipient.school ? 'SCHOOL' : 'PERSONAL';
	return {
		defaultLocale: defaultLetterLocale(conference.language),
		assignmentReleased: conference.assignmentReleased,
		defaultAddressSource,
		texts,
		schoolAddress: recipient.school ? school : null,
		personalAddress: personal,
		schoolHeadAddress: schoolHead,
		people: participants.map((participant) => ({
			userId: participant.userId,
			name: fullName(participant.user),
			hasBirthday: !!participant.user.birthday,
			role: roleOf({ participant, released: conference.assignmentReleased }),
			ticked: related.ticked.has(participant.userId)
		}))
	};
}

const templateKey = ({ kind, locale }: { kind: LetterKind; locale: string }) => `${kind}:${locale}`;

/** The conference's own texts after the people table, by kind and language (`templateKey`). */
async function templatesOf(conferenceId: string) {
	const rows = await db.query.letterTemplate.findMany({
		where: { conferenceId },
		columns: { kind: true, locale: true, body: true }
	});
	return new Map(rows.map((row) => [templateKey(row), row.body]));
}

/**
 * For each kind and language, the text after the people table the dialog starts from: the
 * conference's template, else the text generated for the people ticked.
 */
async function letterTexts({
	conferenceId,
	recipientUserId,
	userIds,
	signerUserId
}: {
	conferenceId: string;
	recipientUserId: string;
	userIds: readonly string[];
	signerUserId: string;
}) {
	const [templates, facts] = await Promise.all([
		templatesOf(conferenceId),
		letterFacts({
			kind: 'INVITATION',
			conferenceId,
			recipientUserId,
			userIds,
			addressSource: 'PERSONAL',
			signerUserId,
			now: new Date()
		})
	]);
	return LETTER_KINDS.flatMap((kind) =>
		locales.map((locale) => ({
			kind,
			locale,
			template: templates.get(templateKey({ kind, locale })) ?? null,
			generated: runWithLocale({ locale, fn: () => generatedBody({ ...facts, kind }) })
		}))
	);
}

/**
 * Stores the conference's own text after the people table of `kind` letters in `locale`; an
 * empty one goes back to the generated text.
 */
export async function setInvitationLetterTemplate({
	conferenceId,
	kind,
	locale,
	body
}: {
	conferenceId: string;
	kind: LetterKind;
	locale: Locale;
	body: string | null;
}) {
	const table = schema.letterTemplate;
	if (!body?.trim()) {
		const removed = await db
			.delete(table)
			.where(
				and(eq(table.conferenceId, conferenceId), eq(table.kind, kind), eq(table.locale, locale))
			)
			.returning({ id: table.id });
		if (removed.length > 0) letterTemplatePubsub.removed();
		return;
	}
	const [row] = await db
		.insert(table)
		.values({ conferenceId, kind, locale, body })
		.onConflictDoUpdate({
			target: [table.conferenceId, table.kind, table.locale],
			set: { body, updatedAt: new Date() }
		})
		.returning({ id: table.id });
	// the row is new or changed; listeners of either hear of it
	if (row) letterTemplatePubsub.updated(row.id);
	letterTemplatePubsub.created();
}

/** The signer: their name and e-mail, and their part in this conference's team, if any. */
async function signerOf({ conferenceId, userId }: { conferenceId: string; userId: string }) {
	const signer = await db.query.user.findFirst({
		where: { id: userId },
		columns: { givenName: true, familyName: true, email: true },
		with: { teamMember: { where: { conferenceId }, columns: { role: true } } }
	});
	if (!signer) throw apiError({ code: 'NOT_FOUND', message: m.userNotFound() });
	const teamRole = signer.teamMember[0]?.role;
	return {
		name: fullName(signer),
		email: signer.email,
		role: teamRole ? translateTeamRole(teamRole) : null
	};
}

/** The names of the conference's committees and custom roles, for the letter's description. */
async function conferenceBodies(conferenceId: string) {
	const [committees, customRoles] = await Promise.all([
		db.query.committee.findMany({
			where: { conferenceId },
			columns: { name: true },
			orderBy: { name: 'asc' }
		}),
		db.query.conferenceRole.findMany({
			where: { conferenceId, kind: 'CUSTOM' },
			columns: { name: true },
			orderBy: { name: 'asc' }
		})
	]);
	return {
		committees: committees.map((row) => row.name),
		customRoles: customRoles.flatMap((row) => row.name?.trim() || [])
	};
}

/** The lines the letter's address field holds (`effectiveAddressSource`). */
function recipientAddress({
	participant,
	kind,
	addressSource,
	customAddress
}: {
	participant: Participant;
	kind: LetterKind;
	addressSource: AddressSource;
	customAddress?: readonly string[] | null;
}) {
	const source = effectiveAddressSource({ kind, source: addressSource, fallback: 'PERSONAL' });
	if (source === 'CUSTOM') return customAddressLines(customAddress ?? []);
	return addressOf({ participant, source }).lines;
}

/** Everything the letter states, loaded from the conference it is about. */
async function letterFacts({
	kind,
	customAddress,
	conferenceId,
	recipientUserId,
	userIds,
	addressSource,
	signerUserId,
	now,
	body
}: {
	conferenceId: string;
	recipientUserId: string;
	userIds: readonly string[];
	addressSource: AddressSource;
	signerUserId: string;
	now: Date;
	body?: string | null;
	kind: LetterKind;
	/** The lines typed when `addressSource` is `CUSTOM` */
	customAddress?: readonly string[] | null;
}): Promise<LetterFacts> {
	const unique = [...new Set(userIds)];
	const [conference, offeredSeats, bodies, signer, participants] = await Promise.all([
		conferenceOf(conferenceId),
		countOfferedSeats(conferenceId),
		conferenceBodies(conferenceId),
		signerOf({ conferenceId, userId: signerUserId }),
		participantsOf({ conferenceId, userIds: [...new Set([...unique, recipientUserId])] })
	]);
	const byUser = new Map(participants.map((participant) => [participant.userId, participant]));
	const recipient = byUser.get(recipientUserId);
	const people = unique.map((userId) => byUser.get(userId));
	if (!recipient || people.some((person) => !person)) {
		throw apiError({ code: 'NOT_FOUND', message: m.invitationLetterUnknownPeople() });
	}
	return {
		kind,
		conference,
		offeredSeats,
		...bodies,
		recipient: {
			userId: recipientUserId,
			givenName: recipient.user.givenName,
			familyName: recipient.user.familyName,
			gender: recipient.user.gender,
			addressLines: recipientAddress({ participant: recipient, kind, addressSource, customAddress })
		},
		people: people.flatMap((participant): LetterPerson[] =>
			participant
				? [
						{
							userId: participant.userId,
							givenName: participant.user.givenName,
							familyName: participant.user.familyName,
							birthday: participant.user.birthday,
							role: roleOf({ participant, released: conference.assignmentReleased })
						}
					]
				: []
		),
		signer,
		today: now,
		body
	};
}

/**
 * The signed letter of `kind` to `recipientUserId` naming `userIds`, as PDF bytes, worded in
 * `locale` and signed by `signerUserId`. After the people table it says `body` when given, else
 * the conference's template for the kind in `locale`, else the generated text. NOT_FOUND when
 * anybody named takes no part in the conference.
 */
export async function renderInvitationLetter({
	kind,
	customAddress,
	conferenceId,
	recipientUserId,
	userIds,
	locale,
	addressSource,
	signerUserId,
	origin,
	body,
	now = new Date()
}: {
	conferenceId: string;
	recipientUserId: string;
	userIds: readonly string[];
	locale: Locale;
	addressSource: AddressSource;
	signerUserId: string;
	/** Where the QR code's link leads */
	origin: string;
	/** What this one letter says after the people table, with `{placeholders}` */
	body?: string | null;
	now?: Date;
	kind: LetterKind;
	/** The lines typed when `addressSource` is `CUSTOM` */
	customAddress?: readonly string[] | null;
}) {
	const template = body?.trim()
		? body
		: (await templatesOf(conferenceId)).get(templateKey({ kind, locale }));
	return runWithLocale({
		locale,
		fn: async () => {
			const facts = await letterFacts({
				kind,
				customAddress,
				conferenceId,
				recipientUserId,
				userIds,
				addressSource,
				signerUserId,
				now,
				body: template
			});
			const code = await issueInvitationLetterCode({
				letter: letterClaim(facts),
				now: now.getTime()
			});
			const dir = await mkdtemp(join(tmpdir(), 'invitation-letter-'));
			try {
				const branding = await typstBrandingOf({ conferenceId, dir });
				if (!branding) throw apiError({ code: 'NOT_FOUND', message: m.conferenceNotFound() });
				const footerLogo = await copyBrandLogo({ brand: 'dmun', dir });
				const qr = letterQrSvg(signedCodeLink({ origin, code }));
				await writeFile(join(dir, 'qr.svg'), qr.svg);
				const source = invitationLetterTypst({
					letter: letterText(facts),
					branding: { brand: branding.brand, lang: locale, logo: branding.logo, footerLogo },
					// a PDF reader opens the check directly, the scanned link goes through `/id`
					qr: {
						path: 'qr.svg',
						sideMm: qr.sideMm,
						quietMm: qr.quietMm,
						link: `${origin}/validateInvitationLetter/${code}`
					}
				});
				return new Uint8Array(await compileTypst({ dir, source }));
			} finally {
				await rm(dir, { recursive: true, force: true });
			}
		}
	});
}
