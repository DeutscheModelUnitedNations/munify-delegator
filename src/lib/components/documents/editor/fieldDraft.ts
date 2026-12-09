import { canonicalJson } from '#lib/documents/fingerprint';
import { fieldAttrsSchema, type DocumentField } from '#lib/documents/schema';
import type { Condition } from '#lib/documents/conditions';
import { fromRuleList, toRuleList, type RuleList } from '#lib/documents/editing';

/**
 * The field panel's own copy of a field: `shown` is what its inputs hold, `committed` what it last
 * wrote to the editor, `base` what the editor held then. Inputs pass through values the editor must
 * not hold (an empty label while retyping it), so the panel shows its copy for as long as the editor
 * holds `committed`, or still `base` because it has not reported the write yet (`echoed`); anything
 * else there (undo, another field picked) wins.
 */
export type FieldDraft = {
	shown: DocumentField;
	committed: DocumentField;
	base: DocumentField;
	echoed: boolean;
};

const same = (a: unknown, b: unknown) => canonicalJson(a) === canonicalJson(b);

/** A field as the editor reads it back (labels trimmed), or undefined when it may not be stored. */
export const storableField = (field: DocumentField) => {
	const parsed = fieldAttrsSchema.safeParse(field);
	return parsed.success ? parsed.data : undefined;
};

/** What the panel shows for the field the editor holds. */
export function shownField({
	draft,
	stored
}: {
	draft: FieldDraft | undefined;
	stored: DocumentField;
}): DocumentField {
	if (!draft) return stored;
	const current = same(draft.committed, stored) || (!draft.echoed && same(draft.base, stored));
	return current ? draft.shown : stored;
}

/** The draft once the editor reported holding what the panel wrote; unchanged otherwise. */
export function echoedDraft({
	draft,
	stored
}: {
	draft: FieldDraft | undefined;
	stored: DocumentField;
}): FieldDraft | undefined {
	return draft && !draft.echoed && same(draft.committed, stored)
		? { ...draft, echoed: true }
		: draft;
}

/**
 * The panel's copy after an input changed it, and whether the editor takes the change: only a field
 * that may be stored is written; until then the editor keeps what it has.
 */
export function editedField({
	next,
	stored,
	draft
}: {
	next: DocumentField;
	stored: DocumentField;
	/** The draft before, whose write the editor may not have reported yet. */
	draft?: FieldDraft;
}): { draft: FieldDraft; commit: boolean } {
	const storable = storableField(next);
	const waiting = draft && !draft.echoed && same(draft.base, stored);
	const base = waiting ? draft.base : stored;
	const committed = storable ?? (waiting ? draft.committed : stored);
	return {
		draft: { shown: next, committed, base, echoed: !storable && !waiting },
		commit: storable !== undefined
	};
}

/** Where a field may not be stored, as paths: `label`, `maxLength`, `options.1.label`, … */
export function unstorablePaths(field: DocumentField): ReadonlySet<string> {
	const parsed = fieldAttrsSchema.safeParse(field);
	return new Set(parsed.success ? [] : parsed.error.issues.map((issue) => issue.path.join('.')));
}

/**
 * The rules a condition builder shows: its own list for as long as the stored condition is what that
 * list stores. A list keeps what the condition cannot say: "any" with a single rule, a participation
 * rule with nothing ticked yet.
 */
export function shownRuleList({
	local,
	condition
}: {
	local: RuleList | undefined;
	condition: Condition | undefined;
}): RuleList | undefined {
	return local && same(fromRuleList(local) ?? null, condition ?? null)
		? local
		: toRuleList(condition);
}
