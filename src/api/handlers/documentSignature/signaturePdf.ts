import { rawAnswersSchema } from '#lib/documents/answers';
import type { SignedDocumentInput } from '#lib/documents/documentTypst';
import type { DetailsSnapshot, DocumentPlaceholderValues } from '#lib/documents/fingerprint';
import { placeholderValues } from '#lib/documents/placeholders';
import { parseDocumentContent } from '#lib/documents/schema';
import { participationKindOf } from '#lib/documents/signature';
import { m } from '#lib/paraglide/messages';
import type { TypstBranding } from '#api/services/typstBranding';

const PDF_LABELS = () => ({
	auditTitle: m.documentPdfAuditTitle(),
	signedBy: m.documentPdfSignedBy(),
	signedAt: m.documentPdfSignedAt(),
	via: m.documentPdfVia(),
	ip: m.documentPdfIp(),
	userAgent: m.documentPdfUserAgent(),
	document: m.documentPdfDocument(),
	version: m.documentPdfVersion(),
	hash: m.documentPdfHash(),
	references: m.documentPdfReferences(),
	minor: m.documentPdfMinor(),
	yes: m.documentPdfYes(),
	no: m.documentPdfNo(),
	signature: m.documentPdfSignature(),
	notAnswered: m.documentPdfNotAnswered()
});

export const isSnapshot = (value: unknown): value is DetailsSnapshot =>
	typeof value === 'object' &&
	value !== null &&
	'minor' in value &&
	typeof value.minor === 'boolean' &&
	'placeholders' in value &&
	typeof value.placeholders === 'object' &&
	value.placeholders !== null;

/** What the placeholders printed when a signature was given (`detailsSnapshot`), empty without. */
export function placeholdersOfSnapshot(snapshot: unknown): DocumentPlaceholderValues {
	return isSnapshot(snapshot) ? snapshot.placeholders : placeholderValues(EMPTY_SOURCES);
}

const EMPTY_SOURCES = {
	user: {
		givenName: null,
		familyName: null,
		birthday: null,
		street: null,
		apartment: null,
		zip: null,
		city: null,
		country: null
	},
	conference: {
		title: '',
		startConference: new Date(0),
		endConference: new Date(0),
		timezone: 'UTC',
		feeAmount: null,
		currency: null,
		bankAccountHolder: null,
		bankName: null,
		iban: null,
		bic: null,
		postalName: null,
		postalStreet: null,
		postalApartment: null,
		postalZip: null,
		postalCity: null,
		postalCountry: null
	}
};

/** A signature as `renderSignaturePdf` loads it. */
type SignatureForPdf = {
	signedAt: Date;
	signerName: string | null;
	ip: string | null;
	userAgent: string | null;
	answers: unknown;
	detailsSnapshot: unknown;
	signatureFile: unknown;
	version: { number: number; hash: string; content: unknown; title: string };
	participant: {
		conference: { title: string; timezone: string };
		delegationMember: unknown;
		singleParticipant: unknown;
		conferenceSupervisor: { plansOwnAttendenceAtConference: boolean } | null;
	};
};

/**
 * What the signed document's PDF shows: the text as signed with the person's details from the
 * moment of signing, the answers, and the proof (who, when in the conference's time zone, how).
 */
export function signaturePdfInput({
	signature,
	references,
	signatureImage,
	branding
}: {
	signature: SignatureForPdf;
	references: SignedDocumentInput['references'];
	signatureImage: string | undefined;
	branding: Pick<TypstBranding, 'brand' | 'lang' | 'logo'> | undefined;
}): SignedDocumentInput {
	const { participant, version } = signature;
	const snapshot = isSnapshot(signature.detailsSnapshot) ? signature.detailsSnapshot : undefined;
	return {
		title: version.title,
		conference: participant.conference.title,
		content: parseDocumentContent(version.content),
		version: { number: version.number, hash: version.hash },
		facts: {
			minor: snapshot?.minor ?? false,
			participation: participationKindOf(participant) ?? 'DELEGATE'
		},
		answers: rawAnswersSchema.catch({}).parse(signature.answers),
		placeholders: placeholdersOfSnapshot(snapshot),
		signer: {
			name: signature.signerName ?? '',
			signedAt: new Intl.DateTimeFormat('de-DE', {
				dateStyle: 'medium',
				timeStyle: 'medium',
				timeZone: participant.conference.timezone
			}).format(signature.signedAt),
			via: signature.signatureFile ? m.documentPdfViaDrawn() : m.documentPdfViaTyped(),
			ip: signature.ip,
			userAgent: signature.userAgent,
			signatureImage
		},
		references,
		labels: PDF_LABELS(),
		brand: branding?.brand ?? 'dmun',
		logo: branding?.logo,
		lang: branding?.lang ?? 'de'
	};
}
