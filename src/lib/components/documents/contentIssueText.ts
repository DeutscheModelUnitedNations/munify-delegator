import { m } from '#lib/paraglide/messages';
import { fieldsOf, infosOf, type ContentIssue, type DocumentContent } from '#lib/documents/schema';

/** What a field's or an info block's id is called in the text, for messages. */
const nameOf = ({ content, id }: { content: DocumentContent; id: string }) =>
	fieldsOf(content).find((field) => field.fieldId === id)?.label ??
	(infosOf(content).some((info) => info.infoId === id) ? m.documentInfoTitle() : id);

/** A content issue in words, naming the field it is about. */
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
	}
}
