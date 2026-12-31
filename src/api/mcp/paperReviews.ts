import { z } from 'zod';
import { LIST_LIMITS } from '#lib/api/listLimits';
import { guideDocumentToMarkdown } from '#api/handlers/guidePage/guideMarkdown';
import { parseReviewDocument } from '#api/handlers/paperReview/reviewNameMask';
import type { AppLinks } from './appLinks';
import { paperDelegationSchema, roleLabel } from './paperQueue';

/**
 * `paper_reviews`: a paper's history, version by version, with what each review said. The texts
 * come from `maskedComments` (the reviewer's own names masked, `reviewNameMask.ts`) as Markdown;
 * `comments` itself stays redacted. Reads through the caller's abilities like every task tool, so
 * a paper outside the conference or the caller's reach answers nothing.
 */

export const PAPER_REVIEWS_QUERY = `
query McpPaperReviews($paperId: ID!) {
	paper(id: $paperId) {
		id type status agendaItemId
		delegation { id assignedRole { kind name nation { alpha3Code } } }
		versions(limit: ${LIST_LIMITS.paperVersions}) {
			version status createdAt
			reviews(limit: ${LIST_LIMITS.versionReviews}) {
				id createdAt reviewerId statusBefore statusAfter noReviewReason duplicateOfPaperId anonymousAs
				maskedComments
			}
		}
	}
}`;

/** A `DateTime` as executing the schema answers it, as an ISO string. */
const dateTime = z
	.union([z.string(), z.date()])
	.transform((value) => (typeof value === 'string' ? value : value.toISOString()));

const reviewSchema = z.object({
	id: z.string(),
	createdAt: dateTime,
	reviewerId: z.string().nullable(),
	statusBefore: z.string().nullable(),
	statusAfter: z.string().nullable(),
	noReviewReason: z.string().nullish(),
	duplicateOfPaperId: z.string().nullish(),
	anonymousAs: z.string().nullable(),
	maskedComments: z.unknown()
});

export const paperReviewsDataSchema = z.object({
	paper: z
		.object({
			id: z.string(),
			type: z.string(),
			status: z.string(),
			agendaItemId: z.string().nullable(),
			delegation: paperDelegationSchema,
			versions: z.array(
				z.object({
					version: z.number(),
					status: z.string(),
					createdAt: dateTime,
					reviews: z.array(reviewSchema)
				})
			)
		})
		.nullable()
});

type PaperReviewsData = z.infer<typeof paperReviewsDataSchema>;

/** A review's text as Markdown, or null when it could not be masked with confidence. */
function reviewText(maskedComments: unknown) {
	const document = parseReviewDocument(maskedComments);
	if (!document) return { text: null, textWithheld: true };
	const { markdown } = guideDocumentToMarkdown(document);
	return { text: markdown, textWithheld: false };
}

const NOTE =
	'Review texts have the names their reviewer greets or signs with replaced by [redacted]; other names may remain, do not repeat them. A review with textWithheld could not be masked with confidence: open the paper in the app to read it. Versions are oldest first: check whether the latest version answers what the reviews of earlier versions asked for.';

/**
 * The paper's versions, oldest first, each with its reviews (oldest first): when, the status
 * before and after, whether the caller wrote it, whether it went out under a team name, and its
 * masked text as Markdown. Undefined for a paper the caller cannot read.
 */
export function paperReviews({
	data,
	userId,
	links
}: {
	data: PaperReviewsData;
	userId: string;
	links?: AppLinks;
}) {
	const paper = data.paper;
	if (!paper) return undefined;
	const versions = [...paper.versions]
		.sort((a, b) => a.version - b.version)
		.map((version) => ({
			version: version.version,
			status: version.status,
			submittedAt: version.createdAt,
			reviews: [...version.reviews]
				.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
				.map((review) => ({
					reviewId: review.id,
					reviewedAt: review.createdAt,
					statusBefore: review.statusBefore,
					statusAfter: review.statusAfter,
					// why a review gave no feedback (`NOT_REVIEWED`), and the copy that counts instead
					noReviewReason: review.noReviewReason ?? null,
					duplicateOfPaperId: review.duplicateOfPaperId ?? null,
					byYou: review.reviewerId === userId,
					publishedAs: review.anonymousAs,
					...reviewText(review.maskedComments)
				}))
		}));
	return {
		paper: {
			paperId: paper.id,
			url: links?.paper(paper.id),
			type: paper.type,
			status: paper.status,
			agendaItemId: paper.agendaItemId,
			role: roleLabel(paper),
			delegationId: paper.delegation.id,
			latestVersion: versions[versions.length - 1]?.version ?? null
		},
		reviews: versions.reduce((sum, version) => sum + version.reviews.length, 0),
		versions,
		note: NOTE
	};
}
