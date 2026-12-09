import type { AnswerIssue } from '#lib/documents/answers';

/**
 * The issues of a document's answers worth marking: only those of fields answered at least once,
 * so a fresh document does not open full of errors.
 */
export function createTouchedIssues(issues: () => readonly AnswerIssue[]) {
	let touched = $state<string[]>([]);
	const shown = $derived(issues().filter((issue) => touched.includes(issue.fieldId)));
	return {
		/** The issues of the fields answered so far. */
		get shown() {
			return shown;
		},
		/** A field was answered. */
		touch(fieldId: string) {
			if (!touched.includes(fieldId)) touched = [...touched, fieldId];
		},
		/** Nothing is answered any more. */
		clear() {
			touched = [];
		}
	};
}
