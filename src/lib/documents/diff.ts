import type { GuideNode } from '#lib/guide/document';
import { canonicalJson } from './fingerprint';
import { fieldsOf, type DocumentContent, type DocumentField } from './schema';

/**
 * What publishing a draft changes against the last version, for the publish dialog: the text, and
 * fields added, removed or changed. The team decides from it whether people sign again.
 */
export type DocumentChange =
	{ kind: 'text' } | { kind: 'fieldAdded' | 'fieldRemoved' | 'fieldChanged'; label: string };

/** The plain text of nodes, placeholders as `{{Name}}`, fields left out. */
function textOf(nodes: readonly GuideNode[]): string {
	return nodes
		.map((node) => {
			if (node.type === 'text') return node.text ?? '';
			if (node.type === 'placeholder') return `{{${String(node.attrs?.name ?? '')}}}`;
			if (node.type === 'documentLink') return `[${String(node.attrs?.documentId ?? '')}]`;
			if (node.type === 'documentField' || node.type === 'documentInlineField') return '';
			// a changed condition changes who reads the text: it counts as a text change
			if (node.type === 'documentInfo')
				return `[info ${canonicalJson(node.attrs?.condition ?? null)}]\n${textOf(node.content ?? [])}\n`;
			return `${textOf(node.content ?? [])}\n`;
		})
		.join('');
}

function textChanges({
	before,
	after
}: {
	before: DocumentContent;
	after: DocumentContent;
}): DocumentChange[] {
	const text = (content: DocumentContent) => textOf(content.content ?? []).trim();
	return text(before) === text(after) ? [] : [{ kind: 'text' }];
}

const fieldsById = (content: DocumentContent) =>
	new Map(fieldsOf(content).map((f): [string, DocumentField] => [f.fieldId, f]));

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
	return [...textChanges({ before, after }), ...fieldChanges({ before, after })];
}
