import type { GuideNode } from '#lib/guide/document';
import { canonicalJson } from './fingerprint';
import {
	IMPLICIT_SECTION_ID,
	sectionAttrsSchema,
	sectionsOf,
	type DocumentContent,
	type DocumentField
} from './schema';

/**
 * What publishing a draft changes against the last version, for the publish dialog: text per
 * section, and fields added, removed or changed. The team decides from it whether people sign again.
 */
export type DocumentChange =
	| { kind: 'sectionAdded' | 'sectionRemoved' | 'sectionText' | 'sectionCondition'; title: string }
	| { kind: 'fieldAdded' | 'fieldRemoved' | 'fieldChanged'; label: string };

/** The plain text of nodes, placeholders as `{{Name}}`, fields left out. */
function textOf(nodes: readonly GuideNode[]): string {
	return nodes
		.map((node) => {
			if (node.type === 'text') return node.text ?? '';
			if (node.type === 'placeholder') return `{{${String(node.attrs?.name ?? '')}}}`;
			if (node.type === 'documentLink') return `[${String(node.attrs?.documentId ?? '')}]`;
			if (node.type === 'documentField' || node.type === 'documentSection') return '';
			return `${textOf(node.content ?? [])}\n`;
		})
		.join('');
}

/** Each section's id with its own text (the implicit one's: everything outside sections). */
function sectionTexts(content: DocumentContent): Map<string, string> {
	const texts = new Map<string, string>();
	const outside: GuideNode[] = [];
	for (const node of content.content ?? []) {
		const attrs =
			node.type === 'documentSection' ? sectionAttrsSchema.safeParse(node.attrs) : undefined;
		if (attrs?.success) texts.set(attrs.data.sectionId, textOf(node.content ?? []).trim());
		else if (node.type !== 'documentSection') outside.push(node);
	}
	const implicit = textOf(outside).trim();
	if (implicit) texts.set(IMPLICIT_SECTION_ID, implicit);
	return texts;
}

const sectionTitle = (title: string, implicit: boolean) => (implicit ? '' : title);

function sectionChanges({
	before,
	after
}: {
	before: DocumentContent;
	after: DocumentContent;
}): DocumentChange[] {
	const changes: DocumentChange[] = [];
	const oldSections = new Map(sectionsOf(before).map((s) => [s.sectionId, s]));
	const newSections = sectionsOf(after);
	const oldTexts = sectionTexts(before);
	const newTexts = sectionTexts(after);
	for (const section of newSections) {
		const title = sectionTitle(section.title, section.implicit);
		const old = oldSections.get(section.sectionId);
		if (!old) changes.push({ kind: 'sectionAdded', title });
		else {
			if (oldTexts.get(section.sectionId) !== newTexts.get(section.sectionId))
				changes.push({ kind: 'sectionText', title });
			if (canonicalJson(old.condition ?? null) !== canonicalJson(section.condition ?? null))
				changes.push({ kind: 'sectionCondition', title });
		}
	}
	const kept = new Set(newSections.map((s) => s.sectionId));
	const removed = [...oldSections.values()].filter((old) => !kept.has(old.sectionId));
	return [
		...changes,
		...removed.map((old) => ({
			kind: 'sectionRemoved' as const,
			title: sectionTitle(old.title, old.implicit)
		}))
	];
}

const fieldsById = (content: DocumentContent) =>
	new Map(
		sectionsOf(content).flatMap((s) => s.fields.map((f): [string, DocumentField] => [f.fieldId, f]))
	);

function fieldChanges({
	before,
	after
}: {
	before: DocumentContent;
	after: DocumentContent;
}): DocumentChange[] {
	const oldFields = fieldsById(before);
	const newFields = fieldsById(after);
	const changed = [...newFields.values()].flatMap((field): DocumentChange[] => {
		const old = oldFields.get(field.fieldId);
		if (!old) return [{ kind: 'fieldAdded', label: field.label }];
		return canonicalJson(old) === canonicalJson(field)
			? []
			: [{ kind: 'fieldChanged', label: field.label }];
	});
	const removed = [...oldFields.values()].filter((field) => !newFields.has(field.fieldId));
	return [
		...changed,
		...removed.map((field) => ({ kind: 'fieldRemoved' as const, label: field.label }))
	];
}

export function documentChanges({
	before,
	after
}: {
	before: DocumentContent;
	after: DocumentContent;
}): DocumentChange[] {
	return [...sectionChanges({ before, after }), ...fieldChanges({ before, after })];
}
