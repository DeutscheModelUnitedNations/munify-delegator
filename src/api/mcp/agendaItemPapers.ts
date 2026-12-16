import { z } from 'zod';
import worldCountries from '@deutschemodelunitednations/world-countries';
import { extractTextFromTipTapJson } from '#lib/components/paper/editor/diffViewer/diffUtils';
import type { AppLinks } from './appLinks';
import { paperDelegationSchema, roleLabel } from './paperQueue';

/**
 * `agenda_item_papers`: the papers delegates can read on one agenda item (every submitted one
 * not sent back without a review,
 * the paper hub's "conference papers"), each with where its role sits in the world - UN regional
 * group, region, subregion - and, relative to one paper, whether the role is a neighbour, in the
 * same subregion or in the same regional group. An assistant reviewing a paper uses it to find
 * delegations with comparable positions and point the authors at them: the read links go to the
 * view participants open, and `messagingEnabled` says whether delegations can write each other
 * in the app. Texts come only for the papers asked for, so a large agenda item stays small.
 */

export const AGENDA_ITEM_PAPERS_QUERY = `
query McpAgendaItemPapers($agendaItemId: ID!, $conferenceId: ID!) {
	committeeAgendaItem(id: $agendaItemId) {
		id title
		committee { name abbreviation }
		papers {
			id type status
			delegation { id assignedRole { kind name nation { alpha3Code } } }
			versions(orderBy: { version: desc }, limit: 1) { version content }
		}
	}
	conference(id: $conferenceId) { messagingEnabled }
}`;

export const agendaItemPapersDataSchema = z.object({
	committeeAgendaItem: z
		.object({
			id: z.string(),
			title: z.string(),
			committee: z.object({ name: z.string(), abbreviation: z.string() }),
			papers: z.array(
				z.object({
					id: z.string(),
					type: z.string(),
					status: z.string(),
					delegation: paperDelegationSchema,
					versions: z.array(z.object({ version: z.number(), content: z.unknown() }))
				})
			)
		})
		.nullable(),
	conference: z.object({ messagingEnabled: z.boolean() }).nullable()
});

type AgendaItemPapersData = z.infer<typeof agendaItemPapersDataSchema>;
type Paper = NonNullable<AgendaItemPapersData['committeeAgendaItem']>['papers'][number];

/** At most this many texts per call: enough to compare, small enough for an assistant's context. */
export const MAX_TEXTS = 10;

export const agendaItemPapersInputSchema = z.object({
	relatedTo: z
		.string()
		.min(1)
		.optional()
		.describe(
			"The paper you are reviewing: it is left out of the list and every other paper's `relation` says how its role is placed relative to this paper's."
		),
	textOf: z
		.array(z.string().min(1))
		.max(MAX_TEXTS)
		.optional()
		.describe(
			`Papers (paperId) whose latest text to include, at most ${MAX_TEXTS}. Leave it out first, pick the candidates from the list, then ask for their texts.`
		)
});

export type AgendaItemPapersInput = z.infer<typeof agendaItemPapersInputSchema>;

interface Placement {
	regionalGroup: string | null;
	region: string | null;
	subregion: string | null;
	borders: readonly string[];
}

const placements = new Map<string, Placement>(
	worldCountries.map((country) => [
		country.cca3.toUpperCase(),
		{
			regionalGroup: country.unRegionalGroup ?? null,
			region: country.region || null,
			subregion: country.subregion || null,
			borders: (country.borders ?? []).map((code) => code.toUpperCase())
		}
	])
);

/** Where a nation sits; undefined for a role that is no nation or a code the data does not know. */
export function placementOf(alpha3Code: string | null | undefined) {
	return alpha3Code ? placements.get(alpha3Code.toUpperCase()) : undefined;
}

/** How close two nations are, the closest that holds; null when none does or either is no nation. */
export function relationBetween({
	from,
	to
}: {
	from: string | null | undefined;
	to: string | null | undefined;
}) {
	const a = placementOf(from);
	const b = placementOf(to);
	if (!a || !b || !from || !to || from.toUpperCase() === to.toUpperCase()) return null;
	if (a.borders.includes(to.toUpperCase())) return 'neighbour';
	if (a.subregion && a.subregion === b.subregion) return 'sameSubregion';
	if (a.regionalGroup && a.regionalGroup === b.regionalGroup) return 'sameRegionalGroup';
	return null;
}

