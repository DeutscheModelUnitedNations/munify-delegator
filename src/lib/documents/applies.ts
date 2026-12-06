import type { GuideNode } from '#lib/guide/document';
import {
	evaluate,
	factKey,
	FACT_COMBINATIONS,
	PARTICIPATION_KINDS,
	type Condition,
	type DocumentFacts
} from './conditions';
import {
	fieldAttrsSchema,
	infoAttrsSchema,
	isFieldNode,
	scopedFieldsOf,
	type DocumentContent,
	type DocumentField,
	type DocumentKind
} from './schema';

/**
 * Whether anything of a document shows for these facts before anything is answered: text outside
 * conditions, or a field or info block whose condition holds. A document whose every part is
 * conditional on facts the person does not have is skipped for them entirely.
 */
export function showsAnythingFor({
	content,
	facts
}: {
	content: DocumentContent;
	facts: DocumentFacts;
}): boolean {
	const holds = (condition: Condition | undefined) => evaluate({ condition, facts, answers: {} });
	const shows = (node: GuideNode): boolean => {
		if (isFieldNode(node.type)) {
			const field = fieldAttrsSchema.safeParse(node.attrs);
			return field.success && holds(field.data.condition);
		}
		if (node.type === 'documentInfo') {
			const info = infoAttrsSchema.safeParse(node.attrs);
			return info.success && holds(info.data.condition) && (node.content ?? []).some(shows);
		}
		if (node.type === 'text') return (node.text ?? '').trim().length > 0;
		if (node.type === 'placeholder' || node.type === 'documentLink') return true;
		return (node.content ?? []).some(shows);
	};
	return (content.content ?? []).some(shows);
}

/**
 * The `participation:minor` keys a published document shows anything for (`showsAnythingFor`),
 * stored as `conditionFacts` so SQL decides whom it asks without reading the content; null when
 * it shows for every combination.
 */
export function contentFactKeys(content: DocumentContent): string[] | null {
	const keys = FACT_COMBINATIONS.filter((facts) => showsAnythingFor({ content, facts })).map(
		factKey
	);
	return keys.length === FACT_COMBINATIONS.length ? null : keys;
}

/**
 * The fields whose answers a minor's guardians approve (`guardianConsent`), in order. A document
 * with any is one guardians sign too.
 */
export function guardianConsentsOf(content: DocumentContent): DocumentField[] {
	return scopedFieldsOf(content).flatMap(({ field }) => (field.guardianConsent ? [field] : []));
}

/**
 * What publishing derives from a document's content and stores beside it: whom it asks
 * (`contentFactKeys`; every part, the content decides the rest) and whether guardians sign it
 * too, agreeing to its guardian consent fields (`guardianConsentsOf`).
 */
export function publishedFacts({
	content,
	kind
}: {
	content: DocumentContent;
	kind: DocumentKind;
}) {
	return {
		audience: kind === 'SIGNED' ? [...PARTICIPATION_KINDS] : [],
		conditionFacts: contentFactKeys(content),
		needsGuardianSignature: kind === 'SIGNED' && guardianConsentsOf(content).length > 0,
		// the sheet prints the approved answers themselves
		guardianText: null
	};
}
