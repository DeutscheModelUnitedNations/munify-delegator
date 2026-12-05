import type { TypstBranding } from '#api/services/typstBranding';
import { answerLabel } from '#lib/components/documents/labels';
import { rawAnswersSchema, visibleDocument } from '#lib/documents/answers';
import type { GuardianSheetInput } from '#lib/documents/guardianSheetTypst';
import { parseDocumentContent } from '#lib/documents/schema';
import { participationKindOf } from '#lib/documents/signature';
import { m } from '#lib/paraglide/messages';

const dateIn = ({ date, timeZone }: { date: Date; timeZone: string }) =>
	new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone }).format(date);

/** The child's answers worth a guardian's eye: what they ticked or chose. */
function answerSummary({
	content,
	answers,
	participation
}: {
	content: unknown;
	answers: unknown;
	participation: ReturnType<typeof participationKindOf>;
}) {
	const visible = visibleDocument({
		content: parseDocumentContent(content),
		facts: { minor: true, participation: participation ?? 'DELEGATE' },
		answers: rawAnswersSchema.catch({}).parse(answers)
	});
	return visible.sections
		.flatMap((section) => section.fields)
		.filter((field) => field.fieldType === 'checkbox' || field.fieldType === 'choice')
		.map(
			(field) =>
				`${field.label.replace(/[.:]\s*$/, '')}: ${answerLabel({ field, value: visible.answers[field.fieldId], locale: 'de-DE' })}`
		);
}

type Nullable = string | null;

/** A sheet as `renderGuardianSheetPdf` loads it. */
type SheetForPdf = {
	guardianNames: string[];
	participant: {
		user: {
			givenName: string;
			familyName: string;
			birthday: Date | null;
			street: Nullable;
			apartment: Nullable;
			zip: Nullable;
			city: Nullable;
			country: Nullable;
		};
		conference: { title: string; timezone: string };
		delegationMember: unknown;
		singleParticipant: unknown;
		conferenceSupervisor: { plansOwnAttendenceAtConference: boolean } | null;
	};
	signatures: {
		signature: {
			answers: unknown;
			signedAt: Date;
			version: { number: number; hash: string; title: string; content: unknown };
			document: { guardianText: Nullable; sortOrder: number };
		};
	}[];
};

const addressOf = (user: SheetForPdf['participant']['user']) =>
	[
		[user.street, user.apartment].filter(Boolean).join(' '),
		[user.zip, user.city].filter(Boolean).join(' '),
		user.country
	]
		.filter(Boolean)
		.join(', ');

/**
 * What a guardian sheet shows: the child, each document the guardians sign with what the child
 * ticked or chose, and a place for each guardian.
 */
export function guardianSheetInput({
	sheet,
	branding
}: {
	sheet: SheetForPdf;
	branding: Pick<TypstBranding, 'brand' | 'lang'> | undefined;
}): GuardianSheetInput {
	const { user, conference } = sheet.participant;
	const participation = participationKindOf(sheet.participant);
	const name = `${user.givenName} ${user.familyName}`;
	return {
		brand: branding?.brand ?? 'dmun',
		lang: branding?.lang ?? 'de',
		conference: conference.title,
		labels: {
			title: m.guardianSheetTitle(),
			intro: m.guardianSheetIntro({ name }),
			child: m.guardianSheetChild(),
			birthday: m.guardianSheetBirthday(),
			address: m.guardianSheetAddress(),
			version: m.documentPdfVersion(),
			signedAt: m.guardianSheetSignedAt(),
			consent: m.guardianSheetConsent({ name }),
			placeDate: m.paperFieldPlaceDate(),
			signature: (number) => m.paperFieldGuardianSignature({ number }),
			guardian: (number) => m.guardianSheetGuardian({ number })
		},
		child: {
			name,
			birthday: user.birthday ? dateIn({ date: user.birthday, timeZone: 'UTC' }) : '–',
			address: addressOf(user)
		},
		documents: sheet.signatures
			.map(({ signature }) => signature)
			.toSorted((a, b) => a.document.sortOrder - b.document.sortOrder)
			.map((signature) => ({
				title: signature.version.title,
				number: signature.version.number,
				hash: signature.version.hash,
				signedAt: dateIn({ date: signature.signedAt, timeZone: conference.timezone }),
				summary: answerSummary({
					content: signature.version.content,
					answers: signature.answers,
					participation
				}),
				guardianText: signature.document.guardianText
			})),
		guardians: sheet.guardianNames
	};
}