const RELATION_RANK: Record<string, number> = {
	neighbour: 0,
	sameSubregion: 1,
	sameRegionalGroup: 2
};

/** A version's content as the API answers it: the document itself, or once in a while a JSON string. */
function documentOf(content: unknown) {
	if (typeof content !== 'string') return content;
	try {
		return JSON.parse(content);
	} catch {
		return content;
	}
}

function alpha3Of(paper: Paper) {
	return paper.delegation.assignedRole?.nation?.alpha3Code?.toUpperCase() ?? null;
}

const NOTE =
	"Only papers delegates can read are listed (no drafts); the read links open the view participants use, so they may go into feedback. `relation` is geography only (neighbour, same subregion, same UN regional group); alliances and blocs (EU, AU, G77, …) and non-state actors you judge from the texts and your own knowledge. Mention a paper to its authors only for a clearly shared position, not for the same topic alone. Point at the app's messages only when `messagingEnabled` is true.";

/**
 * The agenda item's readable papers, closest roles to `relatedTo` first, each with its placement,
 * read and review links, and its text when asked for. Undefined for an agenda item the caller
 * cannot read.
 */
export function agendaItemPapers({
	data,
	input,
	links
}: {
	data: AgendaItemPapersData;
	input: AgendaItemPapersInput;
	links?: AppLinks;
}) {
	const agendaItem = data.committeeAgendaItem;
	if (!agendaItem) return undefined;
	// what delegates read: no drafts, none sent back without a review
	const readable = agendaItem.papers.filter(
		(paper) => paper.status !== 'DRAFT' && paper.status !== 'NOT_REVIEWED'
	);
	const subject = input.relatedTo
		? agendaItem.papers.find((paper) => paper.id === input.relatedTo)
		: undefined;
	const subjectCode = subject ? alpha3Of(subject) : null;
	const textOf = new Set(input.textOf ?? []);
	const papers = readable
		.filter((paper) => paper.id !== input.relatedTo)
		.map((paper) => {
			const code = alpha3Of(paper);
			const placement = placementOf(code);
			const latest = paper.versions[0];
			const relation = relationBetween({ from: subjectCode, to: code });
			return {
				paperId: paper.id,
				readUrl: links?.paperView(paper.id),
				reviewUrl: links?.paper(paper.id),
				type: paper.type,
				status: paper.status,
				role: roleLabel(paper),
				roleKind: paper.delegation.assignedRole?.kind ?? null,
				delegationId: paper.delegation.id,
				regionalGroup: placement?.regionalGroup ?? null,
				region: placement?.region ?? null,
				subregion: placement?.subregion ?? null,
				relation,
				version: latest?.version ?? null,
				...(textOf.has(paper.id) && latest
					? { text: extractTextFromTipTapJson(documentOf(latest.content)) }
					: {})
			};
		})
		.sort(
			(a, b) =>
				(RELATION_RANK[a.relation ?? ''] ?? 3) - (RELATION_RANK[b.relation ?? ''] ?? 3) ||
				(a.role ?? '').localeCompare(b.role ?? '')
		);
	const listed = new Set(papers.map((paper) => paper.paperId));
	return {
		agendaItem: {
			agendaItemId: agendaItem.id,
			title: agendaItem.title,
			committee: agendaItem.committee
		},
		messagingEnabled: data.conference?.messagingEnabled ?? false,
		relatedTo: subject
			? {
					paperId: subject.id,
					role: roleLabel(subject),
					roleKind: subject.delegation.assignedRole?.kind ?? null,
					regionalGroup: placementOf(subjectCode)?.regionalGroup ?? null,
					subregion: placementOf(subjectCode)?.subregion ?? null
				}
			: null,
		papers,
		...(input.relatedTo && !subject ? { relatedToNotFound: true } : {}),
		...((input.textOf ?? []).some((id) => !listed.has(id))
			? { textNotFound: (input.textOf ?? []).filter((id) => !listed.has(id)) }
			: {}),
		note: NOTE
	};
}
