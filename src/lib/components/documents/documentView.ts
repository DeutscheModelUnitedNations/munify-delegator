import { getContext, setContext } from 'svelte';
import {
	evaluate,
	type AnswerValue,
	type Condition,
	type Answers,
	type DocumentFacts
} from '#lib/documents/conditions';
import type { AnswerIssue } from '#lib/documents/answers';
import type { DocumentPlaceholder } from '#lib/documents/schema';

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

/** Whether a field with this condition shows for the person. */
export const showsIn = ({
	state,
	condition
}: {
	state: DocumentViewState;
	condition: Condition | undefined;
}) => evaluate({ condition, facts: state.facts, answers: state.answers });

/** A string attribute, or empty. */
export const stringAttr = (value: unknown) => (typeof value === 'string' ? value : '');
