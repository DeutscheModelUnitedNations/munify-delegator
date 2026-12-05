import { getContext, setContext } from 'svelte';
import {
	evaluate,
	type AnswerValue,
	type Answers,
	type DocumentFacts
} from '#lib/documents/conditions';
import type { AnswerIssue } from '#lib/documents/answers';
import {
	IMPLICIT_SECTION_ID,
	sectionAttrsSchema,
	type DocumentContent,
	type DocumentPlaceholder
} from '#lib/documents/schema';
import type { GuideNode } from '#lib/guide/document';

/**
 * What the node components of `DocumentView` share: the person's facts and answers deciding what
 * shows, the placeholder values, and where answers and link clicks go. Set once by `DocumentView`.
 */
export type DocumentViewState = {
	facts: DocumentFacts;
	answers: Answers;
	/** Absent: placeholders show their names (team preview). */
	placeholders?: Readonly<Partial<Record<DocumentPlaceholder, string>>>;
	issues: readonly AnswerIssue[];
	disabled: boolean;
	onAnswer: (change: { fieldId: string; value: AnswerValue | undefined }) => void;
	onOpenLink?: (documentId: string) => void;
};

const KEY = Symbol('document-view');

export function setDocumentView(state: () => DocumentViewState) {
	setContext(KEY, state);
}

export function documentViewOf(): () => DocumentViewState {
	const read = getContext<(() => DocumentViewState) | undefined>(KEY);
	if (!read) throw new Error('Document nodes outside a DocumentView');
	return read;
}

/** Whether a section or field with this condition shows for the person. */
export const showsIn = ({ state, condition }: { state: DocumentViewState; condition: unknown }) =>
	evaluate({
		condition: sectionAttrsSchema.shape.condition.safeParse(condition).data,
		facts: state.facts,
		answers: state.answers
	});

/** A string attribute, or empty. */
export const stringAttr = (value: unknown) => (typeof value === 'string' ? value : '');

const isSection = ({ node, id }: { node: GuideNode; id: string }) =>
	node.type === 'documentSection' &&
	sectionAttrsSchema.safeParse(node.attrs).data?.sectionId === id;

/** The nodes to show: all, one section's, or (`IMPLICIT_SECTION_ID`) those outside sections. */
export function sectionNodes({
	content,
	sectionId
}: {
	content: DocumentContent;
	sectionId: string | undefined;
}): readonly GuideNode[] {
	const all = content.content ?? [];
	if (!sectionId) return all;
	if (sectionId === IMPLICIT_SECTION_ID)
		return all.filter((node) => node.type !== 'documentSection');
	return all.find((node) => isSection({ node, id: sectionId }))?.content ?? [];
}
