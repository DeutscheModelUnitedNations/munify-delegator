import {
	DOCUMENT_PLACEHOLDERS,
	FIELD_TYPES,
	type DocumentPlaceholder,
	type FieldType
} from '#lib/documents/schema';

/**
 * Dragging something to insert (a field type, an info block, a placeholder, a reference) from beside the
 * documents editor into its text: the payload travels as JSON under its own type, so the editor
 * tells it apart from text and files.
 */
export const INSERT_DRAG_TYPE = 'application/x-munify-document-insert';

export type InsertDrag =
	| { kind: 'field'; key: FieldType }
	| { kind: 'placeholder'; key: DocumentPlaceholder }
	| { kind: 'link'; key: string }
	| { kind: 'info'; key: 'info' };

export type InsertDragKind = InsertDrag['kind'];

/** Puts the payload on a starting drag; only copying is offered. */
export function startInsertDrag({
	dataTransfer,
	kind,
	key
}: {
	/** The drag's `dataTransfer`, absent in odd browsers. */
	dataTransfer: Pick<DataTransfer, 'setData' | 'effectAllowed'> | null;
	kind: InsertDragKind;
	key: string;
}) {
	if (!dataTransfer) return;
	dataTransfer.setData(INSERT_DRAG_TYPE, JSON.stringify({ kind, key }));
	dataTransfer.effectAllowed = 'copy';
}

const isPlaceholder = (key: unknown): key is DocumentPlaceholder =>
	DOCUMENT_PLACEHOLDERS.some((name) => name === key);
const isFieldType = (key: unknown): key is FieldType => FIELD_TYPES.some((type) => type === key);

/** The payload a drop carries, if it is one of ours and names something that exists. */
export function insertDragOf(raw: string | undefined): InsertDrag | undefined {
	if (!raw) return undefined;
	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return undefined;
	}
	if (typeof value !== 'object' || value === null) return undefined;
	const kind = 'kind' in value ? value.kind : undefined;
	const key = 'key' in value ? value.key : undefined;
	if (kind === 'field' && isFieldType(key)) return { kind, key };
	if (kind === 'placeholder' && isPlaceholder(key)) return { kind, key };
	if (kind === 'link' && typeof key === 'string' && key.length > 0) return { kind, key };
	if (kind === 'info' && key === 'info') return { kind, key };
	return undefined;
}
