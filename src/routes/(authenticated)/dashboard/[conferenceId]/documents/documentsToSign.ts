import type { Answers, ParticipationKind } from '#lib/documents/conditions';
import { rawAnswersSchema } from '#lib/documents/answers';
import { parseDocumentContent } from '#lib/documents/schema';
import { documentApplies } from '#lib/documents/status';

type Audience = 'DELEGATE' | 'SINGLE' | 'SUPERVISOR';

interface Document {
	id: string;
	title: string;
	kind: 'SIGNED' | 'REFERENCE';
	audience: readonly Audience[];
	conditionFacts?: readonly string[] | null;
	/** Only the team records it, from paper: shown once recorded, never signed here. */
	paperOnly?: boolean;
	currentVersion?: { id: string; number: number; content: unknown } | null;
}

interface Signature {
	documentId: string;
	/** In the app or recorded from paper, which has no PDF. */
	via?: 'DIGITAL' | 'PAPER';
	signedAt: Date;
	invalidatedAt?: Date | null;
	invalidatedReason?: string | null;
	pdfFile?: { url: string; fileName?: string | null } | null;
}

interface Progress {
	documentId: string;
	versionId: string;
	answers: unknown;
}

/** Whether a published document asks the person (`documentApplies`). */
const asks = ({
	document,
	participation,
	minor
}: {
	document: Document;
	participation: ParticipationKind | undefined;
	minor: boolean | undefined;
}) =>
	documentApplies({
		kind: document.kind,
		audience: document.audience,
		conditionFacts: document.conditionFacts ?? null,
		published: !!document.currentVersion,
		participation,
		minor
	});

/**
 * The published documents a person signs, in order: the current version, their valid signature
 * or the one taken back, and the answers kept for this version. A paper-only document is here once
 * the team recorded it; until then `paperOnlyOpen` names it.
 */
export function documentsToSign({
	documents,
	participation,
	minor,
	signatures,
	progress
}: {
	documents: readonly Document[];
	participation: ParticipationKind | undefined;
	/** Unknown while the birthday is. */
	minor: boolean | undefined;
	signatures: readonly Signature[];
	progress: readonly Progress[];
}) {
	return documents.flatMap((document) => {
		const version = document.currentVersion;
		if (!version || !asks({ document, participation, minor })) return [];
		const own = signatures.filter((signature) => signature.documentId === document.id);
		const signed = own.find((signature) => !signature.invalidatedAt);
		if (document.paperOnly && !signed) return [];
		const kept = progress.find(
			(row) => row.documentId === document.id && row.versionId === version.id
		);
		return [
			{
				id: document.id,
				title: document.title,
				versionId: version.id,
				number: version.number,
				content: parseDocumentContent(version.content),
				signed,
				// a reset of their own is no taking back to tell them about
				invalidated: signed
					? undefined
					: own.find(
							(signature) => signature.invalidatedAt && signature.invalidatedReason !== 'RESET'
						),
				kept: kept
					? { answers: rawAnswersSchema.catch({}).parse(kept.answers) satisfies Answers }
					: undefined
			}
		];
	});
}

export type DocumentToSign = ReturnType<typeof documentsToSign>[number];

/**
 * The paper-only documents that ask the person and the team has not recorded yet: nothing to sign
 * here, but not done either.
 */
export function paperOnlyOpen({
	documents,
	participation,
	minor,
	signatures
}: {
	documents: readonly Document[];
	participation: ParticipationKind | undefined;
	minor: boolean | undefined;
	signatures: readonly Signature[];
}) {
	return documents.filter(
		(document) =>
			document.paperOnly &&
			asks({ document, participation, minor }) &&
			!signatures.some(
				(signature) => signature.documentId === document.id && !signature.invalidatedAt
			)
	);
}
