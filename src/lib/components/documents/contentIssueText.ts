import { m } from '#lib/paraglide/messages';
import { sectionsOf, type ContentIssue, type DocumentContent } from '#lib/documents/schema';

/** What a field's or section's id is called in the text, for messages. */
function nameOf({ content, id }: { content: DocumentContent; id: string }) {
	for (const section of sectionsOf(content)) {
		if (section.sectionId === id) return section.title || m.documentSectionUntitled();
		const field = section.fields.find((candidate) => candidate.fieldId === id);
		if (field) return field.label;
	}
	return id;
}

/** A content issue in words, naming the field or section it is about. */
export function contentIssueText({
	issue,
	content
}: {
	issue: ContentIssue;
	content: DocumentContent;
}): string {
	switch (issue.code) {
		case 'tooDeep':
		case 'tooLong':
			return m.documentIssueTooLarge();
		case 'nestedSection':
			return m.documentIssueNestedSection();
		case 'badAttributes':
			return m.documentIssueBadAttributes();
		case 'duplicateId':
			return m.documentIssueDuplicateId({ name: nameOf({ content, id: issue.id }) });
		case 'conditionTooDeep':
			return m.documentIssueConditionTooDeep({ name: nameOf({ content, id: issue.id }) });
		case 'conditionReadsLaterField':
			return m.documentIssueConditionReadsLaterField({
				name: nameOf({ content, id: issue.id }),
				field: nameOf({ content, id: issue.field })
			});
		case 'conditionReadsUnknownField':
			return m.documentIssueConditionReadsUnknownField({ name: nameOf({ content, id: issue.id }) });
		case 'boundsReversed':
			return m.documentIssueBoundsReversed({ name: nameOf({ content, id: issue.id }) });
		case 'fieldsInReference':
			return m.documentIssueFieldsInReference();
		case 'meaningOnWrongType':
			return m.documentIssueMeaningOnWrongType({ name: nameOf({ content, id: issue.id }) });
	}
}
