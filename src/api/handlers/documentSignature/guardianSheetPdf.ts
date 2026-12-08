import type { TypstBranding } from '#api/services/typstBranding';
import { rawAnswersSchema } from '#lib/documents/answers';
import type { DocumentFacts } from '#lib/documents/conditions';
import { guardianDocumentBlocks } from '#lib/documents/documentTypst';
import type { GuardianSheetInput } from '#lib/documents/guardianSheetTypst';
import { address } from '#lib/documents/placeholders';
import { parseDocumentContent } from '#lib/documents/schema';
import { participationKindOf } from '#lib/documents/signature';
import { m } from '#lib/paraglide/messages';
import { referenceDocumentsOf, type ReferencedVersion } from './referenceDocuments';
import { placeholdersOfSnapshot } from './signaturePdf';
import { fullName } from '#lib/helpers/fullName';

const dateIn = ({ date, timeZone }: { date: Date; timeZone: string }) =>
	new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone }).format(date);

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
			detailsSnapshot: unknown;
			signedAt: Date;
			version: { number: number; hash: string; title: string; content: unknown };
			document: { id: string; sortOrder: number };
		};
	}[];
};

/**
 * What a guardian sheet shows: the child, and each document the guardians sign, in full as the
 * child answered it, with a place for each guardian to sign it.
 */
export function guardianSheetInput({
	sheet,
	references = [],
	branding
}: {
	sheet: SheetForPdf;
	/** The versions of the informational documents the signed ones refer to. */
	references?: readonly ReferencedVersion[];
	branding: Pick<TypstBranding, 'brand' | 'lang' | 'logo'> | undefined;
}): GuardianSheetInput {
	const { user, conference } = sheet.participant;
	const participation = participationKindOf(sheet.participant);
	const name = fullName(user);
	const facts: DocumentFacts = { minor: true, participation: participation ?? 'DELEGATE' };
	// the references read as the child saw them when signing
	const placeholders = placeholdersOfSnapshot(sheet.signatures[0]?.signature.detailsSnapshot);
	return {
		brand: branding?.brand ?? 'dmun',
		logo: branding?.logo,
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
			placeDate: m.paperFieldPlaceDate(),
			signature: m.documentPdfSignature(),
			signatureFor: m.guardianSheetSignatureFor(),
			childSigned: (signed) => m.guardianSheetChildSigned(signed),
			guardian: (number) => m.guardianSheetGuardian({ number }),
			readOnly: m.guardianSheetReadOnlyPage(),
			references: m.documentPdfReferences(),
			signPage: m.guardianSheetSignPage()
		},
		child: {
			name,
			birthday: user.birthday ? dateIn({ date: user.birthday, timeZone: 'UTC' }) : '–',
			address: address(user)
		},
		documents: sheet.signatures
			.map(({ signature }) => signature)
			.toSorted((a, b) => a.document.sortOrder - b.document.sortOrder)
			.map((signature) => ({
				documentId: signature.document.id,
				title: signature.version.title,
				number: signature.version.number,
				hash: signature.version.hash,
				signedAt: dateIn({ date: signature.signedAt, timeZone: conference.timezone }),
				blocks: guardianDocumentBlocks({
					content: parseDocumentContent(signature.version.content),
					facts,
					answers: rawAnswersSchema.catch({}).parse(signature.answers),
					placeholders: placeholdersOfSnapshot(signature.detailsSnapshot),
					labels: { notAnswered: m.documentPdfNotAnswered() },
					headingShift: 2
				})
			})),
		references: referenceDocumentsOf({ versions: references, facts, placeholders }),
		guardians: sheet.guardianNames
	};
}
