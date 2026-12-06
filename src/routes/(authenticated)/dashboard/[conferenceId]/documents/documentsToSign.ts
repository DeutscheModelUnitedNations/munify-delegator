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

/**
 * The published documents a person signs, in order: the current version, their valid signature
 * or the one taken back, and the answers kept for this version.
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
		const applies = documentApplies({
			kind: document.kind,
			audience: document.audience,
			conditionFacts: document.conditionFacts ?? null,
			published: !!version,
			participation,
			minor
		});
		if (!version || !applies) return [];
		const own = signatures.filter((signature) => signature.documentId === document.id);
		const signed = own.find((signature) => !signature.invalidatedAt);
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
