import { pgEnum, snakeCase, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { defaultIdAndTimestamps } from './helpers';
import { conferenceRef } from './conference';

/**
 * The letters the team writes for people of a conference (`docs/architecture/invitation-letters.md`):
 * an invitation for a visa, a confirmation of the registration (mostly for scholarships), a request
 * to the school's head to excuse students from class.
 */
export const letterKind = pgEnum('letter_kind', [
	'INVITATION',
	'REGISTRATION_CONFIRMATION',
	'EXEMPTION_REQUEST'
]);

/**
 * A conference's own text for the paragraphs after the people table of one kind of letter, in one
 * language. Without a row the text is generated from the conference's data.
 */
export const letterTemplate = snakeCase.table(
	'letter_template',
	{
		...defaultIdAndTimestamps,
		conferenceId: conferenceRef('cascade'),
		kind: letterKind().notNull(),
		/** A Paraglide locale (`de`, `en`) */
		locale: text().notNull(),
		/** Paragraphs separated by a blank line, with `{placeholders}` */
		body: text().notNull()
	},
	(table) => [
		uniqueIndex('letter_template_conference_id_kind_locale_key').using(
			'btree',
			table.conferenceId.asc().nullsLast(),
			table.kind.asc().nullsLast(),
			table.locale.asc().nullsLast()
		)
	]
);
